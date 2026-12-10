import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Pencil,
  Play,
  Trash2,
  Check,
  X,
  CheckCircle2,
} from 'lucide-react';
import { formatTimestamp, parseTimestamp } from '../data/mockVideos.js';

export default function NoteItem({
  note,
  isActive = false,
  onSeek,
  onVote,
  onUpdate,
  onDelete,
  onReviewed,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [timestampInput, setTimestampInput] = useState(formatTimestamp(note.timestamp));
  const [titleInput, setTitleInput] = useState(note.title);
  const [contentInput, setContentInput] = useState(note.content);
  const [error, setError] = useState('');

  function startEdit() {
    setTimestampInput(formatTimestamp(note.timestamp));
    setTitleInput(note.title);
    setContentInput(note.content);
    setError('');
    setIsEditing(true);
  }

  function handleSave(e) {
    e.preventDefault();
    const parsedSeconds = parseTimestamp(timestampInput);
    if (parsedSeconds === null) {
      setError('Use mm:ss or hh:mm:ss format (for example 02:15).');
      return;
    }
    if (!titleInput.trim() || !contentInput.trim()) {
      setError('Both title and note text are required.');
      return;
    }

    onUpdate(note.id, {
      timestamp: parsedSeconds,
      title: titleInput,
      content: contentInput,
    });
    setIsEditing(false);
    setError('');
  }

  return (
    <article
      className={`flex gap-3 rounded-2xl border p-4 transition ${
        isActive
          ? 'border-[#16c47f]/60 bg-[#0d1924] shadow-lg shadow-[#16c47f]/5'
          : 'border-[#1b2336] bg-[#0b101b] hover:border-[#2a3652]'
      }`}
    >
      {/* Voting column */}
      <div className="flex flex-col items-center justify-start gap-1 rounded-xl border border-[#192236] bg-[#060913]/80 px-2 py-2">
        <button
          type="button"
          onClick={() => onVote(note.id, 1)}
          aria-label="Upvote note"
          className={`rounded-md p-1 transition ${
            note.userVote === 1
              ? 'bg-[#16c47f]/20 text-[#18c783]'
              : 'text-slate-400 hover:bg-slate-800 hover:text-[#18c783]'
          }`}
        >
          <ChevronUp className="h-5 w-5" />
        </button>
        <span
          className={`text-sm font-semibold tabular-nums ${
            note.votes > 0
              ? 'text-[#18c783]'
              : note.votes < 0
                ? 'text-rose-400'
                : 'text-slate-300'
          }`}
        >
          {note.votes}
        </span>
        <button
          type="button"
          onClick={() => onVote(note.id, -1)}
          aria-label="Downvote note"
          className={`rounded-md p-1 transition ${
            note.userVote === -1
              ? 'bg-rose-500/20 text-rose-400'
              : 'text-slate-400 hover:bg-slate-800 hover:text-rose-300'
          }`}
        >
          <ChevronDown className="h-5 w-5" />
        </button>
      </div>

      {/* Note body */}
      <div className="min-w-0 flex-1">
        {isEditing ? (
          <form onSubmit={handleSave} className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs font-medium text-slate-400">
                Timestamp
                <input
                  type="text"
                  value={timestampInput}
                  onChange={(e) => setTimestampInput(e.target.value)}
                  placeholder="02:15"
                  className="ml-2 w-24 rounded-lg border border-[#1f293d] bg-[#060913] px-2.5 py-1 text-sm text-white focus:border-[#16c47f] focus:outline-none"
                />
              </label>
            </div>

            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              placeholder="Note heading"
              className="w-full rounded-lg border border-[#1f293d] bg-[#060913] px-3 py-1.5 text-sm font-medium text-white focus:border-[#16c47f] focus:outline-none"
            />

            <textarea
              rows={3}
              value={contentInput}
              onChange={(e) => setContentInput(e.target.value)}
              placeholder="Write your note..."
              className="w-full rounded-lg border border-[#1f293d] bg-[#060913] px-3 py-2 text-sm text-slate-200 focus:border-[#16c47f] focus:outline-none"
            />

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#16c47f] px-3 py-1.5 text-xs font-semibold text-[#06140e] transition hover:bg-[#1bd68c]"
              >
                <Check className="h-3.5 w-3.5" />
                Save
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#1f293d] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800"
              >
                <X className="h-3.5 w-3.5" />
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSeek(note.timestamp)}
                  title="Jump video to this timestamp"
                  className="inline-flex items-center gap-1 rounded-lg bg-[#16c47f]/15 px-2.5 py-1 font-mono text-xs font-semibold text-[#18c783] ring-1 ring-[#16c47f]/30 transition hover:bg-[#16c47f]/25 hover:text-white"
                >
                  <Play className="h-3 w-3 fill-current" />
                  {formatTimestamp(note.timestamp)}
                </button>
                <h3 className="text-sm font-semibold text-white sm:text-base">
                  {note.title}
                </h3>
                {isActive && (
                  <span className="rounded-full bg-[#16c47f]/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#18c783]">
                    Playing
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onReviewed?.(note.id)}
                  title={note.reviewed ? 'Mark as not reviewed' : 'Mark as reviewed'}
                  className={`rounded-lg p-1.5 transition ${
                    note.reviewed
                      ? 'bg-[#16c47f]/20 text-[#18c783] border border-[#16c47f]/30'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={startEdit}
                  title="Edit note"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(note)}
                  title="Delete note"
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-300">
              {note.content}
            </p>

            <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
              <span>by {note.author}</span>
              {note.edited && <span>· edited</span>}
            </div>
          </>
        )}
      </div>
    </article>
  );
}
