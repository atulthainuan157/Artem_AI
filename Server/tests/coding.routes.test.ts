import { describe, it, expect, beforeEach, vi } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { CodingProblem, Submission, Progress } from '../src/models/index.js';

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

vi.mock('../src/services/ai.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../src/services/ai.js')>();
  return {
    ...actual,
    default: {
      ...actual.default,
      generateCodingGuidance: vi.fn().mockResolvedValue({
        guidance: 'Consider using a hash map to achieve linear time complexity.',
        mode: 'hint',
        step: 1,
        totalSteps: 3,
      }),
    },
  };
});

describe('Coding Routes - Hints, Submissions, and Complexity', () => {
  let sampleProblem: any;

  beforeEach(async () => {
    await CodingProblem.deleteMany({});
    await Submission.deleteMany({});
    await Progress.deleteMany({});

    sampleProblem = await CodingProblem.create({
      title: 'Two Sum',
      description: 'Given nums and target, return indices of the two numbers that add up to target.',
      difficulty: 'Easy',
      category: 'Arrays',
      constraints: ['2 <= nums.length <= 10^4'],
      examples: [
        { input: 'nums = [2,7,11,15], target = 9', output: '[0,1]' },
      ],
    });
  });

  it('GET /api/problems/:id/hints - should return 3 progressive hints for problem', async () => {
    const res = await request(app).get(`/api/problems/${sampleProblem._id}/hints`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBe(3);
    expect(res.body.data[0].step).toBe(1);
    expect(res.body.data[0].title).toBe('Conceptual Intuition');
    expect(res.body.data[1].step).toBe(2);
    expect(res.body.data[2].step).toBe(3);
  });

  it('POST /api/problems/submissions - should evaluate code and return testResults and complexity', async () => {
    const validCode = `function twoSum(nums, target) {
      const map = new Map();
      for (let i = 0; i < nums.length; i++) {
        const diff = target - nums[i];
        if (map.has(diff)) return [map.get(diff), i];
        map.set(nums[i], i);
      }
      return [];
    }`;

    const res = await request(app)
      .post('/api/problems/submissions')
      .send({
        problemId: sampleProblem._id,
        language: 'JavaScript',
        code: validCode,
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.submission.status).toBe('Accepted');
    expect(res.body.data.testResults).toHaveLength(1);
    expect(res.body.data.testResults[0].passed).toBe(true);
    expect(res.body.data.complexity).toBeDefined();
    expect(res.body.data.complexity.timeComplexity).toBe('O(n)');
    expect(res.body.data.complexity.optimalTime).toBe('O(n)');
    expect(res.body.data.complexity.verdict).toBe('Optimal Efficiency');
  });

  it('GET /api/problems/submissions - should list candidate submissions', async () => {
    await Submission.create({
      userId: '605c72efb3112a00155b4431',
      problemId: sampleProblem._id,
      language: 'JavaScript',
      code: 'function twoSum() {}',
      status: 'Accepted',
      runtime: 3,
      memory: 42.1,
    });

    const res = await request(app).get(`/api/problems/submissions?problemId=${sampleProblem._id}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].status).toBe('Accepted');
    expect(res.body.data[0].runtime).toBe(3);
  });

  it('POST /api/problems/:id/ai-coach - should return progressive coaching guidance without exposing solution', async () => {
    const res = await request(app)
      .post(`/api/problems/${sampleProblem._id}/ai-coach`)
      .send({
        mode: 'hint',
        code: 'function twoSum(nums, target) {}',
        language: 'javascript',
        currentStep: 1,
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.mode).toBe('hint');
    expect(res.body.data.guidance).toContain('hash map');
  });
});
