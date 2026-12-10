import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, CheckCircle2, Compass, Layers, Sparkles } from 'lucide-react';
import VideoCard from '../components/VideoCard.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotes } from '../context/NotesContext.jsx';

export default function LibraryPage() {
  const { user } = useAuth();
  const { videos, bookmarkedIds } = useNotes();
  const [activeTab, setActiveTab] = useState('saved');

  const savedVideos = useMemo(
    () => videos.filter((v) => bookmarkedIds.includes(v.id)),
    [videos, bookmarkedIds]
  );

  const inProgressVideos = useMemo(
    () => videos.filter((v) => v.notes.some((n) => n.reviewed)),
    [videos]
  );

  const contributedVideos = useMemo(() => {
    const username = user?.username;
    return videos.filter(
      (v) =>
        v.isGenerated ||
        (username && v.notes.some((n) => n.author === username))
    );
  }, [videos, user]);

  const totalNotesCount = useMemo(
    () => videos.reduce((sum, v) => sum + v.notes.length, 0),
    [videos]
  );

  const reviewedNotesCount = useMemo(
    () =>
      videos.reduce(
        (sum, v) => sum + v.notes.filter((n) => n.reviewed).length,
        0
      ),
    [videos]
  );

  const displayedVideos =
    activeTab === 'saved'
      ? savedVideos
      : activeTab === 'progress'
        ? inProgressVideos
        : contributedVideos;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#16c47f]/30 bg-[#16c47f]/10 px-3 py-1 text-xs font-medium text-[#18c783]">
            <Layers className="h-3.5 w-3.5" />
            Personal Study Workspace
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
            My Library
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Revisit your bookmarked videos, track reviewed sections, and manage generated notes.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-[#16c47f] px-4 py-2 text-xs font-semibold text-[#06140e] transition hover:bg-[#1bd68c] self-start sm:self-auto"
        >
          <Compass className="h-4 w-4" />
          Explore Videos
        </Link>
      </div>

      {/* Overview Stats */}
      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-[#1b2336] bg-[#0b101b] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Bookmarked Videos</span>
            <Bookmark className="h-4 w-4 text-[#18c783]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">{savedVideos.length}</p>
        </div>

        <div className="rounded-2xl border border-[#1b2336] bg-[#0b101b] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Sections Reviewed</span>
            <CheckCircle2 className="h-4 w-4 text-[#18c783]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {reviewedNotesCount}{' '}
            <span className="text-sm font-normal text-slate-400">
              / {totalNotesCount}
            </span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#1b2336] bg-[#0b101b] p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Generated &amp; Contributed</span>
            <Sparkles className="h-4 w-4 text-[#18c783]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-white">
            {contributedVideos.length}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#192236] pb-3">
        {[
          { id: 'saved', label: `Saved (${savedVideos.length})` },
          { id: 'progress', label: `In Progress (${inProgressVideos.length})` },
          { id: 'contributed', label: `Created / Contributed (${contributedVideos.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              activeTab === tab.id
                ? 'bg-[#16c47f] text-[#06140e]'
                : 'border border-[#1f293d] bg-[#0d1424] text-slate-300 hover:border-[#2e3c59] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Grid */}
      {displayedVideos.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-[#1f293d] bg-[#0b101b]/70 p-10 text-center">
          <p className="text-sm text-slate-400">
            {activeTab === 'saved'
              ? 'No bookmarked videos yet. Click the bookmark icon on any video card to save it here.'
              : activeTab === 'progress'
                ? 'No reviewed sections yet. Open a video and check off notes as you study.'
                : 'No generated or contributed videos yet. Paste a YouTube URL on Explore to start.'}
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[#1f293d] bg-[#101726] px-4 py-2 text-xs font-medium text-[#18c783] transition hover:border-[#16c47f]/50"
          >
            Browse Explore
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayedVideos.map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  );
}
