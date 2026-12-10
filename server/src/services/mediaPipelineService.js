import { execFile } from 'child_process';
import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import env from '../config/env.js';

const execFileAsync = promisify(execFile);

async function runBinary(cmd, args, timeout = 120000) {
  return execFileAsync(cmd, args, {
    timeout,
    maxBuffer: 10 * 1024 * 1024,
    windowsHide: true,
  });
}

async function resolveYtDlpCommand() {
  try {
    await runBinary(env.ytDlpPath, ['--version'], 5000);
    return { cmd: env.ytDlpPath, prefixArgs: [] };
  } catch {
    // Fallback if yt-dlp is installed as a Python module
    for (const pyCmd of ['python', 'py']) {
      try {
        await runBinary(pyCmd, ['-m', 'yt_dlp', '--version'], 5000);
        return { cmd: pyCmd, prefixArgs: ['-m', 'yt_dlp'] };
      } catch {
        // Continue checking
      }
    }
    return null;
  }
}

export async function checkPipelineCapabilities() {
  let ffmpegAvailable = false;
  try {
    await runBinary(env.ffmpegPath, ['-version'], 5000);
    ffmpegAvailable = true;
  } catch {
    ffmpegAvailable = false;
  }

  const ytDlpResolved = await resolveYtDlpCommand();

  return {
    ffmpeg: ffmpegAvailable,
    ytDlp: Boolean(ytDlpResolved),
    whisper: Boolean(env.openaiApiKey),
    geminiVision: Boolean(env.geminiApiKey),
  };
}

async function fetchDirectInnertubeStreamUrl(youtubeId) {
  try {
    const res = await fetch(
      'https://www.youtube.com/youtubei/v1/player?prettyPrint=false',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'com.google.android.youtube/20.10.38 (Linux; U; Android 14)',
        },
        body: JSON.stringify({
          context: {
            client: {
              clientName: 'ANDROID',
              clientVersion: '20.10.38',
              hl: 'en',
              gl: 'US',
            },
          },
          videoId: youtubeId,
        }),
        signal: AbortSignal.timeout(10000),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const formats = data?.streamingData?.formats || [];
    const mp4Format =
      formats.find((f) => f.url && f.mimeType?.includes('video/mp4')) ||
      formats.find((f) => f.url);
    return mp4Format?.url || null;
  } catch {
    return null;
  }
}

async function downloadYouTubeVideo(youtubeId, tempDir) {
  const ytDlp = await resolveYtDlpCommand();
  const outputPath = path.join(tempDir, 'video.mp4');

  if (ytDlp) {
    try {
      await runBinary(
        ytDlp.cmd,
        [
          ...ytDlp.prefixArgs,
          '-f',
          'best[height<=720][ext=mp4]/best[height<=720]/best',
          '--no-playlist',
          '--max-filesize',
          '180M',
          '-o',
          outputPath,
          `https://www.youtube.com/watch?v=${youtubeId}`,
        ],
        180000
      );
      const stat = await fs.stat(outputPath);
      if (stat.size > 0) {
        return { mediaInput: outputPath, warning: null };
      }
    } catch (err) {
      return {
        mediaInput: null,
        warning: `yt-dlp could not download video (${err.message}).`,
      };
    }
  }

  // Fallback: direct Innertube stream URL if yt-dlp is not installed
  const streamUrl = await fetchDirectInnertubeStreamUrl(youtubeId);
  if (streamUrl) {
    return {
      mediaInput: streamUrl,
      warning: 'yt-dlp not found; attempting direct stream input with FFmpeg.',
    };
  }

  return {
    mediaInput: null,
    warning:
      'yt-dlp is not installed on the server and no direct YouTube stream URL was available. Install yt-dlp + FFmpeg (or upload a local MP4) to enable Whisper + Gemini Vision code OCR.',
  };
}

async function transcribeChunkWithWhisper(chunkPath, timeOffsetSeconds) {
  const audioBuffer = await fs.readFile(chunkPath);
  const formData = new FormData();
  formData.append(
    'file',
    new Blob([audioBuffer], { type: 'audio/mpeg' }),
    path.basename(chunkPath)
  );
  formData.append('model', 'whisper-1');
  formData.append('response_format', 'verbose_json');
  formData.append('timestamp_granularities[]', 'segment');

  const res = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.openaiApiKey}`,
    },
    body: formData,
    signal: AbortSignal.timeout(120000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => res.statusText);
    throw new Error(`Whisper API error (${res.status}): ${errText.slice(0, 180)}`);
  }

  const data = await res.json();
  const segments = Array.isArray(data?.segments) ? data.segments : [];

  if (segments.length === 0 && data?.text) {
    return [{ timestamp: timeOffsetSeconds, text: data.text.trim() }];
  }

  return segments
    .map((seg) => ({
      timestamp: Math.max(0, Math.floor((seg.start || 0) + timeOffsetSeconds)),
      text: String(seg.text || '').trim(),
    }))
    .filter((s) => s.text.length > 0);
}

async function extractSpeechWithWhisper(mediaInput, tempDir) {
  if (!env.openaiApiKey) {
    return {
      transcript: [],
      warning: 'OPENAI_API_KEY is not configured for OpenAI Whisper speech extraction.',
    };
  }

  const audioDir = path.join(tempDir, 'audio');
  await fs.mkdir(audioDir, { recursive: true });
  const segmentPattern = path.join(audioDir, 'chunk_%03d.mp3');

  // Extract mono 16kHz MP3 split into 20-minute chunks so every chunk stays well under Whisper's 25MB limit
  await runBinary(
    env.ffmpegPath,
    [
      '-y',
      '-i',
      mediaInput,
      '-vn',
      '-ac',
      '1',
      '-ar',
      '16000',
      '-b:a',
      '48k',
      '-f',
      'segment',
      '-segment_time',
      '1200',
      '-reset_timestamps',
      '1',
      segmentPattern,
    ],
    180000
  );

  const files = (await fs.readdir(audioDir))
    .filter((f) => f.endsWith('.mp3'))
    .sort();

  if (files.length === 0) {
    return {
      transcript: [],
      warning: 'FFmpeg could not extract an audio track from this video.',
    };
  }

  const allSegments = [];
  for (let i = 0; i < files.length; i += 1) {
    const chunkPath = path.join(audioDir, files[i]);
    const chunkSegments = await transcribeChunkWithWhisper(chunkPath, i * 1200);
    allSegments.push(...chunkSegments);
  }

  return { transcript: allSegments, warning: null };
}

async function callGeminiVisionBatch(frameItems, apiKey) {
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];

  const frameDescriptions = frameItems
    .map((f, idx) => `Image ${idx + 1} -> timestamp ${f.timestamp}s`)
    .join('\n');

  const prompt = `You are a high-precision OCR and code extraction engine analyzing frames from a coding/technical tutorial video.

Frames attached:
${frameDescriptions}

Instructions:
1. Inspect every attached video frame carefully for code editors, IDE windows, terminal commands, SQL/JSON/YAML snippets, or technical slides.
2. For each frame that displays meaningful code or commands, transcribe the COMPLETE, EXACT verbatim code visible on screen (preserve indentation and every visible line; never shorten with "...").
3. Ignore frames that only show a talking head, intro logo, or webcam with no code/commands on screen.
4. If consecutive frames show the exact same unchanged code, only output it once using the clearest frame's timestamp.

Return ONLY valid JSON:
{
  "codeBlocks": [
    {
      "timestamp": 120,
      "title": "Short file name or topic shown on screen",
      "language": "javascript",
      "code": "// complete verbatim code extracted from the video frame",
      "explanation": "1-2 sentences explaining what this code on screen does"
    }
  ]
}`;

  const parts = [{ text: prompt }];
  for (const frame of frameItems) {
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: frame.base64,
      },
    });
  }

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: {
            temperature: 0.1,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(45000),
      });

      if (!res.ok) continue;
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;
      const parsed = JSON.parse(rawText);
      if (Array.isArray(parsed?.codeBlocks)) {
        return parsed.codeBlocks;
      }
    } catch {
      // Try next Gemini model
    }
  }

  return null;
}

function deduplicateCodeBlocks(blocks = []) {
  const unique = [];
  const seenNormalized = new Set();

  for (const block of blocks) {
    const code = String(block.code || '').trim();
    if (!code || code.length < 8) continue;
    const normalized = code.replace(/\s+/g, '');
    if (seenNormalized.has(normalized)) continue;
    seenNormalized.add(normalized);

    unique.push({
      id: `ocr-${Date.now()}-${unique.length + 1}`,
      timestamp: Math.max(0, Math.floor(Number(block.timestamp) || 0)),
      title: String(block.title || 'Code shown on screen').trim(),
      language: String(block.language || 'text').trim().toLowerCase(),
      code,
      explanation: String(block.explanation || '').trim(),
      source: 'gemini-vision',
    });
  }

  return unique.sort((a, b) => a.timestamp - b.timestamp);
}

async function extractCodeWithGeminiVision(mediaInput, tempDir, durationSeconds = 0) {
  if (!env.geminiApiKey) {
    return {
      extractedCodeBlocks: [],
      framesAnalyzed: 0,
      warning: 'GEMINI_API_KEY is not configured for Gemini Vision screen code extraction.',
    };
  }

  const framesDir = path.join(tempDir, 'frames');
  await fs.mkdir(framesDir, { recursive: true });

  // Sample up to 24 evenly spaced keyframes across the video
  const maxFrames = 24;
  const intervalSeconds =
    durationSeconds > 0
      ? Math.max(8, Math.ceil(durationSeconds / maxFrames))
      : 15;

  await runBinary(
    env.ffmpegPath,
    [
      '-y',
      '-i',
      mediaInput,
      '-vf',
      `fps=1/${intervalSeconds},scale=1280:-1`,
      '-frames:v',
      String(maxFrames),
      '-q:v',
      '3',
      path.join(framesDir, 'frame_%03d.jpg'),
    ],
    180000
  );

  const frameFiles = (await fs.readdir(framesDir))
    .filter((f) => f.endsWith('.jpg'))
    .sort();

  if (frameFiles.length === 0) {
    return {
      extractedCodeBlocks: [],
      framesAnalyzed: 0,
      warning: 'FFmpeg could not extract video frames for Vision OCR.',
    };
  }

  const loadedFrames = [];
  for (let i = 0; i < frameFiles.length; i += 1) {
    const filePath = path.join(framesDir, frameFiles[i]);
    const buf = await fs.readFile(filePath);
    loadedFrames.push({
      timestamp: i * intervalSeconds,
      base64: buf.toString('base64'),
    });
  }

  const rawBlocks = [];
  let visionSucceeded = false;
  const batchSize = 6;

  for (let i = 0; i < loadedFrames.length; i += batchSize) {
    const batch = loadedFrames.slice(i, i + batchSize);
    const result = await callGeminiVisionBatch(batch, env.geminiApiKey);
    if (Array.isArray(result)) {
      visionSucceeded = true;
      rawBlocks.push(...result);
    }
  }

  return {
    extractedCodeBlocks: deduplicateCodeBlocks(rawBlocks),
    framesAnalyzed: loadedFrames.length,
    warning: visionSucceeded
      ? null
      : 'Gemini Vision API call failed or returned no parseable response. Check GEMINI_API_KEY and quota.',
  };
}

export async function runMediaPipeline({
  youtubeId = null,
  localFilePath = null,
  durationSeconds = 0,
}) {
  const capabilities = await checkPipelineCapabilities();
  const warnings = [];
  let whisperTranscript = [];
  let extractedCodeBlocks = [];
  let framesAnalyzed = 0;
  let speechSource = 'none';
  let codeSource = 'none';

  if (!capabilities.ffmpeg) {
    warnings.push(
      'FFmpeg is not installed or not in PATH. Install FFmpeg (or set FFMPEG_PATH in .env) to enable Whisper audio extraction and Vision frame OCR.'
    );
    return {
      capabilities,
      whisperTranscript,
      extractedCodeBlocks,
      framesAnalyzed,
      speechSource,
      codeSource,
      warnings,
    };
  }

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'vidnotes-'));

  try {
    let mediaInput = localFilePath;
    if (!mediaInput && youtubeId) {
      const download = await downloadYouTubeVideo(youtubeId, tempDir);
      mediaInput = download.mediaInput;
      if (download.warning) warnings.push(download.warning);
    }

    if (!mediaInput) {
      return {
        capabilities,
        whisperTranscript,
        extractedCodeBlocks,
        framesAnalyzed,
        speechSource,
        codeSource,
        warnings,
      };
    }

    // Run Whisper speech extraction & Gemini Vision frame code extraction in parallel
    const [whisperRes, visionRes] = await Promise.all([
      extractSpeechWithWhisper(mediaInput, tempDir).catch((err) => ({
        transcript: [],
        warning: `Whisper extraction failed: ${err.message}`,
      })),
      extractCodeWithGeminiVision(mediaInput, tempDir, durationSeconds).catch(
        (err) => ({
          extractedCodeBlocks: [],
          framesAnalyzed: 0,
          warning: `Gemini Vision OCR failed: ${err.message}`,
        })
      ),
    ]);

    if (whisperRes.warning) warnings.push(whisperRes.warning);
    if (visionRes.warning) warnings.push(visionRes.warning);

    if (whisperRes.transcript.length > 0) {
      whisperTranscript = whisperRes.transcript;
      speechSource = 'openai-whisper';
    }

    extractedCodeBlocks = visionRes.extractedCodeBlocks || [];
    framesAnalyzed = visionRes.framesAnalyzed || 0;
    if (extractedCodeBlocks.length > 0 || framesAnalyzed > 0) {
      codeSource = env.geminiApiKey ? 'gemini-vision' : 'none';
    }

    return {
      capabilities,
      whisperTranscript,
      extractedCodeBlocks,
      framesAnalyzed,
      speechSource,
      codeSource,
      warnings,
    };
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => {});
  }
}
