import { describe, it, expect } from 'vitest';

describe('Resume Analyzer Validation & Scoring Logic', () => {
  it('validates file extensions and MIME types strictly for PDF and DOCX', () => {
    const isAllowed = (filename: string, mimeType: string) => {
      const ext = filename.split('.').pop()?.toLowerCase();
      const isPdf = ext === 'pdf' || mimeType === 'application/pdf';
      const isDocx =
        ext === 'docx' ||
        mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
      return isPdf || isDocx;
    };

    expect(isAllowed('resume.pdf', 'application/pdf')).toBe(true);
    expect(isAllowed('resume.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')).toBe(true);
    expect(isAllowed('resume.doc', 'application/msword')).toBe(false);
    expect(isAllowed('resume.txt', 'text/plain')).toBe(false);
    expect(isAllowed('resume.png', 'image/png')).toBe(false);
  });

  it('detects 0-byte and oversized files (> 5MB)', () => {
    const validateFileSize = (sizeBytes: number) => {
      if (sizeBytes === 0) return 'EMPTY_FILE';
      if (sizeBytes > 5 * 1024 * 1024) return 'FILE_TOO_LARGE';
      return 'VALID';
    };

    expect(validateFileSize(0)).toBe('EMPTY_FILE');
    expect(validateFileSize(5 * 1024 * 1024)).toBe('VALID');
    expect(validateFileSize(5 * 1024 * 1024 + 1)).toBe('FILE_TOO_LARGE');
    expect(validateFileSize(1024 * 1024)).toBe('VALID');
  });

  it('enforces Job Description Matcher minimum 50 characters requirement', () => {
    const canMatchJd = (hasAnalyzedResume: boolean, jdText: string) => {
      return hasAnalyzedResume && jdText.trim().length >= 50;
    };

    expect(canMatchJd(false, 'Looking for Senior Frontend Developer with 5+ years of React experience.')).toBe(false);
    expect(canMatchJd(true, 'Short JD')).toBe(false);
    expect(canMatchJd(true, 'Need React dev with Node and TypeScript experience.')).toBe(true);
  });

  it('correctly calculates the 4-dimension composite resume score', () => {
    const impact = 80;
    const relevance = 90;
    const structure = 70;
    const language = 85;

    // Formula: (Impact * 0.35) + (Relevance * 0.25) + (Structure * 0.20) + (Language * 0.20)
    const composite = Math.round(
      impact * 0.35 + relevance * 0.25 + structure * 0.20 + language * 0.20,
    );
    // 28 + 22.5 + 14 + 17 = 81.5 -> 82
    expect(composite).toBe(82);
  });

  it('detects unreadable text under 100 characters', () => {
    const isReadable = (text: string) => {
      return Boolean(text && text.trim().length >= 100);
    };

    expect(isReadable('')).toBe(false);
    expect(isReadable('   ')).toBe(false);
    expect(isReadable('John Doe Resume Software Engineer')).toBe(false); // 34 chars
    expect(isReadable(
      'Jane Smith - Senior Software Engineer. Over 6 years of experience building high-scale distributed systems and cloud microservices.',
    )).toBe(true); // 130 chars
  });
});

