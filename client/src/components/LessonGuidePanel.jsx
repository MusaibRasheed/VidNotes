import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Code2,
  Copy,
  Download,
  Eye,
  FileText,
  Play,
  Plus,
  Search,
} from 'lucide-react';
import { formatTimestamp } from '../data/mockVideos.js';

const LANG_EXT = {
  javascript: 'js',
  js: 'js',
  jsx: 'jsx',
  typescript: 'ts',
  ts: 'ts',
  tsx: 'tsx',
  python: 'py',
  py: 'py',
  sql: 'sql',
  html: 'html',
  css: 'css',
  bash: 'sh',
  sh: 'sh',
  json: 'json',
};

export default function LessonGuidePanel({
  sections = [],
  extractedCodeBlocks = [],
  transcript = [],
  currentTime = 0,
  onSeek,
  onSaveAsNote,
}) {
  const [view, setView] = useState('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const activeSectionId = useMemo(() => {
    if (!sections.length || currentTime <= 0) return null;
    const sorted = [...sections].sort((a, b) => a.timestamp - b.timestamp);
    let active = null;
    for (const sec of sorted) {
      if (sec.timestamp <= currentTime) active = sec.id;
      else break;
    }
    return active;
  }, [sections, currentTime]);

  const activeTranscriptIdx = useMemo(() => {
    if (!transcript.length || currentTime <= 0) return -1;
    let idx = -1;
    for (let i = 0; i < transcript.length; i += 1) {
      if (transcript[i].timestamp <= currentTime) idx = i;
      else break;
    }
    return idx;
  }, [transcript, currentTime]);

  // Combine Gemini Vision extracted code blocks with code snippets from lesson sections
  const allCodeItems = useMemo(() => {
    const items = [];
    const seen = new Set();

    for (const block of extractedCodeBlocks) {
      const code = block.code?.trim();
      if (!code) continue;
      const norm = code.replace(/\s+/g, '');
      if (seen.has(norm)) continue;
      seen.add(norm);
      items.push({
        id: block.id,
        timestamp: block.timestamp,
        title: block.title,
        language: block.language || 'text',
        code,
        explanation: block.explanation || '',
        source: block.source || 'gemini-vision',
      });
    }

    for (const sec of sections) {
      const code = sec.codeSnippet?.trim();
      if (!code) continue;
      const norm = code.replace(/\s+/g, '');
      if (seen.has(norm)) continue;
      seen.add(norm);
      items.push({
        id: `sec-code-${sec.id}`,
        timestamp: sec.timestamp,
        title: sec.heading,
        language: sec.codeLanguage || 'text',
        code,
        explanation: sec.explanation || '',
        source: 'lesson-guide',
      });
    }

    return items.sort((a, b) => a.timestamp - b.timestamp);
  }, [extractedCodeBlocks, sections]);

  const filteredSections = useMemo(() => {
    const q = query.trim().toLowerCase();
    return sections.filter((sec) => {
      if (!q) return true;
      return (
        sec.heading?.toLowerCase().includes(q) ||
        sec.explanation?.toLowerCase().includes(q) ||
        sec.keyPoints?.some((kp) => kp.toLowerCase().includes(q)) ||
        sec.codeSnippet?.toLowerCase().includes(q)
      );
    });
  }, [sections, query]);

  const filteredCodeItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allCodeItems;
    return allCodeItems.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.language?.toLowerCase().includes(q) ||
        item.code?.toLowerCase().includes(q) ||
        item.explanation?.toLowerCase().includes(q)
    );
  }, [allCodeItems, query]);

  const filteredTranscript = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transcript
      .map((item, idx) => ({ ...item, originalIdx: idx }))
      .filter(
        (item) =>
          !q ||
          item.text.toLowerCase().includes(q) ||
          formatTimestamp(item.timestamp).includes(q)
      );
  }, [transcript, query]);

  async function handleCopyCode(id, code) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handleDownloadSnippet(item) {
    const ext = LANG_EXT[item.language?.toLowerCase()] || 'txt';
    const safeName = (item.title || 'snippet')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'snippet';
    const blob = new Blob([item.code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function handleDownloadAllCode() {
    if (allCodeItems.length === 0) return;
    const bundle = allCodeItems
      .map(
        (item) =>
          `// ============================================\n// [${formatTimestamp(item.timestamp)}] ${item.title} (${item.language})\n// ============================================\n${item.code}`
      )
      .join('\n\n');
    const blob = new Blob([bundle], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'extracted-video-code.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className="mt-4 space-y-5">
      {/* Sub-view switcher & search */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setView('all')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            view === 'all'
              ? 'bg-[#16c47f] text-[#06140e]'
              : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:text-white'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Full Lesson &amp; Code ({sections.length})
        </button>

        <button
          type="button"
          onClick={() => setView('code')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            view === 'code'
              ? 'bg-[#16c47f] text-[#06140e]'
              : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:text-white'
          }`}
        >
          <Code2 className="h-3.5 w-3.5" />
          Screen Code OCR ({allCodeItems.length})
        </button>

        <button
          type="button"
          onClick={() => setView('transcript')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
            view === 'transcript'
              ? 'bg-[#16c47f] text-[#06140e]'
              : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:text-white'
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          Spoken Transcript ({transcript.length})
        </button>

        <div className="relative flex-1 min-w-[190px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search teaching text, code, or transcript..."
            className="w-full rounded-xl border border-[#1f293d] bg-[#0b101b] py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#16c47f] focus:outline-none"
          />
        </div>
      </div>

      {/* Screen-Extracted Code Gallery View */}
      {view === 'code' && (
        <div className="space-y-4">
          {allCodeItems.length > 0 && (
            <div className="flex items-center justify-between rounded-xl border border-[#1b2336] bg-[#0b101b] px-4 py-2.5 text-xs">
              <span className="text-slate-300">
                Showing <strong className="text-[#18c783]">{filteredCodeItems.length}</strong>{' '}
                code snippets extracted from video frames &amp; lesson
              </span>
              <button
                type="button"
                onClick={handleDownloadAllCode}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#16c47f]/40 bg-[#16c47f]/10 px-2.5 py-1 font-medium text-[#18c783] hover:bg-[#16c47f]/20 transition"
              >
                <Download className="h-3.5 w-3.5" />
                Download All Code
              </button>
            </div>
          )}

          {filteredCodeItems.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1f293d] bg-[#0b101b]/50 p-8 text-center text-sm text-slate-400">
              No screen-extracted code blocks yet. Ensure FFmpeg + Gemini Vision are active and click Refresh Full Lesson.
            </div>
          ) : (
            filteredCodeItems.map((item) => (
              <div
                key={item.id}
                className="overflow-hidden rounded-2xl border border-[#22304d] bg-[#050811] shadow-lg"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#192236] bg-[#0a101d] px-4 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSeek(item.timestamp)}
                      className="inline-flex items-center gap-1 rounded-md bg-[#16c47f]/15 px-2 py-0.5 font-mono text-xs font-semibold text-[#18c783] hover:bg-[#16c47f]/25"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      {formatTimestamp(item.timestamp)}
                    </button>
                    <span className="text-xs font-semibold text-white">
                      {item.title}
                    </span>
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-300">
                      {item.language}
                    </span>
                    {item.source === 'gemini-vision' && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                        <Eye className="h-3 w-3" />
                        Gemini Vision OCR
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadSnippet(item)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#1f293d] bg-[#0f1624] px-2 py-1 text-[11px] text-slate-300 hover:text-white transition"
                    >
                      <Download className="h-3 w-3" />
                      Save File
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyCode(item.id, item.code)}
                      className="inline-flex items-center gap-1 rounded-md border border-[#1f293d] bg-[#0f1624] px-2 py-1 text-[11px] text-slate-300 hover:border-[#16c47f]/50 hover:text-white transition"
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3 w-3 text-[#18c783]" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {item.explanation && (
                  <p className="border-b border-[#141c2e] bg-[#080d18] px-4 py-2.5 text-xs leading-relaxed text-slate-300">
                    {item.explanation}
                  </p>
                )}

                <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-emerald-200 whitespace-pre">
                  <code>{item.code}</code>
                </pre>
              </div>
            ))
          )}
        </div>
      )}

      {/* Detailed Teaching Text + Full Code */}
      {view === 'all' && (
        filteredSections.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#1f293d] bg-[#0b101b]/50 p-8 text-center text-sm text-slate-400">
            {sections.length === 0
              ? 'No detailed lesson guide available for this video yet.'
              : 'No lesson topics match your search.'}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredSections.map((sec) => {
              const isActive = sec.id === activeSectionId;
              return (
                <article
                  key={sec.id}
                  className={`rounded-2xl border p-5 transition ${
                    isActive
                      ? 'border-[#16c47f]/60 bg-[#0d1924] shadow-lg shadow-[#16c47f]/5'
                      : 'border-[#1b2336] bg-[#0b101b] hover:border-[#2a3652]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSeek(sec.timestamp)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#16c47f]/15 px-2.5 py-1 font-mono text-xs font-semibold text-[#18c783] ring-1 ring-[#16c47f]/30 transition hover:bg-[#16c47f]/25 hover:text-white"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        {formatTimestamp(sec.timestamp)}
                      </button>
                      <h3 className="text-base font-bold text-white">
                        {sec.heading}
                      </h3>
                      {isActive && (
                        <span className="rounded-full bg-[#16c47f]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#18c783]">
                          Playing
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onSaveAsNote?.({
                          timestamp: sec.timestamp,
                          title: sec.heading.replace(/^\d+\.\s*/, ''),
                          content: [
                            sec.explanation,
                            ...(sec.keyPoints || []).map((kp) => `• ${kp}`),
                            sec.codeSnippet ? `\n${sec.codeSnippet}` : '',
                          ]
                            .filter(Boolean)
                            .join('\n'),
                        })
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1f293d] bg-[#0f1624] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-[#16c47f]/50 hover:text-[#18c783]"
                    >
                      <Plus className="h-3 w-3" />
                      Save to Notes
                    </button>
                  </div>

                  {/* Full Teacher Explanation Text */}
                  <p className="mt-3 whitespace-pre-line text-[14.5px] leading-7 text-slate-200">
                    {sec.explanation}
                  </p>

                  {Array.isArray(sec.keyPoints) && sec.keyPoints.length > 0 && (
                    <ul className="mt-3.5 space-y-2 border-l-2 border-[#16c47f]/40 pl-4">
                      {sec.keyPoints.map((point, idx) => (
                        <li
                          key={idx}
                          className="text-[13.5px] leading-relaxed text-slate-300"
                        >
                          {point}
                        </li>
                      ))}
                    </ul>
                  )}

                  {/* Complete Code Block from Video */}
                  {sec.codeSnippet && (
                    <div className="mt-4 overflow-hidden rounded-xl border border-[#22304d] bg-[#050811] shadow-inner">
                      <div className="flex items-center justify-between border-b border-[#192236] bg-[#0a101d] px-3.5 py-2 text-[11px] text-slate-300">
                        <span className="inline-flex items-center gap-1.5 font-mono font-medium">
                          <Code2 className="h-3.5 w-3.5 text-[#18c783]" />
                          {sec.codeLanguage
                            ? `${sec.codeLanguage.toUpperCase()} — Full Code`
                            : 'Full Code from Video'}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(sec.id, sec.codeSnippet)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#1f293d] bg-[#0f1624] px-2 py-0.5 text-slate-300 hover:border-[#16c47f]/50 hover:text-white transition"
                        >
                          {copiedId === sec.id ? (
                            <>
                              <Check className="h-3 w-3 text-[#18c783]" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              Copy Code
                            </>
                          )}
                        </button>
                      </div>
                      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-emerald-200 whitespace-pre">
                        <code>{sec.codeSnippet}</code>
                      </pre>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      )}

      {/* Full Spoken Transcript */}
      {(view === 'transcript' || (view === 'all' && transcript.length > 0)) && (
        <div className="space-y-2.5 pt-2">
          <div className="flex items-center justify-between">
            <h3 className="inline-flex items-center gap-2 text-sm font-bold text-white">
              <FileText className="h-4 w-4 text-[#18c783]" />
              Full Spoken Transcript ({filteredTranscript.length} segments)
            </h3>
            <span className="text-[11px] text-slate-400">
              Click any timestamp to jump
            </span>
          </div>

          {filteredTranscript.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#1f293d] bg-[#0b101b]/50 p-8 text-center text-sm text-slate-400">
              {transcript.length === 0
                ? 'No spoken transcript was extracted for this video.'
                : 'No transcript lines match your search.'}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#1b2336] bg-[#0b101b] divide-y divide-[#172033]">
              {filteredTranscript.map((line) => {
                const isActive = line.originalIdx === activeTranscriptIdx;
                return (
                  <div
                    key={`${line.timestamp}-${line.originalIdx}`}
                    className={`flex items-start gap-3 p-3.5 transition ${
                      isActive ? 'bg-[#0d1924]' : 'hover:bg-[#0e1526]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSeek(line.timestamp)}
                      className={`mt-0.5 shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-semibold transition ${
                        isActive
                          ? 'bg-[#16c47f] text-[#06140e]'
                          : 'bg-[#16c47f]/15 text-[#18c783] hover:bg-[#16c47f]/25'
                      }`}
                    >
                      {formatTimestamp(line.timestamp)}
                    </button>
                    <p
                      className={`flex-1 text-sm leading-relaxed ${
                        isActive ? 'text-white font-medium' : 'text-slate-300'
                      }`}
                    >
                      {line.text}
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onSaveAsNote?.({
                          timestamp: line.timestamp,
                          title: line.text.slice(0, 55),
                          content: line.text,
                        })
                      }
                      title="Save line to Community Notes"
                      className="shrink-0 rounded-lg border border-[#1f293d] px-2 py-1 text-[11px] text-slate-400 hover:border-[#16c47f]/50 hover:text-[#18c783] transition"
                    >
                      + Note
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
