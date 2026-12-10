import { useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Copy,
  Download,
  FileVideo,
  Filter,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import LessonGuidePanel from '../components/LessonGuidePanel.jsx';
import NoteItem from '../components/NoteItem.jsx';
import StudyToolsPanel from '../components/StudyToolsPanel.jsx';
import YouTubePlayer from '../components/YouTubePlayer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotes } from '../context/NotesContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { parseTimestamp, formatTimestamp } from '../data/mockVideos.js';

export default function VideoNotesPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    getVideoById,
    localMediaUrls,
    regenerateVideoLesson,
    addNote,
    updateNote,
    deleteNote,
    restoreNote,
    voteNote,
    toggleReviewed,
    isBookmarked,
    toggleBookmark,
  } = useNotes();
  const { addToast } = useToast();

  const video = getVideoById(id);
  const localVideoSrc = video ? localMediaUrls?.[video.youtubeId] : null;
  const localVideoRef = useRef(null);
  const bookmarked = video ? isBookmarked(video.id) : false;

  const [seekRequest, setSeekRequest] = useState(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [activeTab, setActiveTab] = useState('lesson');
  const [isRegenerating, setIsRegenerating] = useState(false);

  const [noteSort, setNoteSort] = useState('time');
  const [noteSearch, setNoteSearch] = useState('');
  const [unreviewedOnly, setUnreviewedOnly] = useState(false);
  const [copied, setCopied] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTimestamp, setNewTimestamp] = useState('01:00');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [formError, setFormError] = useState('');

  const activeNoteId = useMemo(() => {
    if (!video || currentTime <= 0) return null;
    const chronological = [...video.notes].sort((a, b) => a.timestamp - b.timestamp);
    let currentId = null;
    for (const note of chronological) {
      if (note.timestamp <= currentTime) {
        currentId = note.id;
      } else {
        break;
      }
    }
    return currentId;
  }, [video, currentTime]);

  const filteredNotes = useMemo(() => {
    if (!video) return [];
    const q = noteSearch.trim().toLowerCase();

    const filtered = video.notes.filter((note) => {
      if (unreviewedOnly && note.reviewed) return false;
      if (!q) return true;
      function handleSaveFromLesson({ timestamp, title, content }) {
    addNote(video.id, {
      timestamp,
      title,
      content,
      author: user?.username || 'guest_learner',
    });
    addToast({ message: 'Saved to Community Notes', type: 'success' });
  }

  return (
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.author.toLowerCase().includes(q) ||
        formatTimestamp(note.timestamp).includes(q)
      );
    });

    return [...filtered].sort((a, b) => {
      if (noteSort === 'votes') {
        return b.votes - a.votes || a.timestamp - b.timestamp;
      }
      return a.timestamp - b.timestamp;
    });
  }, [video, noteSearch, unreviewedOnly, noteSort]);

  const reviewedCount = video?.notes.filter((n) => n.reviewed).length || 0;
  const totalNotes = video?.notes.length || 0;
  const progress = totalNotes > 0 ? Math.round((reviewedCount / totalNotes) * 100) : 0;

  if (!video) {
    function handleSaveFromLesson({ timestamp, title, content }) {
    addNote(video.id, {
      timestamp,
      title,
      content,
      author: user?.username || 'guest_learner',
    });
    addToast({ message: 'Saved to Community Notes', type: 'success' });
  }

  return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-white">Video notes not found</h1>
        <p className="mt-2 text-sm text-slate-400">
          This note collection may have been removed or the link is invalid.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#16c47f] px-4 py-2 text-sm font-semibold text-[#06140e] hover:bg-[#1bd68c]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>
      </div>
    );
  }

  function handleSeek(seconds) {
    if (video?.sourceType === 'upload' && localVideoRef.current) {
      localVideoRef.current.currentTime = seconds;
      localVideoRef.current.play().catch(() => {});
      setCurrentTime(seconds);
      return;
    }
    setSeekRequest({ seconds, nonce: Date.now() });
  }

  function handleBookmark() {
    toggleBookmark(video.id);
    addToast({
      message: bookmarked ? 'Removed from My Library' : 'Saved to My Library',
      type: bookmarked ? 'info' : 'success',
    });
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      addToast({ message: 'Link copied to clipboard', type: 'success' });
    } catch {
      addToast({ message: 'Could not copy link', type: 'error' });
    }
  }

  function generateMarkdown() {
    const lines = [];
    lines.push(`# ${video.title}`);
    lines.push('');
    lines.push(`**Channel:** ${video.channel}`);
    lines.push(`**Source:** https://www.youtube.com/watch?v=${video.youtubeId}`);
    lines.push(`**Duration:** ${video.duration}`);
    lines.push('');
    lines.push(`## AI Video Summary`);
    lines.push('');
    lines.push(video.summary);
    lines.push('');

    if (Array.isArray(video.lessonSections) && video.lessonSections.length > 0) {
      lines.push(`## Full Lesson Breakdown`);
      lines.push('');
      video.lessonSections.forEach((sec) => {
        lines.push(`### ${formatTimestamp(sec.timestamp)} — ${sec.heading}`);
        lines.push(sec.explanation);
        (sec.keyPoints || []).forEach((kp) => lines.push(`- ${kp}`));
        if (sec.codeSnippet) {
          lines.push('```');
          lines.push(sec.codeSnippet);
          lines.push('```');
        }
        lines.push('');
      });
    }

    lines.push(`## Timestamped Notes`);
    lines.push('');

    const sorted = [...video.notes].sort((a, b) => a.timestamp - b.timestamp);
    sorted.forEach((note) => {
      const time = formatTimestamp(note.timestamp);
      const checked = note.reviewed ? '[x]' : '[ ]';
      lines.push(`- ${checked} ${time} — **${note.title}**`);
      lines.push(`  ${note.content}`);
      lines.push('');
    });

    return lines.join('\n');
  }

  async function handleCopyMarkdown() {
    const md = generateMarkdown();
    try {
      await navigator.clipboard.writeText(md);
      addToast({ message: 'Markdown copied to clipboard', type: 'success' });
    } catch {
      addToast({ message: 'Failed to copy markdown', type: 'error' });
    }
  }

  function handleDownloadMarkdown() {
    const md = generateMarkdown();
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${video.youtubeId || 'video'}-notes.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    addToast({ message: 'Notes downloaded as .md', type: 'success' });
  }

  function handleAddNote(e) {
    e.preventDefault();
    setFormError('');

    const parsedSeconds = parseTimestamp(newTimestamp);
    if (parsedSeconds === null) {
      setFormError('Timestamp must be mm:ss or hh:mm:ss (e.g. 03:45).');
      return;
    }
    if (!newTitle.trim() || !newContent.trim()) {
      setFormError('Please provide both a heading and note details.');
      return;
    }

    addNote(video.id, {
      timestamp: parsedSeconds,
      title: newTitle,
      content: newContent,
      author: user?.username || 'guest_learner',
    });

    addToast({ message: 'Note published', type: 'success' });

    setNewTitle('');
    setNewContent('');
    setShowAddForm(false);
  }

  function handleDeleteNote(note) {
    deleteNote(video.id, note.id);
    addToast({
      message: 'Note deleted',
      type: 'info',
      duration: 5000,
      action: {
        label: 'Undo',
        onClick: () => restoreNote(video.id, note),
      },
    });
  }

  function handleSaveFromLesson({ timestamp, title, content }) {
    addNote(video.id, {
      timestamp,
      title,
      content,
      author: user?.username || 'guest_learner',
    });
    addToast({ message: 'Saved to Community Notes', type: 'success' });
  }

  async function handleRegenerate() {
    if (!video || isRegenerating) return;
    setIsRegenerating(true);
    try {
      const res = await regenerateVideoLesson(video, user?.username || 'VidNotes AI');
      if (!res.ok) {
        addToast({ message: res.error || 'Could not refresh lesson', type: 'error' });
        return;
      }
      addToast({
        message:
          res.transcriptCount > 0
            ? `Extracted ${res.transcriptCount} transcript segments`
            : 'Lesson refreshed from video metadata',
        type: 'success',
      });
      if (res.video?.id && res.video.id !== video.id) {
        navigate(`/video/${res.video.id}`, { replace: true });
      }
    } finally {
      setIsRegenerating(false);
    }
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Top Action Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRegenerate}
            disabled={isRegenerating}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#16c47f]/40 bg-[#16c47f]/10 px-3 py-1.5 text-xs font-semibold text-[#18c783] transition hover:bg-[#16c47f]/20 disabled:opacity-60"
          >
            {isRegenerating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            {isRegenerating ? 'Extracting full lesson...' : 'Refresh Full Lesson'}
          </button>
          <button
            type="button"
            onClick={handleBookmark}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
              bookmarked
                ? 'border-[#16c47f]/50 bg-[#16c47f]/15 text-[#18c783]'
                : 'border-[#1f293d] bg-[#0b101b] text-slate-300 hover:border-[#2e3c59] hover:text-white'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
            {bookmarked ? 'Saved' : 'Save'}
          </button>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1f293d] bg-[#0b101b] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#2e3c59] hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#18c783]" />
                Copied link
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Share notes
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1f293d] bg-[#0b101b] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#2e3c59] hover:text-white"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy Markdown
          </button>

          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#1f293d] bg-[#0b101b] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#2e3c59] hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            Download .md
          </button>
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Sticky Video Player & AI Summary */}
        <div className="lg:col-span-5">
          <div className="space-y-4 lg:sticky lg:top-20">
            {video.sourceType === 'upload' ? (
              localVideoSrc ? (
                <div className="overflow-hidden rounded-2xl border border-[#1b2336] bg-black shadow-xl">
                  <video
                    ref={localVideoRef}
                    src={localVideoSrc}
                    controls
                    onTimeUpdate={(e) =>
                      setCurrentTime(Math.floor(e.currentTarget.currentTime))
                    }
                    className="aspect-video w-full"
                  />
                </div>
              ) : (
                <div className="flex aspect-video w-full flex-col items-center justify-center rounded-2xl border border-[#1b2336] bg-[#0b101b] p-6 text-center">
                  <FileVideo className="h-8 w-8 text-[#18c783]" />
                  <p className="mt-2 text-sm font-medium text-white">
                    Local video session ended
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    The extracted speech, lesson notes, and screen code remain saved here.
                  </p>
                </div>
              )
            ) : (
              <YouTubePlayer
                youtubeId={video.youtubeId}
                title={video.title}
                seekRequest={seekRequest}
                onTimeUpdate={setCurrentTime}
              />
            )}

            <div>
              <div className="flex flex-wrap items-center gap-1.5">
                {video.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[#16c47f]/10 px-2.5 py-0.5 text-xs font-medium text-[#18c783] ring-1 ring-[#16c47f]/20"
                  >
                    {tag}
                  </span>
                ))}
                {currentTime > 0 && (
                  <span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
                    <Clock className="h-3 w-3 text-[#18c783]" />
                    {formatTimestamp(currentTime)}
                  </span>
                )}
              </div>

              <h1 className="mt-2.5 text-xl font-bold text-white">
                {video.title}
              </h1>
              <p className="mt-1 text-sm text-slate-400">{video.channel}</p>
            </div>

            <div className="rounded-2xl border border-[#1b2336] bg-[#0b101b] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#18c783]">
                <Sparkles className="h-3.5 w-3.5" />
                AI Video Summary
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {video.summary}
              </p>
            </div>

            {video.pipelineInfo && (
              <div className="rounded-2xl border border-[#1b2336] bg-[#0b101b] p-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-md bg-[#101726] px-2 py-0.5 text-slate-300">
                    Speech: <strong className="text-[#18c783]">{video.pipelineInfo.speechSource || 'none'}</strong>
                  </span>
                  <span className="rounded-md bg-[#101726] px-2 py-0.5 text-slate-300">
                    Code OCR: <strong className="text-[#18c783]">{video.pipelineInfo.codeSource || 'none'}</strong>
                    {video.pipelineInfo.framesAnalyzed > 0
                      ? ` (${video.pipelineInfo.framesAnalyzed} frames)`
                      : ''}
                  </span>
                </div>

                {Array.isArray(video.pipelineInfo.warnings) &&
                  video.pipelineInfo.warnings.length > 0 && (
                    <div className="space-y-1 rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                      {video.pipelineInfo.warnings.map((w, idx) => (
                        <div key={idx} className="flex items-start gap-1.5">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-400" />
                          <span>{w}</span>
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            )}
          </div>
        </div>

        {/* Right: Timestamped Notes & Study Tools */}
        <div className="lg:col-span-7">
          {/* Top Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#192236] pb-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('lesson')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'lesson'
                    ? 'bg-[#16c47f] text-[#06140e]'
                    : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:text-white'
                }`}
              >
                What&apos;s Taught ({video.lessonSections?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('notes')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'notes'
                    ? 'bg-[#16c47f] text-[#06140e]'
                    : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:text-white'
                }`}
              >
                Community Notes ({video.notes.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('study')}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === 'study'
                    ? 'bg-[#16c47f] text-[#06140e]'
                    : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:text-white'
                }`}
              >
                Flashcards &amp; Quiz
              </button>
            </div>

            {activeTab === 'notes' && (
              <button
                type="button"
                onClick={() => {
                  if (!showAddForm && currentTime > 0) {
                    setNewTimestamp(formatTimestamp(currentTime));
                  }
                  setShowAddForm((prev) => !prev);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#16c47f] px-3.5 py-1.5 text-xs font-semibold text-[#06140e] transition hover:bg-[#1bd68c]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Note
              </button>
            )}
          </div>

          {/* Study Progress Tracker */}
          <div className="mt-4 rounded-xl border border-[#1b2336] bg-[#0b101b] p-4">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-300">
                Study Progress
              </span>
              <span className="text-xs font-semibold text-[#18c783]">
                {reviewedCount} of {totalNotes} sections reviewed
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#1f293d] bg-[#060913]">
              <div
                className="h-full rounded-full bg-[#16c47f] transition-all duration-500"
                style={{ width: `${progress}%` }}
                role="progressbar"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              />
            </div>
          </div>

          {activeTab === 'lesson' ? (
            <LessonGuidePanel
              sections={video.lessonSections || []}
              extractedCodeBlocks={video.extractedCodeBlocks || []}
              transcript={video.transcript || []}
              currentTime={currentTime}
              onSeek={handleSeek}
              onSaveAsNote={handleSaveFromLesson}
            />
          ) : activeTab === 'study' ? (
            <StudyToolsPanel
              notes={video.notes}
              onSeek={handleSeek}
              onToggleReviewed={(noteId) => toggleReviewed(video.id, noteId)}
            />
          ) : (
            <>
              {/* Search, Filter & Sort Controls */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[180px]">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={noteSearch}
                    onChange={(e) => setNoteSearch(e.target.value)}
                    placeholder="Search notes or timestamps..."
                    className="w-full rounded-xl border border-[#1f293d] bg-[#0b101b] py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-[#16c47f] focus:outline-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setUnreviewedOnly((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    unreviewedOnly
                      ? 'border-[#16c47f]/50 bg-[#16c47f]/15 text-[#18c783]'
                      : 'border-[#1f293d] bg-[#0b101b] text-slate-300 hover:text-white'
                  }`}
                >
                  <Filter className="h-3.5 w-3.5" />
                  Unreviewed
                </button>

                <select
                  value={noteSort}
                  onChange={(e) => setNoteSort(e.target.value)}
                  aria-label="Sort notes"
                  className="rounded-xl border border-[#1f293d] bg-[#0b101b] px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-[#16c47f] focus:outline-none"
                >
                  <option value="time">Chronological</option>
                  <option value="votes">Top Voted</option>
                </select>
              </div>

              {!user && (
                <div className="mt-4 rounded-xl border border-[#1b2336] bg-[#0b101b]/70 px-4 py-2.5 text-xs text-slate-400">
                  Previewing as <span className="font-medium text-slate-200">guest_learner</span>.{' '}
                  <Link to="/login" className="text-[#18c783] hover:underline">
                    Log in
                  </Link>{' '}
                  to attribute new notes to your username.
                </div>
              )}

              {showAddForm && (
                <form
                  onSubmit={handleAddNote}
                  className="mt-4 space-y-3 rounded-2xl border border-[#16c47f]/35 bg-[#0e1526] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">
                      Add a community timestamped note
                    </h3>
                    <div className="flex items-center gap-2">
                      <label className="text-xs text-slate-400">
                        Timestamp
                        <input
                          type="text"
                          value={newTimestamp}
                          onChange={(e) => setNewTimestamp(e.target.value)}
                          placeholder="01:30"
                          className="ml-2 w-20 rounded-lg border border-[#1f293d] bg-[#060913] px-2.5 py-1 font-mono text-xs text-white focus:border-[#16c47f] focus:outline-none"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setNewTimestamp(formatTimestamp(currentTime))}
                        className="rounded-lg border border-[#16c47f]/40 bg-[#16c47f]/10 px-2.5 py-1 text-[11px] font-medium text-[#18c783] transition hover:bg-[#16c47f]/20"
                      >
                        Use {formatTimestamp(currentTime)}
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Note heading (e.g. Key insight about indexing)"
                    className="w-full rounded-lg border border-[#1f293d] bg-[#060913] px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-[#16c47f] focus:outline-none"
                  />

                  <textarea
                    rows={3}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder="Write a clear, concise explanation..."
                    className="w-full rounded-lg border border-[#1f293d] bg-[#060913] px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:border-[#16c47f] focus:outline-none"
                  />

                  {formError && <p className="text-xs text-rose-400">{formError}</p>}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="rounded-lg border border-[#1f293d] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="rounded-lg bg-[#16c47f] px-3.5 py-1.5 text-xs font-semibold text-[#06140e] hover:bg-[#1bd68c]"
                    >
                      Publish Note
                    </button>
                  </div>
                </form>
              )}

              <div className="mt-5 space-y-3">
                {filteredNotes.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#1f293d] bg-[#0b101b]/50 p-8 text-center text-sm text-slate-400">
                    {video.notes.length === 0
                      ? 'No notes yet. Click Add Note to write the first one!'
                      : 'No notes match your current search or filter.'}
                  </div>
                ) : (
                  filteredNotes.map((note) => (
                    <NoteItem
                      key={note.id}
                      note={note}
                      isActive={note.id === activeNoteId}
                      onSeek={handleSeek}
                      onVote={(noteId, dir) => voteNote(video.id, noteId, dir)}
                      onUpdate={(noteId, payload) =>
                        updateNote(video.id, noteId, payload)
                      }
                      onDelete={handleDeleteNote}
                      onReviewed={(noteId) => toggleReviewed(video.id, noteId)}
                    />
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
