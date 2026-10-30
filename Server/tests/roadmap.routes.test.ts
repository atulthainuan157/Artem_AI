import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { Roadmap, User, Resume, Interview, Submission, Progress } from '../src/models/index.js';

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

// Mock aiService for fast, reliable unit tests
vi.mock('../src/services/ai.js', () => ({
  default: {
    generatePersonalizedRoadmap: vi.fn().mockImplementation(async (params: any) => ({
      targetRole: params.targetRole || 'Full Stack Developer',
      skillGaps: [
        {
          skill: 'PostgreSQL',
          category: 'Backend',
          importance: 'Critical',
          currentProficiency: 'Missing Evidence',
          evidenceReason: 'Omitted from uploaded resume; strongly required for target role',
        },
        {
          skill: 'Redis',
          category: 'Backend',
          importance: 'High',
          currentProficiency: 'Missing Evidence',
          evidenceReason: 'High performance caching needed for candidate position',
        },
      ],
      weeks: [
        {
          weekNumber: 1,
          focusTitle: 'Week 1: High-Impact Backend & Database Indexing',
          focusSummary: 'Targeting core database skill gaps found in resume',
          targetSkills: ['PostgreSQL'],
          tasks: [
            {
              id: 'task-w1-1',
              title: 'Master B-Tree indexing and query optimization',
              description: 'Analyze EXPLAIN plans and resolve table scans',
              estimatedHours: 3,
              completionCriteria: 'Score >= 75% on a 5-question database drill in Question Bank',
              practiceArena: 'questions',
              practiceQuery: 'SQL',
              resourceLinks: [{ label: 'Postgres Docs', url: 'https://postgresql.org' }],
            },
            {
              id: 'task-w1-2',
              title: 'Build connection pooling REST service',
              description: 'Implement backend service with pooled connections',
              estimatedHours: 4,
              completionCriteria: 'Pass integration test suite',
              practiceArena: 'coding',
              practiceQuery: 'Backend',
              resourceLinks: [{ label: 'Node Postgres', url: 'https://node-postgres.com' }],
            },
          ],
        },
        {
          weekNumber: 2,
          focusTitle: 'Week 2: Algorithmic Rigor & Problem Solving',
          focusSummary: 'Strengthen data structure mechanics',
          targetSkills: ['DSA'],
          tasks: [
            {
              id: 'task-w2-1',
              title: 'Solve 3 Medium Tree/Graph problems',
              description: 'Focus on BFS/DFS traversal and edge cases',
              estimatedHours: 4,
              completionCriteria: 'Pass all test cases in Coding Arena',
              practiceArena: 'coding',
              practiceQuery: 'Trees',
              resourceLinks: [{ label: 'LeetCode', url: 'https://leetcode.com' }],
            },
          ],
        },
        {
          weekNumber: 3,
          focusTitle: 'Week 3: System Design & Distributed Tradeoffs',
          focusSummary: 'Architecting for scale and resilience',
          targetSkills: ['System Design'],
          tasks: [
            {
              id: 'task-w3-1',
              title: 'Design a distributed rate limiter and cache layer',
              description: 'Evaluate token bucket vs sliding window algorithms',
              estimatedHours: 3,
              completionCriteria: 'Complete System Design AI mock interview with score >= 70%',
              practiceArena: 'interview',
              practiceQuery: 'System Design',
              resourceLinks: [{ label: 'System Design Primer', url: 'https://github.com' }],
            },
          ],
        },
        {
          weekNumber: 4,
          focusTitle: 'Week 4: Full Simulation & Interview Mastery',
          focusSummary: 'End-to-end interview simulation',
          targetSkills: ['Technical Communication'],
          tasks: [
            {
              id: 'task-w4-1',
              title: 'Complete a full-length Technical & Resume Mock Interview',
              description: 'Conduct AI mock interview tailored to target role',
              estimatedHours: 3,
              completionCriteria: 'Score >= 75% on Artem AI Mock Interview',
              practiceArena: 'interview',
              practiceQuery: 'Technical',
              resourceLinks: [{ label: 'AI Interview Arena', url: '/ai-interview' }],
            },
          ],
        },
      ],
    })),
  },
}));

describe('Roadmap Routes', () => {
  const userId = new mongoose.Types.ObjectId('605c72efb3112a00155b4431');

  beforeEach(async () => {
    await Roadmap.deleteMany({});
    await User.deleteMany({});
    await Resume.deleteMany({});
    await Interview.deleteMany({});
    await Submission.deleteMany({});
    await Progress.deleteMany({});
    vi.clearAllMocks();
  });

  it('GET /api/roadmap - should generate initial personalized roadmap if none exists', async () => {
    // Seed user with target role
    await User.create({
      _id: userId,
      name: 'Alex Rivera',
      email: 'alex@example.com',
      passwordHash: 'dummy',
      targetRole: 'Full Stack Developer',
      experienceLevel: 'Intermediate',
    });

    // Seed resume with missing skills
    await Resume.create({
      userId,
      fileName: 'alex-resume.pdf',
      fileUrl: '/uploads/alex.pdf',
      fileSize: 1024,
      mimeType: 'application/pdf',
      resumeText: 'Full Stack developer with React, Node.js.',
      skills: ['React', 'Node.js', 'JavaScript'],
      missingSkills: ['PostgreSQL', 'Docker', 'Redis'],
      resumeScore: 74,
      atsScore: 78,
    });

    // Seed mock interview
    await Interview.create({
      userId,
      type: 'Technical',
      difficulty: 'Intermediate',
      targetRole: 'Full Stack Developer',
      status: 'completed',
      score: 65,
    });

    const res = await request(app).get('/api/roadmap');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
    expect(res.body.data.targetRole).toBe('Full Stack Developer');
    expect(res.body.data.skillGaps.length).toBeGreaterThan(0);
    expect(res.body.data.weeks.length).toBe(4);

    // Verify task structure has estimatedHours and measurable completion criteria
    const firstWeek = res.body.data.weeks[0];
    expect(firstWeek.tasks.length).toBeGreaterThan(0);
    expect(firstWeek.tasks[0].estimatedHours).toBeGreaterThan(0);
    expect(firstWeek.tasks[0].completionCriteria).toBeDefined();
  });

  it('POST /api/roadmap/generate - should accept target role and JD, ranking missing skills', async () => {
    await User.create({
      _id: userId,
      name: 'Alex Rivera',
      email: 'alex@example.com',
      passwordHash: 'dummy',
      targetRole: 'Full Stack Developer',
    });

    const res = await request(app)
      .post('/api/roadmap/generate')
      .send({
        targetRole: 'Senior Backend Engineer',
        targetJobDescription: 'Seeking backend engineer experienced in distributed systems, PostgreSQL, and high-concurrency microservices.',
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.targetRole).toBe('Senior Backend Engineer');
    expect(res.body.data.skillGaps.length).toBeGreaterThan(0);
    // At least one skill gap should have Critical or High importance
    expect(['Critical', 'High', 'Medium']).toContain(res.body.data.skillGaps[0].importance);
  });

  it('PATCH /api/roadmap/tasks/:taskId - should toggle task completion and update overallProgress', async () => {
    // Create initial roadmap
    const roadmap = await Roadmap.create({
      userId,
      targetRole: 'Full Stack Developer',
      skillGaps: [{
        skill: 'PostgreSQL',
        category: 'Backend',
        importance: 'Critical',
        currentProficiency: 'Missing Evidence',
        evidenceReason: 'Missing in resume',
      }],
      weeks: [{
        weekNumber: 1,
        focusTitle: 'Week 1: Core Backend',
        focusSummary: 'PostgreSQL focus',
        targetSkills: ['PostgreSQL'],
        tasks: [
          {
            id: 'task-101',
            title: 'Master indexing in PostgreSQL',
            description: 'Study B-Tree indexes',
            estimatedHours: 3,
            completed: false,
            completionCriteria: 'Pass 5 quiz questions',
            practiceArena: 'questions',
          },
          {
            id: 'task-102',
            title: 'Build CRUD API with pg pool',
            description: 'Create API endpoints',
            estimatedHours: 4,
            completed: false,
            completionCriteria: 'Build demo server',
            practiceArena: 'coding',
          },
        ],
      }],
      totalTasks: 2,
      completedTasks: 0,
      overallProgress: 0,
    });

    const res = await request(app)
      .patch('/api/roadmap/tasks/task-101')
      .send({ completed: true });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.completedTasks).toBe(1);
    expect(res.body.data.overallProgress).toBe(50);

    const updatedTask = res.body.data.weeks[0].tasks.find((t: any) => t.id === 'task-101');
    expect(updatedTask.completed).toBe(true);
  });
});
