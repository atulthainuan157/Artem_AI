import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import QuestionBank from './QuestionBank';
import api from '@/lib/api';

vi.mock('@/lib/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const mockedGet = api.get as unknown as ReturnType<typeof vi.fn>;

function renderQuestionBank(initialEntry = '/questions') {
  const client = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
    },
  });

  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <QuestionBank />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('QuestionBank page', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGet.mockImplementation((url: string, config?: { params?: { page?: number } }) => {
      if (url === '/questions/user/state') {
        return Promise.resolve({ data: { success: true, data: { bookmarked: [], completed: [] } } });
      }
      if (url === '/questions') {
        const page = config?.params?.page ?? 1;
        if (page === 1) {
          return Promise.resolve({
            data: {
              success: true,
              data: [
                {
                  _id: 'q1',
                  title: 'Implement LRU Cache',
                  description: 'Design an O(1) cache structure.',
                  category: 'DSA',
                  topic: 'Data Structures',
                  difficulty: 'Medium',
                  answer: 'Use a hash map paired with a doubly linked list.',
                },
                {
                  _id: 'q2',
                  title: 'TCP vs UDP',
                  description: 'Compare connection-oriented and datagram protocols.',
                  category: 'Computer Networks',
                  topic: 'Protocols',
                  difficulty: 'Easy',
                  answer: 'TCP guarantees ordered delivery; UDP favors low overhead.',
                },
              ],
              pagination: { page: 1, limit: 200, total: 3, pages: 2 },
            },
          });
        }
        return Promise.resolve({
          data: {
            success: true,
            data: [
              {
                _id: 'q3',
                title: 'Explain ACID Properties',
                description: 'Describe transactional guarantees in relational databases.',
                category: 'Database Management',
                topic: 'Transactions',
                difficulty: 'Easy',
                answer: 'Atomicity, Consistency, Isolation, and Durability.',
              },
            ],
            pagination: { page: 2, limit: 200, total: 3, pages: 2 },
          },
        });
      }
      return Promise.resolve({ data: { success: true, data: [] } });
    });
  });

  it('fetches all pages to populate every subject card on /questions without rendering inline all-questions section', async () => {
    renderQuestionBank('/questions');

    expect(await screen.findByText('Browse by Subject')).toBeInTheDocument();
    expect(screen.getByText('DSA')).toBeInTheDocument();
    expect(screen.getByText('Computer Networks')).toBeInTheDocument();
    expect(screen.getByText('Database Management')).toBeInTheDocument();
    expect(screen.queryByText('All Questions & Answers')).not.toBeInTheDocument();
    expect(screen.queryByText('Implement LRU Cache')).not.toBeInTheDocument();
  });

  it('shows subject Q&As on card click and returns to subject directory on All Subjects', async () => {
    renderQuestionBank('/questions');

    await screen.findByText('Browse by Subject');

    fireEvent.click(screen.getByRole('button', { name: /DSA/i }));

    expect(await screen.findByText('Implement LRU Cache')).toBeInTheDocument();
    expect(screen.getByText('Use a hash map paired with a doubly linked list.')).toBeInTheDocument();
    expect(screen.queryByText('TCP vs UDP')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /3D Flashcards/i }));
    expect(await screen.findByText('Card 1 / 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^All Subjects$/i }));

    expect(await screen.findByText('Browse by Subject')).toBeInTheDocument();
    expect(screen.getByText('Database Management')).toBeInTheDocument();
    expect(screen.queryByText('Implement LRU Cache')).not.toBeInTheDocument();
  });
});
