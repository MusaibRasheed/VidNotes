import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Search, Sparkles, Youtube } from 'lucide-react';
import VideoCard from '../components/VideoCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotes } from '../context/NotesContext.jsx';

export default function HomePage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { videos, generateNotesFromUrl } = useNotes();

  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [urlError, setUrlError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [sortBy, setSortBy] = useState('votes');

  const allTags = useMemo(() => {
    const tagSet = new Set(['All']);
    videos.forEach((v) => v.tags.forEach((t) => tagSet.add(t)));
    return Array.from(tagSet);
  }, [videos]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const list = videos.filter((video) => {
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
  }, [videos, searchQuery, selectedTag, sortBy]);

  function handleGenerate(e) {
    e.preventDefault();
    setUrlError('');

    if (!youtubeUrl.trim()) {
      setUrlError('Paste a YouTube link to generate notes.');
      return;
    }

    setIsGenerating(true);
    setTimeout(() => {
      const result = generateNotesFromUrl(
        youtubeUrl,
        user?.username || 'VidNotes AI'
      );
      setIsGenerating(false);

      if (!result.ok) {
        setUrlError(result.error);
        return;
      }

      setYoutubeUrl('');
      navigate(`/video/${result.video.id}`);
    }, 400);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Hero & URL Generator */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900/90 to-indigo-950/40 p-6 shadow-2xl sm:p-10">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            AI + Community Timestamped Study Notes
          </span>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-5xl">
            Learn faster from any YouTube video
          </h1>
          <p className="mt-3 text-sm text-slate-300 sm:text-base">
            Turn long lectures and tutorials into structured, clickable timestamped notes—then refine and upvote the best explanations together.
          </p>

          <form onSubmit={handleGenerate} className="mt-7">
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Youtube className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  placeholder="Paste a YouTube URL (e.g. https://www.youtube.com/watch?v=...)"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 py-3 pl-11 pr-4 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Generate Notes
                  </>
                )}
              </button>
            </div>

            {urlError && (
              <p className="mt-2.5 text-left text-xs text-rose-400">{urlError}</p>
            )}

            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-400">
              <span>Want to test right away?</span>
              <button
                type="button"
                onClick={() =>
                  setYoutubeUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
                }
                className="font-medium text-indigo-400 underline-offset-2 hover:text-indigo-300 hover:underline"
              >
                Fill sample URL
              </button>
            </div>
          </form>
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
                className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none sm:w-64"
              />
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort videos"
              className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:border-indigo-500 focus:outline-none"
            >
              <option value="votes">Top Voted</option>
              <option value="recent">Most Recent</option>
              <option value="notes">Most Notes</option>
            </select>
          </div>
        </div>

        {/* Tag Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setSelectedTag(tag)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition ${
                selectedTag === tag
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:text-white'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {/* Video Grid */}
        {filteredVideos.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-10 text-center">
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
