const WATCH_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
};

export function extractYouTubeId(input) {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '');

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const vParam = url.searchParams.get('v');
      if (vParam && /^[a-zA-Z0-9_-]{11}$/.test(vParam)) {
        return vParam;
      }

      const pathParts = url.pathname.split('/').filter(Boolean);
      if (
        ['embed', 'shorts', 'live'].includes(pathParts[0]) &&
        /^[a-zA-Z0-9_-]{11}$/.test(pathParts[1])
      ) {
        return pathParts[1];
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function formatDuration(totalSeconds) {
  const safe = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const pad = (n) => String(n).padStart(2, '0');
  if (hours > 0) return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  return `${pad(minutes)}:${pad(seconds)}`;
}

function decodeHtmlEntities(str) {
  return String(str || '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_m, dec) => String.fromCharCode(Number(dec)))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractBalancedJson(html, marker) {
  const idx = html.indexOf(marker);
  if (idx === -1) return null;

  const start = html.indexOf('{', idx + marker.length);
  if (start === -1) return null;

  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = start; i < html.length; i += 1) {
    const ch = html[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, i + 1));
        } catch {
          return null;
        }
      }
    }
  }

  return null;
}

async function fetchInnertubePlayer(youtubeId) {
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
    return await res.json();
  } catch {
    return null;
  }
}

async function fetchOEmbedMetadata(youtubeId) {
  try {
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${youtubeId}`
    )}&format=json`;
    const res = await fetch(oembedUrl, { signal: AbortSignal.timeout(7000) });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

function mergeShortTranscriptLines(rawLines) {
  const merged = [];
  let current = null;

  for (const item of rawLines) {
    if (!current) {
      current = { timestamp: item.timestamp, text: item.text };
      continue;
    }

    const gap = item.timestamp - current.timestamp;
    if (gap < 15 && current.text.length < 220) {
      current.text = `${current.text} ${item.text}`.trim();
    } else {
      merged.push(current);
      current = { timestamp: item.timestamp, text: item.text };
    }
  }

  if (current) merged.push(current);
  return merged;
}

async function fetchCaptionsTrack(trackUrl) {
  try {
    const jsonUrl = trackUrl.includes('fmt=')
      ? trackUrl
      : `${trackUrl}&fmt=json3`;
    const res = await fetch(jsonUrl, {
      headers: WATCH_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (res.ok) {
      const text = await res.text();
      if (text.trim().startsWith('{')) {
        const parsed = JSON.parse(text);
        const lines = [];
        for (const ev of parsed.events || []) {
          if (!ev.segs) continue;
          const phrase = decodeHtmlEntities(
            ev.segs.map((s) => s.utf8 || '').join('')
          );
          if (!phrase) continue;
          lines.push({
            timestamp: Math.max(0, Math.floor((ev.tStartMs || 0) / 1000)),
            text: phrase,
          });
        }
        if (lines.length > 0) return mergeShortTranscriptLines(lines);
      }
    }
  } catch {
    // Fall back to XML parsing below
  }

  try {
    const res = await fetch(trackUrl, {
      headers: WATCH_HEADERS,
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const lines = [];
    const regex = /<text\s+start="([^"]+)"[^>]*>([\s\S]*?)<\/text>/g;
    let match = regex.exec(xml);
    while (match) {
      const startSec = Math.max(0, Math.floor(Number.parseFloat(match[1]) || 0));
      const phrase = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, ' '));
      if (phrase) {
        lines.push({ timestamp: startSec, text: phrase });
      }
      match = regex.exec(xml);
    }
    return mergeShortTranscriptLines(lines);
  } catch {
    return [];
  }
}

function pickBestCaptionTrack(tracks = []) {
  if (!Array.isArray(tracks) || tracks.length === 0) return null;
  return (
    tracks.find((t) => t.languageCode === 'en' && t.kind !== 'asr') ||
    tracks.find((t) => t.languageCode?.startsWith('en')) ||
    tracks[0]
  );
}

export async function fetchYouTubeVideoData(youtubeId) {
  let title = '';
  let channel = '';
  let duration = '00:00';
  let durationSeconds = 0;
  let description = '';
  let keywords = [];
  let transcript = [];

  // 1. Try Innertube player API first (most reliable for captionTracks)
  const innertube = await fetchInnertubePlayer(youtubeId);
  if (innertube?.videoDetails) {
    const details = innertube.videoDetails;
    title = details.title || '';
    channel = details.author || '';
    durationSeconds = Number.parseInt(details.lengthSeconds || '0', 10) || 0;
    duration = formatDuration(durationSeconds);
    description = details.shortDescription || '';
    keywords = Array.isArray(details.keywords) ? details.keywords.slice(0, 6) : [];
  }

  const innertubeTracks =
    innertube?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
  const bestInnertubeTrack = pickBestCaptionTrack(innertubeTracks);
  if (bestInnertubeTrack?.baseUrl) {
    transcript = await fetchCaptionsTrack(bestInnertubeTrack.baseUrl);
  }

  // 2. Fallback to watch page HTML if metadata or transcript is still missing
  if (!title || transcript.length === 0) {
    try {
      const watchRes = await fetch(`https://www.youtube.com/watch?v=${youtubeId}`, {
        headers: WATCH_HEADERS,
        signal: AbortSignal.timeout(10000),
      });

      if (watchRes.ok) {
        const html = await watchRes.text();
        const playerResponse =
          extractBalancedJson(html, 'var ytInitialPlayerResponse =') ||
          extractBalancedJson(html, 'ytInitialPlayerResponse =');

        const details = playerResponse?.videoDetails;
        if (details) {
          title = title || details.title || '';
          channel = channel || details.author || '';
          if (duration === '00:00' && details.lengthSeconds) {
            durationSeconds = Number.parseInt(details.lengthSeconds, 10) || 0;
            duration = formatDuration(durationSeconds);
          }
          description = description || details.shortDescription || '';
          if (keywords.length === 0 && Array.isArray(details.keywords)) {
            keywords = details.keywords.slice(0, 6);
          }
        }

        if (transcript.length === 0) {
          const tracks =
            playerResponse?.captions?.playerCaptionsTracklistRenderer?.captionTracks ||
            [];
          const bestTrack = pickBestCaptionTrack(tracks);
          if (bestTrack?.baseUrl) {
            transcript = await fetchCaptionsTrack(bestTrack.baseUrl);
          }
        }
      }
    } catch {
      // Continue to oEmbed fallback
    }
  }

  // 3. Fallback to oEmbed for title/channel
  if (!title || !channel) {
    const oembed = await fetchOEmbedMetadata(youtubeId);
    if (oembed) {
      title = title || oembed.title || '';
      channel = channel || oembed.author_name || '';
    }
  }

  return {
    youtubeId,
    title: title || `YouTube Video (${youtubeId})`,
    channel: channel || 'YouTube',
    duration,
    durationSeconds,
    description,
    keywords,
    transcript,
  };
}
