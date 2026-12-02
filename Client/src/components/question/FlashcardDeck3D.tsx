import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  RotateCw,
  ArrowLeft,
  ArrowRight,
  Shuffle,
  Bookmark,
  BookmarkCheck,
  CheckCircle,
  Circle,
  Building2,
  Layers,
} from 'lucide-react';
import type { BankQuestionItem } from '@/lib/questions';
import { cn } from '@/lib/utils';
import { applyTilt3D, resetTilt3D } from '@/lib/tilt3d';
import { DifficultyBadge, Badge } from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';

interface FlashcardDeck3DProps {
  questions: BankQuestionItem[];
  onToggleBookmark: (id: string, e?: React.MouseEvent) => void;
  onToggleComplete: (id: string, e?: React.MouseEvent) => void;
  getBadgeCls: (category: string) => string;
  getAnswerBorder: (category: string) => string;
}

export const FlashcardDeck3D: React.FC<FlashcardDeck3DProps> = ({
  questions,
  onToggleBookmark,
  onToggleComplete,
  getBadgeCls,
  getAnswerBorder,
}) => {
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);

  const orderedQuestions = useMemo(() => {
    if (!shuffledOrder) return questions;
    const map = new Map(questions.map((q) => [q._id, q]));
    const mapped = shuffledOrder.map((id) => map.get(id)).filter(Boolean) as BankQuestionItem[];
    return mapped.length === questions.length ? mapped : questions;
  }, [questions, shuffledOrder]);

  useEffect(() => {
    setIndex(0);
    setIsFlipped(false);
  }, [questions.length, shuffledOrder]);

  const safeIndex = orderedQuestions.length > 0 ? Math.min(index, orderedQuestions.length - 1) : 0;
  const card = orderedQuestions[safeIndex];

  const handlePrev = () => {
    setIsFlipped(false);
    setIndex((prev) => (prev > 0 ? prev - 1 : orderedQuestions.length - 1));
  };

  const handleNext = () => {
    setIsFlipped(false);
    setIndex((prev) => (prev + 1 < orderedQuestions.length ? prev + 1 : 0));
  };

  const handleShuffle = () => {
    if (shuffledOrder) {
      setShuffledOrder(null);
    } else {
      const ids = [...questions.map((q) => q._id)];
      for (let i = ids.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [ids[i], ids[j]] = [ids[j], ids[i]];
      }
      setShuffledOrder(ids);
    }
    setIsFlipped(false);
    setIndex(0);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setIsFlipped(false);
        setIndex((prev) => (prev + 1 < orderedQuestions.length ? prev + 1 : 0));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setIsFlipped(false);
        setIndex((prev) => (prev > 0 ? prev - 1 : orderedQuestions.length - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [orderedQuestions.length]);

  if (!card) return null;

  const reviewedCount = orderedQuestions.filter((q) => q.completed).length;

  return (
    <div className="space-y-4">
      {/* Deck Controls Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-md bg-surface border border-border card-base">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.08em] text-cyan font-semibold">
            <Layers className="w-4 h-4" />
            <span>
              Card {safeIndex + 1} / {orderedQuestions.length}
            </span>
          </span>
          <span className="text-caption text-text-muted">
            {reviewedCount} of {orderedQuestions.length} reviewed
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={handleShuffle}
            leftIcon={<Shuffle className="h-3.5 w-3.5 text-amber-accent" />}
          >
            {shuffledOrder ? 'Reset Order' : 'Shuffle Deck'}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => setIsFlipped((prev) => !prev)}
            leftIcon={<RotateCw className="h-3.5 w-3.5" />}
          >
            {isFlipped ? 'Show Question' : 'Flip Answer'}
          </Button>
        </div>
      </div>

      <ProgressBar value={reviewedCount} max={orderedQuestions.length} size="sm" />

      {/* True 3D Double-Sided Flip Card */}
      <div
        className="flip-card-3d cursor-pointer select-none"
        onClick={() => setIsFlipped((prev) => !prev)}
        onPointerMove={(e) => {
          if (!isFlipped) applyTilt3D(e, 3);
        }}
        onPointerLeave={(e) => resetTilt3D(e.currentTarget)}
        role="button"
        tabIndex={0}
        aria-label={`Flashcard ${safeIndex + 1} of ${orderedQuestions.length}: ${isFlipped ? 'Showing model answer' : 'Showing question prompt'}. Click to flip.`}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            setIsFlipped((prev) => !prev);
          }
        }}
      >
        <div className={cn('flip-card-inner', isFlipped && 'is-flipped')}>
          {/* FRONT FACE: Question Prompt */}
          <div className="flip-card-face card-base card-4d-rim p-6 sm:p-8 min-h-[280px] flex flex-col justify-between gap-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2 flex-wrap">
                <DifficultyBadge difficulty={card.difficulty} />
                <span className={cn('badge-3d px-2 py-0.5 rounded text-[11px] font-medium border', getBadgeCls(card.category))}>
                  {card.category}
                </span>
                {card.topic && <Badge variant="outline" size="sm">{card.topic}</Badge>}
                {card.company && (
                  <Badge variant="outline" size="sm">
                    <Building2 className="h-3 w-3 mr-1" />
                    {card.company}
                  </Badge>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => onToggleBookmark(card._id, e)}
                  className={cn(
                    'btn-3d p-1.5 rounded-md border transition-colors',
                    card.bookmarked
                      ? 'bg-amber-accent/15 text-amber-accent border-amber-accent/35'
                      : 'border-border text-text-muted hover:text-text-primary',
                  )}
                  aria-label="Toggle bookmark"
                >
                  {card.bookmarked ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={(e) => onToggleComplete(card._id, e)}
                  className={cn(
                    'btn-3d p-1.5 rounded-md border transition-colors',
                    card.completed
                      ? 'bg-emerald/15 text-emerald border-emerald/35'
                      : 'border-border text-text-muted hover:text-emerald',
                  )}
                  aria-label="Toggle reviewed status"
                >
                  {card.completed ? <CheckCircle className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-3 my-auto">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent font-semibold">
                Question Prompt
              </p>
              <h2 className="font-display text-heading-2 sm:text-heading-1 font-bold text-text-primary leading-snug">
                {card.title}
              </h2>
              <p className="text-body text-text-secondary leading-relaxed">
                {card.description}
              </p>
            </div>

            <div className="pt-4 border-t border-border/70 flex items-center justify-between text-xs">
              <span className="font-mono text-text-muted">
                Click card or press <kbd className="px-1.5 py-0.5 rounded bg-surface-soft border border-border text-text-primary">Space</kbd> to flip
              </span>
              <span className="inline-flex items-center gap-1.5 font-semibold text-cyan">
                <RotateCw className="w-3.5 h-3.5" />
                <span>Reveal Answer</span>
              </span>
            </div>
          </div>

          {/* BACK FACE: Model Reference Answer */}
          <div
            className={cn(
              'flip-card-face flip-card-back card-base p-6 sm:p-8 min-h-[280px] flex flex-col justify-between gap-6 border-l-4',
              getAnswerBorder(card.category),
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs uppercase tracking-[0.12em] text-lime-accent font-semibold">
                Reference Answer • {card.category}
              </span>
              <div className="flex items-center gap-1.5">
                {card.tags?.slice(0, 3).map((tag) => (
                  <span
                    key={tag}
                    className="px-1.5 py-0.5 rounded bg-surface-soft border border-border text-[10px] font-mono text-text-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2.5 my-auto">
              <p className="text-caption font-semibold text-text-secondary">
                {card.title}
              </p>
              <p className="text-body text-text-primary leading-relaxed whitespace-pre-line">
                {card.answer?.trim() ||
                  'Focus on defining the core mechanism cleanly, walking through trade-offs and edge cases, and backing it with a concrete real-world example.'}
              </p>
            </div>

            <div className="pt-4 border-t border-border/70 flex items-center justify-between gap-3 flex-wrap text-xs">
              <Link
                to={`/practice?category=${encodeURIComponent(card.category)}`}
                onClick={(e) => e.stopPropagation()}
                className="font-semibold text-amber-accent hover:underline"
              >
                Try writing your own answer &rarr;
              </Link>
              <span className="inline-flex items-center gap-1.5 font-semibold text-cyan">
                <RotateCw className="w-3.5 h-3.5" />
                <span>Flip back to question</span>
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Prev / Next Navigation Footer */}
      <div className="flex items-center justify-between gap-3">
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={handlePrev}
          leftIcon={<ArrowLeft className="h-4 w-4" />}
        >
          Previous Card
        </Button>
        <span className="hidden sm:inline font-mono text-caption text-text-muted">
          Use &larr; / &rarr; arrow keys &bull; Space to flip
        </span>
        <Button
          type="button"
          variant="secondary"
          size="md"
          onClick={handleNext}
          rightIcon={<ArrowRight className="h-4 w-4" />}
        >
          Next Card
        </Button>
      </div>
    </div>
  );
};

export default FlashcardDeck3D;
