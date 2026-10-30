import { describe, it, expect, vi, beforeEach } from 'vitest';

describe('AI Service Multi-Provider Support', () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it('should create gemini provider with Google OpenAI-compatible baseURL and headers', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'gemini',
        geminiApiKey: 'test-gemini-key',
        groqApiKey: '',
        openaiApiKey: '',
      },
    }));

    const { createProvider } = await import('../src/services/ai.js');
    const provider = createProvider('gemini');

    expect(provider.name).toBe('gemini');
    expect(provider.model).toBe('gemini-1.5-flash');
    expect(provider.maxTokens).toBe(8192);
    expect(provider.client.baseURL).toBe('https://generativelanguage.googleapis.com/v1beta/openai/');
  });

  it('should create groq provider with Groq baseURL and model', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'groq',
        groqApiKey: 'gsk-test-key',
        openaiApiKey: '',
        geminiApiKey: '',
      },
    }));

    const { createProvider } = await import('../src/services/ai.js');
    const provider = createProvider('groq');

    expect(provider.name).toBe('groq');
    expect(provider.model).toBe('openai/gpt-oss-120b');
    expect(provider.maxTokens).toBe(4096);
    expect(provider.client.baseURL).toBe('https://api.groq.com/openai/v1');
  });

  it('should create openai provider with OpenAI model', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'openai',
        openaiApiKey: 'sk-test-key',
        groqApiKey: '',
        geminiApiKey: '',
      },
    }));

    const { createProvider } = await import('../src/services/ai.js');
    const provider = createProvider('openai');

    expect(provider.name).toBe('openai');
    expect(provider.model).toBe('gpt-4o-mini');
    expect(provider.maxTokens).toBe(4096);
  });

  it('should throw when creating provider without configured API key', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'gemini',
        geminiApiKey: undefined,
        groqApiKey: undefined,
        openaiApiKey: undefined,
      },
    }));

    const { createProvider } = await import('../src/services/ai.js');
    expect(() => createProvider('gemini')).toThrow('GEMINI_API_KEY is not configured');
    expect(() => createProvider('groq')).toThrow('GROQ_API_KEY is not configured');
    expect(() => createProvider('openai')).toThrow('OPENAI_API_KEY is not configured');
  });

  it('should build fallback chain with preferred provider first and others as fallbacks', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'gemini',
        geminiApiKey: 'test-gemini-key',
        groqApiKey: 'test-groq-key',
        openaiApiKey: 'test-openai-key',
      },
    }));

    const { getProviderChain } = await import('../src/services/ai.js');
    const chain = getProviderChain();

    expect(chain.map((p) => p.name)).toEqual(['gemini', 'openai', 'groq']);
  });

  it('should build chain when only one provider key is configured (any of them will work)', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'openai', // default is openai, but user only configured gemini
        geminiApiKey: 'test-gemini-key',
        groqApiKey: undefined,
        openaiApiKey: undefined,
      },
    }));

    const { getProviderChain } = await import('../src/services/ai.js');
    const chain = getProviderChain();

    expect(chain.length).toBe(1);
    expect(chain[0].name).toBe('gemini');
  });

  it('should build chain when only groq key is configured', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'openai',
        geminiApiKey: undefined,
        groqApiKey: 'test-groq-key',
        openaiApiKey: undefined,
      },
    }));

    const { getProviderChain } = await import('../src/services/ai.js');
    const chain = getProviderChain();

    expect(chain.length).toBe(1);
    expect(chain[0].name).toBe('groq');
  });

  it('should throw descriptive error when no AI providers are configured', async () => {
    vi.doMock('../src/config/index.js', () => ({
      default: {
        aiProvider: 'openai',
        geminiApiKey: undefined,
        groqApiKey: undefined,
        openaiApiKey: undefined,
      },
    }));

    const { getProviderChain } = await import('../src/services/ai.js');
    expect(() => getProviderChain()).toThrow(
      'No AI provider configured. Set OPENAI_API_KEY, GROQ_API_KEY, or GEMINI_API_KEY in .env'
    );
  });
});
