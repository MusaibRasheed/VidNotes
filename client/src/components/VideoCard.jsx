import { Link } from 'react-router-dom';
import { ArrowBigUp, MessageSquareText, PlayCircle } from 'lucide-react';

export default function VideoCard({ video }) {
  const totalScore = video.notes.reduce((sum, note) => sum + note.votes, 0);
  const thumbnailUrl = `https://img.youtube.com/vi/${video.youtubeId}/hqdefault.jpg`;

  return (
    <Link
      to={`/video/${video.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60 transition hover:-translate-y-0.5 hover:border-indigo-500/50 hover:bg-slate-900"
    >
      <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
        <img
          src={thumbnailUrl}
          alt={video.title}
          loading="lazy"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
        <span className="absolute bottom-2.5 right-2.5 rounded-md bg-slate-950/90 px-2 py-0.5 text-xs font-medium text-slate-200 ring-1 ring-slate-700/70">
          {video.duration}
        </span>
        <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-950/85 px-2.5 py-1 text-xs font-medium text-indigo-300 opacity-0 ring-1 ring-indigo-500/40 transition group-hover:opacity-100">
          <PlayCircle className="h-3.5 w-3.5" />
          Open notes
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4">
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

        <h3 className="mt-2.5 line-clamp-2 text-base font-semibold text-white transition group-hover:text-indigo-300">
          {video.title}
        </h3>
        <p className="mt-1 text-xs text-slate-400">{video.channel}</p>

        <p className="mt-2.5 line-clamp-2 flex-1 text-sm text-slate-300/90">
          {video.summary}
        </p>

        <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <MessageSquareText className="h-3.5 w-3.5 text-slate-400" />
            {video.notes.length} {video.notes.length === 1 ? 'note' : 'notes'}
          </span>
          <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
            <ArrowBigUp className="h-4 w-4" />
            {totalScore} votes
          </span>
        </div>
      </div>
    </Link>
  );
}
