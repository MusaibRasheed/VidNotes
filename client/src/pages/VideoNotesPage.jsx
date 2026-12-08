import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Plus,
  Sparkles,
} from 'lucide-react';
import NoteItem from '../components/NoteItem.jsx';
import YouTubePlayer from '../components/YouTubePlayer.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useNotes } from '../context/NotesContext.jsx';
import { parseTimestamp } from '../data/mockVideos.js';

export default function VideoNotesPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const { getVideoById, addNote, updateNote, deleteNote, voteNote } = useNotes();

  const video = getVideoById(id);

  const [seekRequest, setSeekRequest] = useState(null);
  const [noteSort, setNoteSort] = useState('time');
  const [copied, setCopied] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newTimestamp, setNewTimestamp] = useState('01:00');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [formError, setFormError] = useState('');

  const sortedNotes = useMemo(() => {
    if (!video) return [];
    return [...video.notes].sort((a, b) => {
      if (noteSort === 'votes') {
        return b.votes - a.votes || a.timestamp - b.timestamp;
      }
      return a.timestamp - b.timestamp;
    });
  }, [video, noteSort]);

  if (!video) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <h1 className="text-2xl font-bold text-white">Video notes not found</h1>
        <p className="mt-2 text-sm text-slate-400">
          This note collection may have been removed or the link is invalid.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>
      </div>
    );
  }

  function handleSeek(seconds) {
    setSeekRequest({ seconds, nonce: Date.now() });
  }

  function handleCopyLink() {
    navigator.clipboard?.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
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

    setNewTitle('');
    setNewContent('');
    setShowAddForm(false);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              Copied link
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Share notes
            </>
          )}
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Sticky Video Player & AI Summary */}
        <div className="lg:col-span-5">
          <div className="space-y-4 lg:sticky lg:top-20">
            <YouTubePlayer
              youtubeId={video.youtubeId}
              title={video.title}
              seekRequest={seekRequest}
            />

            <div>
              <div className="flex flex-wrap gap-1.5">
                {video.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-300 ring-1 ring-indigo-500/20"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <h1 className="mt-2.5 text-xl font-bold text-white">
                {video.title}
              </h1>
              <p className="mt-1 text-sm text-slate-400">{video.channel}</p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                AI Video Summary
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {video.summary}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Timestamped Notes & Community Layer */}
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                Timestamped Notes ({video.notes.length})
              </h2>
              <p className="text-xs text-slate-400">
                Click any timestamp to jump the video, edit inline, or vote on helpful notes.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={noteSort}
                onChange={(e) => setNoteSort(e.target.value)}
                aria-label="Sort notes"
                className="rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 focus:border-indigo-500 focus:outline-none"
              >
                <option value="time">Chronological</option>
                <option value="votes">Top Voted</option>
              </select>

              <button
                type="button"
                onClick={() => setShowAddForm((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Note
              </button>
            </div>
          </div>

          {!user && (
            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-900/40 px-4 py-2.5 text-xs text-slate-400">
              Previewing as <span className="font-medium text-slate-200">guest_learner</span>.{' '}
              <Link to="/login" className="text-indigo-400 hover:underline">
                Log in
              </Link>{' '}
              to attribute new notes to your username.
            </div>
          )}

          {showAddForm && (
            <form
              onSubmit={handleAddNote}
              className="mt-4 space-y-3 rounded-2xl border border-indigo-500/30 bg-slate-900/90 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-white">
                  Add a community timestamped note
                </h3>
                <label className="text-xs text-slate-400">
                  Timestamp
                  <input
                    type="text"
                    value={newTimestamp}
                    onChange={(e) => setNewTimestamp(e.target.value)}
                    placeholder="01:30"
                    className="ml-2 w-24 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 font-mono text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </label>
              </div>

              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Note heading (e.g. Key insight about indexing)"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />

              <textarea
                rows={3}
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Write a clear, concise explanation..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />

              {formError && <p className="text-xs text-rose-400">{formError}</p>}

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Publish Note
                </button>
              </div>
            </form>
          )}

          <div className="mt-5 space-y-3">
            {sortedNotes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-400">
                No notes yet. Click <span className="text-white">Add Note</span> to write the first one!
              </div>
            ) : (
              sortedNotes.map((note) => (
                <NoteItem
                  key={note.id}
                  note={note}
                  onSeek={handleSeek}
                  onVote={(noteId, dir) => voteNote(video.id, noteId, dir)}
                  onUpdate={(noteId, payload) =>
                    updateNote(video.id, noteId, payload)
                  }
                  onDelete={(noteId) => deleteNote(video.id, noteId)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
