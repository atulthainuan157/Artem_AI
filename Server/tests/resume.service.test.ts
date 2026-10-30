import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockCreate = vi.fn();

vi.mock('openai', () => {
  return {
    default: class MockOpenAI {
      chat = {
        completions: {
          create: mockCreate,
        },
      };
    },
  };
});

describe('Resume Analysis & Truthfulness Protocol', () => {
  beforeEach(() => {
    vi.resetModules();
    mockCreate.mockReset();
  });

  it('should include strict truthfulness instructions, placeholder mandates, and transparent score breakdowns in prompt', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'groq',
        groqApiKey: 'test-key',
      },
    }));

    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              resumeScore: 78,
              resumeScoreBreakdown: {
                impactAndMetrics: { score: 70, weight: 35, feedback: 'Add verified metrics' },
                contentRelevance: { score: 85, weight: 25, feedback: 'Strong match' },
                structureAndFormatting: { score: 80, weight: 20, feedback: 'Good sections' },
                languageAndClarity: { score: 80, weight: 20, feedback: 'Clean tone' },
              },
              atsScore: 76,
              atsScoreBreakdown: {
                keywordMatch: { score: 75, weight: 40, feedback: 'Covers core tools' },
                sectionStructure: { score: 85, weight: 25, feedback: 'Clear headings' },
                formattingParsability: { score: 70, weight: 20, feedback: 'Linear flow' },
                contactAndEssentials: { score: 75, weight: 15, feedback: 'Contact detected' },
              },
              scoreMethodology: {
                resumeScoreExplanation: 'Weighted score across 4 pillars',
                atsScoreExplanation: 'Heuristic keyword & parsing measure',
                disclaimer: 'ATS Score is an automated heuristic guideline, not an absolute guarantee.',
              },
              skills: ['TypeScript', 'Node.js'],
              missingSkills: ['Docker'],
              weakDescriptions: [
                {
                  section: 'Experience',
                  issue: 'Lacks quantified metric',
                  suggestion: 'Engineered API serving [insert verified user count] with [insert verified latency %] latency.',
                  isHypothetical: true,
                },
              ],
              grammarIssues: 0,
              suggestions: ['Quantify bullet points with [insert ...] placeholders'],
              interviewQuestions: ['How did you optimize your Node.js API?'],
            }),
          },
        },
      ],
    });

    const aiModule = await import('../src/services/ai.js');

    const result = await aiModule.analyzeResume({
      resumeText: 'Full Stack Engineer with experience in React and Node.js.',
      targetRole: 'Senior Full Stack Engineer',
    });

    // Inspect the prompt passed to the mock OpenAI client
    expect(mockCreate).toHaveBeenCalled();
    const callArgs = mockCreate.mock.calls[0][0];
    const systemPrompt = callArgs.messages[0].content;

    // Check strict prompt rules
    expect(systemPrompt).toContain('NEVER INVENT OR HALLUCINATE METRICS');
    expect(systemPrompt).toContain('[insert verified');
    expect(systemPrompt).toContain('isHypothetical');
    expect(systemPrompt).toContain('impactAndMetrics (Weight 35%)');
    expect(systemPrompt).toContain('keywordMatch (Weight 40%)');
    expect(systemPrompt).toContain('disclaimer');

    // Check result structure
    expect(result.resumeScoreBreakdown).toBeDefined();
    expect(result.resumeScoreBreakdown.impactAndMetrics.weight).toBe(35);
    expect(result.resumeScoreBreakdown.contentRelevance.weight).toBe(25);
    expect(result.resumeScoreBreakdown.structureAndFormatting.weight).toBe(20);
    expect(result.resumeScoreBreakdown.languageAndClarity.weight).toBe(20);

    expect(result.atsScoreBreakdown).toBeDefined();
    expect(result.atsScoreBreakdown.keywordMatch.weight).toBe(40);
    expect(result.atsScoreBreakdown.sectionStructure.weight).toBe(25);
    expect(result.atsScoreBreakdown.formattingParsability.weight).toBe(20);
    expect(result.atsScoreBreakdown.contactAndEssentials.weight).toBe(15);

    expect(result.scoreMethodology.disclaimer).toContain('heuristic');
    expect(result.weakDescriptions[0].isHypothetical).toBe(true);
    expect(result.weakDescriptions[0].suggestion).toContain('[insert verified');
  });

  it('should compute weighted fallback score if AI omits composite score', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'groq',
        groqApiKey: 'test-key',
      },
    }));

    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: JSON.stringify({
              // composite scores omitted (0)
              resumeScore: 0,
              resumeScoreBreakdown: {
                impactAndMetrics: { score: 80, weight: 35, feedback: '' },
                contentRelevance: { score: 90, weight: 25, feedback: '' },
                structureAndFormatting: { score: 70, weight: 20, feedback: '' },
                languageAndClarity: { score: 85, weight: 20, feedback: '' },
              },
              atsScore: 0,
              atsScoreBreakdown: {
                keywordMatch: { score: 70, weight: 40, feedback: '' },
                sectionStructure: { score: 90, weight: 25, feedback: '' },
                formattingParsability: { score: 80, weight: 20, feedback: '' },
                contactAndEssentials: { score: 100, weight: 15, feedback: '' },
              },
              skills: ['Python'],
              missingSkills: [],
              weakDescriptions: [],
              grammarIssues: 0,
              suggestions: [],
              interviewQuestions: [],
            }),
          },
        },
      ],
    });

    const aiModule = await import('../src/services/ai.js');

    const result = await aiModule.analyzeResume({
      resumeText: 'Python Developer with experience in Django.',
    });

    // Expected resumeScore = 80*0.35 + 90*0.25 + 70*0.20 + 85*0.20 = 28 + 22.5 + 14 + 17 = 81.5 -> 82
    expect(result.resumeScore).toBe(82);

    // Expected atsScore = 70*0.40 + 90*0.25 + 80*0.20 + 100*0.15 = 28 + 22.5 + 16 + 15 = 81.5 -> 82
    expect(result.atsScore).toBe(82);
  });

  it('should handle malformed JSON from AI without crashing and sanitize error messages', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'groq',
        groqApiKey: 'test-key',
      },
    }));

    mockCreate.mockResolvedValue({
      choices: [
        {
          message: {
            content: 'Not a JSON document',
          },
        },
      ],
    });

    const aiModule = await import('../src/services/ai.js');

    await expect(
      aiModule.analyzeResume({
        resumeText: 'Test Candidate Personal Data Phone: 555-1234 Email: test@example.com',
      }),
    ).rejects.toThrow('AI returned an invalid JSON response structure.');
  });

  it('should match job description with fallback when AI fails and enforce minimum criteria', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'groq',
        groqApiKey: 'test-key',
      },
    }));

    mockCreate.mockRejectedValue(new Error('AI provider connection timeout'));

    const aiModule = await import('../src/services/ai.js');

    const result = await aiModule.matchJobDescription({
      resumeText: 'Full Stack Engineer with React and Node.js experience',
      resumeSkills: ['React', 'Node.js', 'TypeScript'],
      jobDescription:
        'We are looking for a Senior Engineer with React, TypeScript, and Docker skills to build high-throughput microservices.',
      targetRole: 'Senior Engineer',
    });

    expect(result).toBeDefined();
    expect(result.matchScore).toBeGreaterThan(0);
    expect(result.scoreBreakdown).toBeDefined();
    expect(result.matchedSkills).toContain('React');
    expect(result.matchedSkills).toContain('TypeScript');
  });
});
