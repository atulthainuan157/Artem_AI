import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ensureQuestionBank } from '../src/services/questionBank.js';
import request from 'supertest';
import app from '../src/app.js';
import { Question, Progress } from '../src/models/index.js';

vi.mock('../src/middleware/auth.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/middleware/auth.js')>();
  return {
    ...actual,
    authenticate: vi.fn((req, res, next) => {
      req.userId = '605c72efb3112a00155b4431';
      req.user = { _id: req.userId, role: 'candidate' };
      next();
    }),
  };
});

vi.mock('../src/services/ai.js', () => ({
  default: {
    evaluateAnswer: vi.fn().mockResolvedValue({
      overallScore: 85,
      dimensions: { correctness: 90, communication: 80, technicalDepth: 85, completeness: 85 },
      strengths: ['Clear explanation of Virtual DOM'],
      weaknesses: ['Could mention fiber reconciliation'],
      improvedAnswer: 'React uses a Virtual DOM to optimize rendering...',
    }),
  },
}));

describe('Question Routes', () => {
  beforeEach(async () => {
    await Question.deleteMany({});
    await Progress.deleteMany({});
    vi.clearAllMocks();
  });

  it('restores missing catalog answers and preserves question identities and edited answers', async () => {
    const title = 'Explain the difference between TCP and UDP';
    const legacy = await Question.create({ title, description: 'Custom prompt', category: 'Computer Networks', topic: 'Protocols', difficulty: 'Easy' });
    await Promise.all([ensureQuestionBank(), ensureQuestionBank()]);
    const restored = await Question.findById(legacy._id);
    expect(restored?.description).toBe('Custom prompt');
    expect(restored?.answer).toContain('datagrams');
    await Question.updateOne({ _id: legacy._id }, { answer: 'Editorial revision' });
    await ensureQuestionBank();
    expect(await Question.countDocuments()).toBe(12);
    expect((await Question.findById(legacy._id))?.answer).toBe('Editorial revision');
  });

  it('GET /api/questions - should list questions with pagination', async () => {
    await Question.create([
      { title: 'Q1', description: 'Desc 1', category: 'Frontend', topic: 'React', difficulty: 'Easy' },
      { title: 'Q2', description: 'Desc 2', category: 'Backend', topic: 'Node', difficulty: 'Medium' },
    ]);

    const res = await request(app).get('/api/questions?page=1&limit=10');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination.total).toBe(2);
  });

  it('GET /api/questions - should support fetching above 100 questions when limit allows', async () => {
    const docs = Array.from({ length: 105 }, (_, i) => ({
      title: `Question ${i + 1}`,
      description: `Description ${i + 1}`,
      category: 'DSA',
      topic: 'Arrays',
      difficulty: 'Easy',
    }));
    await Question.insertMany(docs);

    const res = await request(app).get('/api/questions?page=1&limit=500');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(105);
    expect(res.body.pagination.total).toBe(105);
  });

  it('GET /api/questions - should filter by category', async () => {
    await Question.create([
      { title: 'Q1', description: 'Desc 1', category: 'Frontend', topic: 'React', difficulty: 'Easy' },
      { title: 'Q2', description: 'Desc 2', category: 'Backend', topic: 'Node', difficulty: 'Medium' },
    ]);

    const res = await request(app).get('/api/questions?category=Frontend');

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].category).toBe('Frontend');
  });

  it('POST /api/questions/:id/practice - should evaluate candidate answer and update progress', async () => {
    const q = await Question.create({
      title: 'Explain React Reconciliation',
      description: 'How does React diff Virtual DOM trees?',
      category: 'Frontend',
      topic: 'React',
      difficulty: 'Medium',
      answer: 'React compares root elements and diffs keys...',
    });

    const res = await request(app)
      .post(`/api/questions/${q._id}/practice`)
      .send({ answer: 'React uses heuristic diffing with keys on list items.' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.score).toBe(85);
    expect(res.body.data.evaluation.strengths.length).toBeGreaterThan(0);

    // Verify progress record was created
    const progress = await Progress.findOne({ topic: 'React' });
    expect(progress).toBeDefined();
    expect(progress?.questionsAttempted).toBe(1);
    expect(progress?.questionsCorrect).toBe(1);
  });

  it('POST /api/questions/:id/bookmark - should toggle bookmark state and persist in database', async () => {
    const { User } = await import('../src/models/index.js');
    await User.deleteMany({});
    await User.create({
      _id: '605c72efb3112a00155b4431',
      name: 'Test Candidate',
      email: 'candidate@test.com',
      passwordHash: 'hashed',
    });

    const q = await Question.create({
      title: 'Explain Event Loop',
      description: 'How does Node.js handle async I/O?',
      category: 'Backend',
      topic: 'Node',
      difficulty: 'Medium',
    });

    const res1 = await request(app).post(`/api/questions/${q._id}/bookmark`);
    expect(res1.status).toBe(200);
    expect(res1.body.data.bookmarked).toBe(true);

    const res2 = await request(app).post(`/api/questions/${q._id}/bookmark`);
    expect(res2.status).toBe(200);
    expect(res2.body.data.bookmarked).toBe(false);
  });

  it('POST /api/questions/:id/toggle-completed - should toggle completed state in database', async () => {
    const { User } = await import('../src/models/index.js');
    await User.deleteMany({});
    await User.create({
      _id: '605c72efb3112a00155b4431',
      name: 'Test Candidate',
      email: 'candidate2@test.com',
      passwordHash: 'hashed',
    });

    const q = await Question.create({
      title: 'Explain TCP vs UDP',
      description: 'Core differences between transmission protocols',
      category: 'Networks',
      topic: 'TCP',
      difficulty: 'Easy',
    });

    const res1 = await request(app).post(`/api/questions/${q._id}/toggle-completed`);
    expect(res1.status).toBe(200);
    expect(res1.body.data.completed).toBe(true);

    const user = await User.findById('605c72efb3112a00155b4431');
    expect(user?.completedQuestions).toHaveLength(1);
  });

  it('GET /api/questions/user/state - should return persisted bookmarks and completed IDs', async () => {
    const { User } = await import('../src/models/index.js');
    await User.deleteMany({});
    const q = await Question.create({
      title: 'ACID Transactions',
      description: 'Explain ACID properties in relational DBs',
      category: 'DBMS',
      topic: 'Transactions',
      difficulty: 'Medium',
    });

    await User.create({
      _id: '605c72efb3112a00155b4431',
      name: 'Test Candidate',
      email: 'candidate3@test.com',
      passwordHash: 'hashed',
      bookmarkedQuestions: [q._id],
    });

    const res = await request(app).get('/api/questions/user/state');
    expect(res.status).toBe(200);
    expect(res.body.data.bookmarked).toContain(q._id.toString());
  });
});
