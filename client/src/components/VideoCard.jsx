import { Link } from 'react-router-dom';
import {
  ArrowBigUp,
  Bookmark,
  CheckCircle2,
  FileVideo,
  MessageSquareText,
  PlayCircle,
  Trash2,
} from 'lucide-react';
import { useNotes } from '../context/NotesContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export default function VideoCard({ video }) {
  const { isBookmarked, toggleBookmark, deleteVideo } = useNotes();
  const { addToast } = useToast();

  const bookmarked = isBookmarked(video.id);
  const totalScore = video.notes.reduce((sum, note) => sum + note.votes, 0);
  const reviewedCount = video.notes.filter((note) => note.reviewed).length;
  const thumbnailUrl =
    video.sourceType === 'upload'
      ? null
      : `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`;

  function handleToggleBookmark(e) {
    e.preventDefault();
    e.stopPropagation();
    toggleBookmark(video.id);
    addToast({
      message: bookmarked ? 'Removed from My Library' : 'Saved to My Library',
      type: bookmarked ? 'info' : 'success',
    });
  }

  function handleDeleteVideo(e) {
    e.preventDefault();
    e.stopPropagation();
    deleteVideo(video.id);
    addToast({ message: 'Generated video notes removed', type: 'info' });
  }

  return (
    <Link
      to={`/video/${video.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#1b2336] bg-[#0b101b] transition hover:-translate-y-0.5 hover:border-[#16c47f]/50 hover:bg-[#0e1526]"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={video.title}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-[#090e1a] text-slate-400">
            <FileVideo className="h-8 w-8 text-[#18c783]" />
            <span className="mt-1.5 text-[11px] font-medium text-slate-300">
              Uploaded Video
            </span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#060913]/90 via-transparent to-transparent" />

        <div className="absolute right-2.5 top-2.5 flex items-center gap-1.5">
          {video.isGenerated && (
            <button
              type="button"
              onClick={handleDeleteVideo}
              title="Remove generated video"
              aria-label="Remove generated video"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700/70 bg-slate-950/85 text-slate-300 backdrop-blur transition hover:border-rose-500/60 hover:text-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleBookmark}
            title={bookmarked ? 'Remove from My Library' : 'Save to My Library'}
            aria-label={bookmarked ? 'Remove bookmark' : 'Bookmark video'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur transition ${
              bookmarked
                ? 'border-[#16c47f]/60 bg-[#16c47f]/20 text-[#18c783]'
                : 'border-slate-700/70 bg-slate-950/85 text-slate-300 hover:border-[#16c47f]/50 hover:text-[#18c783]'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${bookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        <span className="absolute bottom-2.5 right-2.5 rounded-md bg-slate-950/90 px-2 py-0.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700/70">
          {video.duration}
        </span>

        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-950/85 px-2.5 py-1 text-xs font-medium text-[#18c783] opacity-0 ring-1 ring-[#16c47f]/40 transition group-hover:opacity-100">
          <PlayCircle className="h-3.5 w-3.5" />
          Open notes
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {video.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[#16c47f]/10 px-2.5 py-0.5 text-xs font-medium text-[#18c783] ring-1 ring-[#16c47f]/20"
            >
              {tag}
            </span>
          ))}
          {reviewedCount > 0 && (
            <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium text-slate-300">
              <CheckCircle2 className="h-3 w-3 text-[#18c783]" />
              {reviewedCount}/{video.notes.length}
            </span>
          )}
        </div>

        <h3 className="mt-2.5 line-clamp-2 text-base font-semibold text-white transition group-hover:text-[#18c783]">
          {video.title}
        </h3>
        <p className="mt-1 text-xs text-slate-400">{video.channel}</p>

        <p className="mt-2.5 line-clamp-2 flex-1 text-sm text-slate-300/90">
          {video.summary}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-[#192236] pt-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <MessageSquareText className="h-3.5 w-3.5 text-slate-400" />
            {video.notes.length} {video.notes.length === 1 ? 'note' : 'notes'}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-[#18c783]">
            <ArrowBigUp className="h-4 w-4" />
            {totalScore} votes
          </span>
        </div>
      </div>
    </Link>
  );
}
