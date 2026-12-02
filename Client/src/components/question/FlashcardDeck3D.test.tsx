import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import FlashcardDeck3D from './FlashcardDeck3D';
import type { BankQuestionItem } from '@/lib/questions';

const SAMPLE_QUESTIONS: BankQuestionItem[] = [
  {
    _id: 'f1',
    title: 'What is a Virtual DOM?',
    description: 'Explain React reconciliation and diffing.',
    category: 'Web Development',
    topic: 'React',
    difficulty: 'Easy',
    answer: 'React keeps an in-memory tree of UI elements and diffs state changes cleanly.',
    tags: ['react', 'dom'],
  },
  {
    _id: 'f2',
    title: 'Explain ACID Properties',
    description: 'Define transactional guarantees.',
    category: 'DBMS',
    topic: 'Transactions',
    difficulty: 'Medium',
    answer: 'Atomicity, Consistency, Isolation, and Durability.',
  },
];

describe('FlashcardDeck3D', () => {
  it('flips card in 3D when toggled and steps cleanly between cards', () => {
    render(
      <MemoryRouter>
        <FlashcardDeck3D
          questions={SAMPLE_QUESTIONS}
          onToggleBookmark={vi.fn()}
          onToggleComplete={vi.fn()}
          getBadgeCls={() => 'border-cyan/35 text-cyan bg-cyan/10'}
          getAnswerBorder={() => 'border-l-cyan'}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText('Card 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('Explain React reconciliation and diffing.')).toBeInTheDocument();

    const cardEl = screen.getByRole('button', { name: /Flashcard 1 of 2/i });
    const innerEl = cardEl.firstElementChild;
    expect(innerEl).not.toHaveClass('is-flipped');

    fireEvent.click(screen.getByRole('button', { name: /Flip Answer/i }));
    expect(innerEl).toHaveClass('is-flipped');

    fireEvent.click(screen.getByRole('button', { name: /Next Card/i }));
    expect(screen.getByText('Card 2 / 2')).toBeInTheDocument();
    expect(screen.getByText('Define transactional guarantees.')).toBeInTheDocument();
  });
});
