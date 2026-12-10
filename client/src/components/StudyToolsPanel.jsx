import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Layers,
  Play,
  RotateCcw,
} from 'lucide-react';
import { formatTimestamp } from '../data/mockVideos.js';

export default function StudyToolsPanel({ notes, onSeek, onToggleReviewed }) {
  const [mode, setMode] = useState('flashcards');
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const [answers, setAnswers] = useState({});

  const sortedNotes = useMemo(
    () => [...notes].sort((a, b) => a.timestamp - b.timestamp),
    [notes]
  );

  const quizQuestions = useMemo(() => {
    if (sortedNotes.length < 2) return [];
    return sortedNotes.map((target, idx) => {
      const distractors = sortedNotes
        .filter((n) => n.id !== target.id)
        .slice(0, 3);
      const options = [target, ...distractors].sort((a, b) =>
        a.title.localeCompare(b.title)
      );

      return {
        id: target.id,
        questionNumber: idx + 1,
        prompt: `Which timestamped section explains: "${target.content}"`,
        correctId: target.id,
        timestamp: target.timestamp,
        options: options.map((opt) => ({
          id: opt.id,
          label: `${formatTimestamp(opt.timestamp)} — ${opt.title}`,
        })),
      };
    });
  }, [sortedNotes]);

  if (sortedNotes.length === 0) {
    return (
      <div className="mt-5 rounded-2xl border border-dashed border-[#1f293d] bg-[#0b101b] p-8 text-center text-sm text-slate-400">
        Add at least 1 note to unlock flashcards, or 2+ notes to generate a study quiz.
      </div>
    );
  }

  const safeIndex = Math.min(cardIndex, sortedNotes.length - 1);
  const currentCard = sortedNotes[safeIndex];

  const answeredCount = Object.keys(answers).length;
  const correctCount = quizQuestions.filter(
    (q) => answers[q.id] === q.correctId
  ).length;

  function goToCard(nextIdx) {
    setCardIndex(nextIdx);
    setIsFlipped(false);
  }

  return (
    <div className="mt-5 space-y-4">
      {/* Sub-mode switcher */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMode('flashcards')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            mode === 'flashcards'
              ? 'bg-[#16c47f] text-[#06140e]'
              : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:border-[#2e3c59] hover:text-white'
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          Flashcards ({sortedNotes.length})
        </button>

        <button
          type="button"
          onClick={() => setMode('quiz')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
            mode === 'quiz'
              ? 'bg-[#16c47f] text-[#06140e]'
              : 'border border-[#1f293d] bg-[#0b101b] text-slate-300 hover:border-[#2e3c59] hover:text-white'
          }`}
        >
          <HelpCircle className="h-3.5 w-3.5" />
          Quick Quiz ({quizQuestions.length})
        </button>
      </div>

      {mode === 'flashcards' ? (
        <div className="rounded-2xl border border-[#1b2336] bg-[#0b101b] p-5">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <span>
              Card {safeIndex + 1} of {sortedNotes.length}
            </span>
            <button
              type="button"
              onClick={() => onSeek(currentCard.timestamp)}
              className="inline-flex items-center gap-1 font-mono text-[#18c783] hover:underline"
            >
              <Play className="h-3 w-3 fill-current" />
              Jump to {formatTimestamp(currentCard.timestamp)}
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsFlipped((prev) => !prev)}
            className="w-full min-h-[190px] rounded-xl border border-[#22304d] bg-[#0e1526] p-6 text-left transition hover:border-[#16c47f]/50 flex flex-col justify-between"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#18c783]">
                {isFlipped ? 'Explanation' : 'Concept Prompt'}
              </span>
              <span className="text-[11px] text-slate-500">
                Click card to flip
              </span>
            </div>

            <div className="my-4">
              {isFlipped ? (
                <p className="text-sm leading-relaxed text-slate-200">
                  {currentCard.content}
                </p>
              ) : (
                <h3 className="text-lg font-bold text-white">
                  {currentCard.title}
                </h3>
              )}
            </div>

            <div className="text-xs text-slate-400">
              {isFlipped ? `Section: ${currentCard.title}` : 'Reveal explanation →'}
            </div>
          </button>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => goToCard(safeIndex - 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#1f293d] bg-[#0f1624] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#2e3c59] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={safeIndex === sortedNotes.length - 1}
                onClick={() => goToCard(safeIndex + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-[#1f293d] bg-[#0f1624] px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-[#2e3c59] disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => onToggleReviewed(currentCard.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                currentCard.reviewed
                  ? 'border border-[#16c47f]/40 bg-[#16c47f]/15 text-[#18c783]'
                  : 'border border-[#1f293d] bg-[#0f1624] text-slate-300 hover:text-white'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {currentCard.reviewed ? 'Reviewed' : 'Mark Reviewed'}
            </button>
          </div>
        </div>
      ) : quizQuestions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1f293d] bg-[#0b101b] p-8 text-center text-sm text-slate-400">
          Add at least 2 notes on this video to generate a multiple-choice quiz.
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-xl border border-[#1b2336] bg-[#0b101b] px-4 py-3 text-xs">
            <span className="text-slate-300">
              Score:{' '}
              <strong className="text-[#18c783]">
                {correctCount} / {quizQuestions.length}
              </strong>{' '}
              ({answeredCount} answered)
            </span>
            {answeredCount > 0 && (
              <button
                type="button"
                onClick={() => setAnswers({})}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          {quizQuestions.map((q) => {
            const selected = answers[q.id];
            const isAnswered = Boolean(selected);

            return (
              <div
                key={q.id}
                className="rounded-2xl border border-[#1b2336] bg-[#0b101b] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium text-white leading-relaxed">
                    <span className="text-[#18c783] font-semibold mr-1.5">
                      Q{q.questionNumber}.
                    </span>
                    {q.prompt}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSeek(q.timestamp)}
                    className="shrink-0 font-mono text-[11px] text-[#18c783] hover:underline"
                  >
                    {formatTimestamp(q.timestamp)}
                  </button>
                </div>

                <div className="grid gap-2">
                  {q.options.map((opt) => {
                    const isSelected = selected === opt.id;
                    const isCorrect = opt.id === q.correctId;

                    let style =
                      'border-[#1f293d] bg-[#0f1624] text-slate-300 hover:border-[#2e3c59]';
                    if (isAnswered) {
                      if (isCorrect) {
                        style =
                          'border-[#16c47f]/60 bg-[#16c47f]/15 text-[#18c783] font-medium';
                      } else if (isSelected) {
                        style =
                          'border-rose-500/60 bg-rose-500/15 text-rose-300';
                      } else {
                        style = 'border-[#192236] bg-[#0b101b] text-slate-500';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))
                        }
                        className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition ${style}`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
