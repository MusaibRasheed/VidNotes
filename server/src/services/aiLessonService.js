import env from '../config/env.js';

function formatTime(seconds) {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatTranscriptForPrompt(transcript = [], maxChars = 40000) {
  const lines = transcript.map(
    (line) => `[${formatTime(line.timestamp)}] ${line.text}`
  );
  const full = lines.join('\n');
  if (full.length <= maxChars) return full;

  const step = Math.ceil(lines.length / Math.floor(lines.length * (maxChars / full.length)));
  return lines.filter((_l, idx) => idx % step === 0).join('\n').slice(0, maxChars);
}

function formatVisionCodeForPrompt(extractedCodeBlocks = []) {
  if (!Array.isArray(extractedCodeBlocks) || extractedCodeBlocks.length === 0) {
    return '';
  }
  return extractedCodeBlocks
    .map(
      (b) =>
        `[${formatTime(b.timestamp)}] (${b.language || 'code'}) ${b.title}:\n${b.code}`
    )
    .join('\n\n')
    .slice(0, 14000);
}

function buildLessonPrompt(videoData, extractedCodeBlocks = []) {
  const transcriptText = formatTranscriptForPrompt(videoData.transcript);
  const visionCodeText = formatVisionCodeForPrompt(extractedCodeBlocks);
  const descriptionText = (videoData.description || '').slice(0, 3500);

  const parts = [];
  if (transcriptText) parts.push(`FULL SPOKEN TRANSCRIPT:\n${transcriptText}`);
  if (visionCodeText) {
    parts.push(`CODE EXTRACTED FROM VIDEO FRAMES (OCR / VISION):\n${visionCodeText}`);
  }
  if (descriptionText) parts.push(`VIDEO DESCRIPTION:\n${descriptionText}`);

  return `You are an expert technical educator. Your job is to write COMPLETE, FULL-TEXT lecture notes of EVERYTHING the teacher teaches in this video so a student can read the entire lesson and all full code examples right beside the video player without missing any detail.

VIDEO TITLE: ${videoData.title}
CHANNEL: ${videoData.channel}
DURATION: ${videoData.duration}

${parts.join('\n\n')}

CRITICAL INSTRUCTIONS:
1. Cover EVERY topic taught by the teacher from start to finish in chronological order (typically 5 to 12 detailed sections).
2. Write FULL, thorough explanations in "explanation" (3 to 6 rich sentences per section — explain the concepts, how they work, why they are used, and edge cases just like the teacher does).
3. Include specific "keyPoints" (3 to 6 concrete takeaways per section).
4. Whenever code is shown on screen (see extracted Vision code above) or explained by the teacher, include the COMPLETE, full, un-abbreviated code inside "codeSnippet" (preserve every line and indentation; NEVER use "// ..."), and set "codeLanguage".
5. Also produce concise "notes" matching each section for quick review.

Return ONLY valid JSON matching this schema:
{
  "summary": "3-4 sentence overview of everything taught in the video",
  "tags": ["2 to 4 short topic tags"],
  "lessonSections": [
    {
      "timestamp": 0,
      "heading": "1. Topic Title",
      "explanation": "Full detailed text teaching everything covered in this section...",
      "keyPoints": ["Detailed point 1", "Detailed point 2", "Detailed point 3"],
      "codeLanguage": "javascript",
      "codeSnippet": "// Complete multi-line code taught in this section"
    }
  ],
  "notes": [
    {
      "timestamp": 0,
      "title": "Section title",
      "content": "Clear summary of key concept"
    }
  ]
}
Every timestamp must be an integer number of seconds.`;
}

async function callGemini(prompt, apiKey) {
  const models = ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-1.5-flash'];
  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.25,
            responseMimeType: 'application/json',
          },
        }),
        signal: AbortSignal.timeout(40000),
      });

      if (!res.ok) continue;
      const data = await res.json();
      const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) continue;
      return JSON.parse(rawText);
    } catch {
      // Try next model
    }
  }
  return null;
}

async function callOpenAI(prompt, apiKey) {
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.25,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(40000),
    });

    if (!res.ok) return null;
    const data = await res.json();
    const rawText = data?.choices?.[0]?.message?.content;
    if (!rawText) return null;
    return JSON.parse(rawText);
  } catch {
    return null;
  }
}

function attachVisionCodeToSections(sections, extractedCodeBlocks = []) {
  if (!extractedCodeBlocks.length || !sections.length) return sections;

  const updated = sections.map((sec) => ({ ...sec }));
  for (const block of extractedCodeBlocks) {
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < updated.length; i += 1) {
      const dist = Math.abs(updated[i].timestamp - block.timestamp);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    if (!updated[bestIdx].codeSnippet) {
      updated[bestIdx].codeSnippet = block.code;
      updated[bestIdx].codeLanguage = block.language || '';
    }
  }
  return updated;
}

function buildFallbackFromTranscript(videoData, authorName, extractedCodeBlocks = []) {
  const { transcript, description, title, keywords } = videoData;

  const tags =
    keywords && keywords.length > 0
      ? keywords.slice(0, 4)
      : ['Study Notes', 'YouTube'];

  if (transcript.length > 0) {
    const blocks = [];
    let currentBlock = null;

    for (const line of transcript) {
      if (!currentBlock) {
        currentBlock = {
          timestamp: line.timestamp,
          lines: [line.text],
        };
        continue;
      }

      if (line.timestamp - currentBlock.timestamp < 70 && currentBlock.lines.length < 8) {
        currentBlock.lines.push(line.text);
      } else {
        blocks.push(currentBlock);
        currentBlock = {
          timestamp: line.timestamp,
          lines: [line.text],
        };
      }
    }
    if (currentBlock) blocks.push(currentBlock);

    let lessonSections = blocks.map((block, idx) => {
      const fullText = block.lines.join(' ');
      const firstSentence = block.lines[0].slice(0, 70).replace(/[,:;]+$/, '');
      return {
        id: `ls-${videoData.youtubeId}-${idx + 1}`,
        timestamp: block.timestamp,
        heading: `${idx + 1}. ${firstSentence}${block.lines[0].length > 70 ? '...' : ''}`,
        explanation: fullText,
        keyPoints: block.lines,
        codeLanguage: '',
        codeSnippet: '',
      };
    });

    lessonSections = attachVisionCodeToSections(lessonSections, extractedCodeBlocks);

    const notes = lessonSections.map((sec, idx) => ({
      id: `n-${Date.now()}-${idx + 1}`,
      timestamp: sec.timestamp,
      title: sec.heading.replace(/^\d+\.\s*/, ''),
      content: sec.explanation,
      author: authorName || 'VidNotes AI',
      votes: 1,
      edited: false,
    }));

    const summary = `Complete spoken transcript breakdown for "${title}" across ${lessonSections.length} timestamped sections.`;

    return { summary, tags, lessonSections, notes, aiUsed: false };
  }

  if (extractedCodeBlocks.length > 0) {
    const lessonSections = extractedCodeBlocks.map((block, idx) => ({
      id: `ls-${videoData.youtubeId}-${idx + 1}`,
      timestamp: block.timestamp,
      heading: `${idx + 1}. ${block.title}`,
      explanation:
        block.explanation ||
        `Code extracted from the video screen at ${formatTime(block.timestamp)}.`,
      keyPoints: [],
      codeLanguage: block.language || '',
      codeSnippet: block.code,
    }));

    const notes = lessonSections.map((sec, idx) => ({
      id: `n-${Date.now()}-${idx + 1}`,
      timestamp: sec.timestamp,
      title: sec.heading.replace(/^\d+\.\s*/, ''),
      content: sec.explanation,
      author: authorName || 'VidNotes AI',
      votes: 1,
      edited: false,
    }));

    return {
      summary: `Extracted ${extractedCodeBlocks.length} code blocks from "${title}" using Gemini Vision OCR.`,
      tags,
      lessonSections,
      notes,
      aiUsed: false,
    };
  }

  const cleanDesc = (description || '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('http'));

  const summary =
    cleanDesc.slice(0, 3).join(' ') ||
    `Study workspace for "${title}". Spoken transcript and screen OCR were unavailable (see pipeline diagnostics).`;

  const lessonSections = [
    {
      id: `ls-${videoData.youtubeId}-1`,
      timestamp: 0,
      heading: '1. Video Overview & Description Notes',
      explanation: summary,
      keyPoints:
        cleanDesc.length > 0
          ? cleanDesc.slice(0, 8)
          : ['Add timestamped notes and code snippets directly beside the video as you watch.'],
      codeLanguage: '',
      codeSnippet: '',
    },
  ];

  const notes = [
    {
      id: `n-${Date.now()}-1`,
      timestamp: 0,
      title: 'Video Overview',
      content: summary,
      author: authorName || 'VidNotes AI',
      votes: 1,
      edited: false,
    },
  ];

  return { summary, tags, lessonSections, notes, aiUsed: false };
}

export async function buildLessonFromVideo(
  videoData,
  authorName = 'VidNotes AI',
  extractedCodeBlocks = []
) {
  const hasSource =
    videoData.transcript.length > 0 ||
    extractedCodeBlocks.length > 0 ||
    (videoData.description || '').trim().length > 40;

  if ((env.geminiApiKey || env.openaiApiKey) && hasSource) {
    try {
      const prompt = buildLessonPrompt(videoData, extractedCodeBlocks);
      const parsed = env.geminiApiKey
        ? await callGemini(prompt, env.geminiApiKey)
        : await callOpenAI(prompt, env.openaiApiKey);

      if (parsed && Array.isArray(parsed.lessonSections) && parsed.lessonSections.length > 0) {
        let lessonSections = parsed.lessonSections.map((sec, idx) => ({
          id: `ls-${videoData.youtubeId}-${idx + 1}`,
          timestamp: Math.max(0, Math.floor(Number(sec.timestamp) || 0)),
          heading: String(sec.heading || `Section ${idx + 1}`).trim(),
          explanation: String(sec.explanation || '').trim(),
          keyPoints: Array.isArray(sec.keyPoints)
            ? sec.keyPoints.map((p) => String(p).trim()).filter(Boolean)
            : [],
          codeLanguage: typeof sec.codeLanguage === 'string' ? sec.codeLanguage.trim() : '',
          codeSnippet: typeof sec.codeSnippet === 'string' ? sec.codeSnippet.trim() : '',
        }));

        lessonSections = attachVisionCodeToSections(lessonSections, extractedCodeBlocks);

        const notes =
          Array.isArray(parsed.notes) && parsed.notes.length > 0
            ? parsed.notes.map((n, idx) => ({
                id: `n-${Date.now()}-${idx + 1}`,
                timestamp: Math.max(0, Math.floor(Number(n.timestamp) || 0)),
                title: String(n.title || `Key Point ${idx + 1}`).trim(),
                content: String(n.content || '').trim(),
                author: authorName || 'VidNotes AI',
                votes: 1,
                edited: false,
              }))
            : lessonSections.map((sec, idx) => ({
                id: `n-${Date.now()}-${idx + 1}`,
                timestamp: sec.timestamp,
                title: sec.heading.replace(/^\d+\.\s*/, ''),
                content: sec.explanation,
                author: authorName || 'VidNotes AI',
                votes: 1,
                edited: false,
              }));

        return {
          summary: String(parsed.summary || '').trim() || `AI study guide for ${videoData.title}.`,
          tags:
            Array.isArray(parsed.tags) && parsed.tags.length > 0
              ? parsed.tags.slice(0, 4).map(String)
              : ['AI Generated', 'Study Notes'],
          lessonSections,
          notes,
          aiUsed: true,
        };
      }
    } catch {
      // Fall back cleanly
    }
  }

  return buildFallbackFromTranscript(videoData, authorName, extractedCodeBlocks);
}
