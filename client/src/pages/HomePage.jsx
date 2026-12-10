import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bookmark,
  CheckCircle2,
  Cpu,
  FileVideo,
  Loader2,
  Search,
  Sparkles,
  Upload,
  XCircle,
  Youtube,
} from 'lucide-react';
import VideoCard from '../components/VideoCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotes } from '../context/NotesContext.jsx';

const SAMPLE_VIDEOS = [
  { label: 'React in 100s', url: 'https://www.youtube.com/watch?v=Tn6-PIqc4UM' },
  { label: 'System Design', url: 'https://www.youtube.com/watch?v=i53Gi_K3o7I' },
  { label: 'TypeScript Basics', url: 'https://www.youtube.com/watch?v=BCg4U1FzODs' },
];

const GENERATION_STEPS = [
  'Fetching video stream & metadata...',
  'Extracting audio (FFmpeg) & speech (Whisper)...',
  'Extracting screen code (Gemini Vision OCR)...',
];

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    videos,
    bookmarkedIds,
    pipelineCapabilities,
    generateNotesFromUrl,
    uploadLocalVideo,
  } = useNotes();

  const [inputMode, setInputMode] = useState('youtube');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [localTitle, setLocalTitle] = useState('');
  const [urlError, setUrlError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [savedOnly, setSavedOnly] = useState(false);
  const [sortBy, setSortBy] = useState('votes');

  const allTags = useMemo(() => {
    const tagSet = new Set(['All']);
    videos.forEach((v) => v.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet);
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = videos.filter((video) => {
      if (savedOnly && !bookmarkedIds.includes(video.id)) return false;
      const matchesTag = selectedTag === 'All' || video.tags.includes(selectedTag);
      if (!matchesTag) return false;
      if (!q) return true;

      return (
        video.title.toLowerCase().includes(q) ||
        video.channel.toLowerCase().includes(q) ||
        video.summary.toLowerCase().includes(q) ||
        video.tags.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'notes') {
        return b.notes.length - a.notes.length;
      }
      if (sortBy === 'recent') {
        return new Date(b.createdAt) - new Date(a.createdAt);
      }
      const scoreA = a.notes.reduce((sum, n) => sum + n.votes, 0);
      const scoreB = b.notes.reduce((sum, n) => sum + n.votes, 0);
      return scoreB - scoreA;
    });
  }, [videos, bookmarkedIds, savedOnly, searchQuery, selectedTag, sortBy]);

  async function handleGenerate(e) {
    e.preventDefault();
    setUrlError('');

    if (inputMode === 'youtube' && !youtubeUrl.trim()) {
      setUrlError('Paste a YouTube link to generate notes.');
      return;
    }
    if (inputMode === 'upload' && !selectedFile) {
      setUrlError('Choose a local video file (.mp4, .webm, .mkv) first.');
      return;
    }

    setIsGenerating(true);
    setGenerationStep(0);

    const step1 = setTimeout(() => setGenerationStep(1), 1200);
    const step2 = setTimeout(() => setGenerationStep(2), 3000);

    try {
      const result =
        inputMode === 'youtube'
          ? await generateNotesFromUrl(youtubeUrl, user?.username || 'VidNotes AI')
          : await uploadLocalVideo(
              selectedFile,
              localTitle,
              user?.username || 'VidNotes AI'
            );

      if (!result.ok) {
        setUrlError(result.error);
        return;
      }

      setYoutubeUrl('');
      setSelectedFile(null);
      setLocalTitle('');
      navigate(`/video/${result.video.id}`);
    } finally {
      clearTimeout(step1);
      clearTimeout(step2);
      setIsGenerating(false);
    }
  }

  const capabilityList = [
    { key: 'ffmpeg', label: 'FFmpeg', ready: pipelineCapabilities.ffmpeg },
    { key: 'ytDlp', label: 'yt-dlp', ready: pipelineCapabilities.ytDlp },
    { key: 'whisper', label: 'OpenAI Whisper', ready: pipelineCapabilities.whisper },
    { key: 'geminiVision', label: 'Gemini Vision OCR', ready: pipelineCapabilities.geminiVision },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Hero & URL / Upload Generator */}
      <section className="relative overflow-hidden rounded-3xl border border-[#1b2336] bg-[#0b101b] p-6 shadow-2xl sm:p-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,rgba(37,99,235,0.12),transparent_50%),radial-gradient(circle_at_20%_85%,rgba(22,196,127,0.08),transparent_55%)]" />

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16c47f]/30 bg-[#16c47f]/10 px-3 py-1 text-xs font-medium text-[#18c783]">
            <Sparkles className="h-3.5 w-3.5" />
            FFmpeg + OpenAI Whisper + Gemini Vision Code OCR
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Learn faster from any{' '}
            <span className="text-[#18c783]">coding video</span>
          </h1>
          <p className="mt-3 text-sm text-slate-300 sm:text-base">
            Extract full spoken explanations with OpenAI Whisper and verbatim code shown on screen with FFmpeg + Gemini Vision—all synced beside your video.
          </p>

          {/* Source Mode Switch */}
          <div className="mt-6 inline-flex rounded-xl border border-[#1f293d] bg-[#060913] p-1">
            <button
              type="button"
              onClick={() => {
                setInputMode('youtube');
                setUrlError('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                inputMode === 'youtube'
                  ? 'bg-[#16c47f] text-[#06140e]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Youtube className="h-3.5 w-3.5" />
              YouTube URL
            </button>
            <button
              type="button"
              onClick={() => {
                setInputMode('upload');
                setUrlError('');
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                inputMode === 'upload'
                  ? 'bg-[#16c47f] text-[#06140e]'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Video File
            </button>
          </div>

          <form onSubmit={handleGenerate} className="mt-4">
            {inputMode === 'youtube' ? (
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Youtube className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={youtubeUrl}
                    onChange={(e) => setYoutubeUrl(e.target.value)}
                    placeholder="Paste a YouTube URL (e.g. https://www.youtube.com/watch?v=...)"
                    className="w-full rounded-xl border border-[#1f293d] bg-[#060913]/90 py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 focus:border-[#16c47f] focus:outline-none transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isGenerating}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16c47f] px-5 py-3 text-sm font-semibold text-[#06140e] shadow-lg shadow-[#16c47f]/15 transition hover:bg-[#1bd68c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{GENERATION_STEPS[generationStep]}</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4" />
                      <span>Extract Lesson &amp; Code</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  type="text"
                  value={localTitle}
                  onChange={(e) => setLocalTitle(e.target.value)}
                  placeholder="Lesson title (optional)"
                  className="rounded-xl border border-[#1f293d] bg-[#060913]/90 px-3.5 py-3 text-sm text-white placeholder-slate-500 focus:border-[#16c47f] focus:outline-none sm:w-52"
                />
                <label className="flex flex-1 cursor-pointer items-center gap-2.5 rounded-xl border border-dashed border-[#2b3854] bg-[#060913]/90 px-4 py-3 text-left text-sm text-slate-300 hover:border-[#16c47f]/60 transition">
                  <FileVideo className="h-4 w-4 shrink-0 text-[#18c783]" />
                  <span className="truncate">
                    {selectedFile ? selectedFile.name : 'Choose .mp4, .webm, or .mkv (max 200MB)'}
                  </span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/x-matroska,video/*"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  disabled={isGenerating}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#16c47f] px-5 py-3 text-sm font-semibold text-[#06140e] shadow-lg shadow-[#16c47f]/15 transition hover:bg-[#1bd68c] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>{GENERATION_STEPS[generationStep]}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4" />
                      <span>Process Video</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {urlError && (
              <p className="mt-2.5 text-left text-xs text-rose-400">{urlError}</p>
            )}

            {inputMode === 'youtube' && (
              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
                <span>Try a sample video:</span>
                {SAMPLE_VIDEOS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setYoutubeUrl(sample.url);
                      setUrlError('');
                    }}
                    className="rounded-full border border-[#1f293d] bg-[#101726] px-2.5 py-1 text-[11px] font-medium text-[#18c783] transition hover:border-[#16c47f]/50 hover:bg-[#131e33]"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Live Pipeline Capabilities Status */}
          {!pipelineCapabilities.loading && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 border-t border-[#192236] pt-4 text-[11px]">
              <span className="inline-flex items-center gap-1 text-slate-400 mr-1">
                <Cpu className="h-3.5 w-3.5 text-[#18c783]" />
                Pipeline status:
              </span>
              {capabilityList.map((item) => (
                <span
                  key={item.key}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-medium ${
                    item.ready
                      ? 'border-[#16c47f]/35 bg-[#16c47f]/10 text-[#18c783]'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  {item.ready ? (
                    <CheckCircle2 className="h-3 w-3" />
                  ) : (
                    <XCircle className="h-3 w-3" />
                  )}
                  {item.label}
                </span>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Explore Community Notes */}
      <section className="mt-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              Explore Community Notes
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Click any video to jump to timestamps, edit notes, and vote.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search videos or topics..."
                className="w-full rounded-xl border border-[#1f293d] bg-[#0b101b] py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-[#16c47f] focus:outline-none sm:w-64"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort videos"
              className="rounded-xl border border-[#1f293d] bg-[#0b101b] px-3 py-2 text-sm text-slate-200 focus:border-[#16c47f] focus:outline-none"
            >
              <option value="votes">Top Voted</option>
              <option value="recent">Most Recent</option>
              <option value="notes">Most Notes</option>
            </select>
          </div>
        </div>

        {/* Tag Pills & Saved Filter */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                selectedTag === tag
                  ? 'bg-[#16c47f] text-[#06140e] font-semibold'
                  : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:border-[#2e3c59] hover:text-white'
              }`}
            >
              {tag}
            </button>
          ))}

          <button
            type="button"
            onClick={() => setSavedOnly((prev) => !prev)}
            className={`ml-auto inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium transition ${
              savedOnly
                ? 'border border-[#16c47f]/60 bg-[#16c47f]/15 text-[#18c783]'
                : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:border-[#2e3c59] hover:text-white'
            }`}
          >
            <Bookmark className={`h-3 w-3 ${savedOnly ? 'fill-current' : ''}`} />
            Saved ({bookmarkedIds.length})
          </button>
        </div>

        {/* Video Grid */}
        {filteredVideos.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#1f293d] bg-[#0b101b]/50 p-10 text-center">
            <p className="text-sm text-slate-400">
              No videos match your current filter. Try clearing your search or paste a YouTube URL above.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredVideos.map((video) => (
              <VideoCard key={video.id} video={video} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
