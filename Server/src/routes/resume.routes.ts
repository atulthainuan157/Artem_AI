import { Router, type Response, type NextFunction } from 'express';
import { authenticate, type AuthRequest } from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import { Resume, Roadmap, User } from '../models/index.js';
import aiService, { type ResumeAnalysis } from '../services/ai.js';
import fs from 'fs';
import path from 'path';

const router = Router();

/* ------------------------------------------------------------------ */
/*  Text extraction from uploaded files                               */
/* ------------------------------------------------------------------ */
async function extractTextFromFile(filePath: string, originalName?: string): Promise<string> {
  const ext = (path.extname(filePath) || path.extname(originalName || '')).toLowerCase();

  if (ext === '.pdf') {
    // Dynamic import for pdf-parse (handles both v1 and v2)
    const pdfModule = await import('pdf-parse');
    const dataBuffer = fs.readFileSync(filePath);
    const uint8Data = new Uint8Array(dataBuffer);

    // Support pdf-parse v2 (class PDFParse expecting Uint8Array)
    const PDFClass = (pdfModule as any).PDFParse || (pdfModule as any).default?.PDFParse;
    if (PDFClass && typeof PDFClass === 'function') {
      const parser = new PDFClass(uint8Data);
      const res = await parser.getText();
      return (res.text || '').trim();
    }

    // Support pdf-parse v1 (function)
    const parseFn = (pdfModule as any).default || pdfModule;
    if (typeof parseFn === 'function') {
      const data = await parseFn(dataBuffer);
      return (data.text || '').trim();
    }

    throw new Error('Unable to initialize PDF parser.');
  }

  if (ext === '.docx') {
    const mammothModule = await import('mammoth');
    const mammoth = (mammothModule as any).default || mammothModule;
    const result = await mammoth.extractRawText({ path: filePath });
    return (result.value || '').trim();
  }

  if (ext === '.txt') {
    return fs.readFileSync(filePath, 'utf-8').trim();
  }

  throw new Error("We couldn't read text from this file. Try a text-based PDF or DOCX.");
}

/* ------------------------------------------------------------------ */
/*  POST /api/resumes/upload — Upload and analyze a resume            */
/* ------------------------------------------------------------------ */
router.post(
  '/upload',
  authenticate,
  (req: AuthRequest, res: Response, next: NextFunction) => {
    upload.single('resume')(req, res, (err: any) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          res.status(400).json({
            success: false,
            error: { code: 'FILE_TOO_LARGE', message: 'File must be under 5 MB' },
          });
          return;
        }
        res.status(400).json({
          success: false,
          error: { code: 'INVALID_FILE_TYPE', message: err.message || 'File upload failed' },
        });
        return;
      }
      next();
    });
  },
  async (req: AuthRequest, res: Response) => {
    try {
      if (!req.file || req.file.size === 0) {
        if (req.file?.path && fs.existsSync(req.file.path)) {
          try { fs.unlinkSync(req.file.path); } catch {}
        }
        res.status(400).json({
          success: false,
          error: { code: 'EMPTY_FILE', message: 'The uploaded file is empty. Please upload a valid resume.' },
        });
        return;
      }

      const filePath = req.file.path;
      let resumeText = '';

      try {
        resumeText = await extractTextFromFile(filePath, req.file.originalname);
      } catch (extractErr: any) {
        try { fs.unlinkSync(filePath); } catch {}
        console.error('[Resume] Extraction failed:', extractErr?.message || 'Parser error');
        res.status(400).json({
          success: false,
          error: { code: 'UNREADABLE_FILE', message: "We couldn't read text from this file. Try a text-based PDF or DOCX." },
        });
        return;
      }

      // Check for unreadable/scanned PDF or corrupt text (under 100 characters)
      if (!resumeText || resumeText.trim().length < 100) {
        try { fs.unlinkSync(filePath); } catch {}
        res.status(400).json({
          success: false,
          error: { code: 'UNREADABLE_FILE', message: "We couldn't read text from this file. Try a text-based PDF or DOCX." },
        });
        return;
      }

      // Get user's target role
      const targetRole = req.body.targetRole || req.user?.targetRole || undefined;

      // Real AI-powered analysis — never use fabricated placeholder data
      let analysis: ResumeAnalysis;
      try {
        analysis = await aiService.analyzeResume({ resumeText, targetRole });
      } catch (aiErr: any) {
        console.error('[Resume] AI analysis failed:', aiErr?.message || 'Unknown error');
        res.status(503).json({
          success: false,
          error: {
            code: 'AI_UNAVAILABLE',
            message: `AI analysis failed: ${aiErr.message || 'AI service unavailable'}. Please verify your AI provider keys and retry.`,
          },
        });
        return;
      }

      const resume = await Resume.create({
        userId: req.userId,
        fileUrl: `/uploads/${req.file.filename}`,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        skills: analysis.skills || [],
        missingSkills: analysis.missingSkills || [],
        weakDescriptions: analysis.weakDescriptions || [],
        grammarIssues: analysis.grammarIssues || 0,
        suggestions: analysis.suggestions || [],
        interviewQuestions: analysis.interviewQuestions || [],
        resumeScore: analysis.resumeScore || 0,
        resumeScoreBreakdown: analysis.resumeScoreBreakdown,
        atsScore: analysis.atsScore || 0,
        atsScoreBreakdown: analysis.atsScoreBreakdown,
        scoreMethodology: analysis.scoreMethodology,
        aiAnalysis: analysis,
      });

      // Automatically refresh or create AI-personalized roadmap using new resume skills & target role
      try {
        const user = await User.findById(req.userId);
        const resolvedRole = user?.targetRole || targetRole || 'Software Engineer';
        const generatedRoadmap = await aiService.generatePersonalizedRoadmap({
          targetRole: resolvedRole,
          experienceLevel: user?.experienceLevel || 'Intermediate',
          resumeSkills: analysis.skills || [],
          resumeMissingSkills: analysis.missingSkills || [],
          resumeScore: analysis.resumeScore,
        });

        const totalTasks = generatedRoadmap.weeks.reduce((acc, w) => acc + w.tasks.length, 0);
        await Roadmap.findOneAndUpdate(
          { userId: req.userId },
          {
            userId: req.userId,
            targetRole: generatedRoadmap.targetRole || resolvedRole,
            skillGaps: generatedRoadmap.skillGaps,
            weeks: generatedRoadmap.weeks.map((w) => ({
              ...w,
              tasks: w.tasks.map((t) => ({ ...t, completed: false })),
            })),
            totalTasks,
            completedTasks: 0,
            overallProgress: 0,
            lastGeneratedAt: new Date(),
            evidenceSnapshot: {
              resumeId: resume._id.toString(),
              resumeScore: analysis.resumeScore,
            },
          },
          { upsert: true, new: true }
        );
      } catch (roadmapErr) {
        // Non-blocking fallback
        console.warn('[Resume] Automatic roadmap generation warning:', roadmapErr);
      }

      res.status(201).json({
        success: true,
        data: resume,
        message: 'Resume uploaded and analyzed successfully with AI',
      });
    } catch (error: any) {
      console.error('[Resume] Upload error:', error);
      res.status(500).json({
        success: false,
        error: { code: 'SERVER_ERROR', message: error.message || 'Failed to upload resume' },
      });
    }
  },
);

/* ------------------------------------------------------------------ */
/*  POST /api/resumes/:id/reanalyze — Re-analyze an existing resume   */
/* ------------------------------------------------------------------ */
router.post('/:id/reanalyze', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.userId });
    if (!resume) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Resume not found' } });
      return;
    }

    const relativePath = resume.fileUrl.replace(/^\//, '');
    const absolutePath = path.resolve(process.cwd(), relativePath);

    if (!fs.existsSync(absolutePath)) {
      res.status(404).json({
        success: false,
        error: { code: 'FILE_NOT_FOUND', message: 'Resume file is no longer on the server. Please upload again.' },
      });
      return;
    }

    let resumeText = '';
    try {
      resumeText = await extractTextFromFile(absolutePath, resume.fileName);
    } catch (extractErr: any) {
      console.error('[Resume] Re-analyze extraction failed:', extractErr?.message || 'Parser error');
      res.status(400).json({
        success: false,
        error: { code: 'UNREADABLE_FILE', message: "We couldn't read text from this file. Try a text-based PDF or DOCX." },
      });
      return;
    }

    if (!resumeText || resumeText.trim().length < 100) {
      res.status(400).json({
        success: false,
        error: { code: 'UNREADABLE_FILE', message: "We couldn't read text from this file. Try a text-based PDF or DOCX." },
      });
      return;
    }

    const targetRole = req.body.targetRole || req.user?.targetRole || undefined;
    const analysis = await aiService.analyzeResume({ resumeText, targetRole });

    resume.skills = analysis.skills || [];
    resume.missingSkills = analysis.missingSkills || [];
    resume.weakDescriptions = analysis.weakDescriptions || [];
    resume.grammarIssues = analysis.grammarIssues || 0;
    resume.suggestions = analysis.suggestions || [];
    resume.interviewQuestions = analysis.interviewQuestions || [];
    resume.resumeScore = analysis.resumeScore || 0;
    resume.resumeScoreBreakdown = analysis.resumeScoreBreakdown;
    resume.atsScore = analysis.atsScore || 0;
    resume.atsScoreBreakdown = analysis.atsScoreBreakdown;
    resume.scoreMethodology = analysis.scoreMethodology;
    resume.aiAnalysis = analysis;
    await resume.save();

    res.json({
      success: true,
      data: resume,
      message: 'Resume re-analyzed successfully with AI',
    });
  } catch (error: any) {
    console.error('[Resume] Re-analyze error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: error.message || 'Failed to re-analyze resume' },
    });
  }
});

/* ------------------------------------------------------------------ */
/*  GET /api/resumes — List user's resumes (newest first)             */
/* ------------------------------------------------------------------ */
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const resumes = await Resume.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json({ success: true, data: resumes });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Failed to fetch resumes' },
    });
  }
});

/* ------------------------------------------------------------------ */
/*  GET /api/resumes/:id — Single resume detail                       */
/* ------------------------------------------------------------------ */
router.get('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.userId });

    if (!resume) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resume not found' },
      });
      return;
    }

    res.json({ success: true, data: resume });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Failed to fetch resume' },
    });
  }
});

/* ------------------------------------------------------------------ */
/*  DELETE /api/resumes/:id — Delete a resume + its file              */
/* ------------------------------------------------------------------ */
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const resume = await Resume.findOneAndDelete({ _id: req.params.id, userId: req.userId });

    if (!resume) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resume not found' },
      });
      return;
    }

    // Clean up the file from disk (best-effort)
    const filePath = resume.fileUrl.replace(/^\//, '');
    fs.unlink(filePath, () => {});

    res.json({ success: true, message: 'Resume deleted successfully' });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: 'Failed to delete resume' },
    });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/resumes/:id/match-jd — Match resume against a job post  */
/* ------------------------------------------------------------------ */
router.post('/:id/match-jd', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { jobDescription, targetRole } = req.body;

    if (!jobDescription || jobDescription.trim().length < 50) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Target job description must be at least 50 characters long.' },
      });
      return;
    }

    const resume = await Resume.findOne({ _id: req.params.id, userId: req.userId });
    if (!resume) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resume not found' },
      });
      return;
    }

    const filePath = resume.fileUrl.replace(/^\//, '');
    let resumeText = '';
    try {
      if (fs.existsSync(filePath)) {
        resumeText = await extractTextFromFile(filePath, resume.fileName);
      }
    } catch {
      // Best effort extraction
    }

    // Call AI service to evaluate alignment
    const match = await aiService.matchJobDescription({
      resumeText: resumeText || resume.skills.join(', '),
      resumeSkills: resume.skills,
      jobDescription: jobDescription.trim(),
      targetRole: targetRole || req.user?.targetRole,
    });

    // Persist match in resume document
    resume.jobDescriptionMatches = resume.jobDescriptionMatches || [];
    resume.jobDescriptionMatches.unshift({
      ...match,
      analyzedAt: new Date(),
    });
    await resume.save();

    res.json({
      success: true,
      data: match,
      message: 'Job description alignment evaluated successfully',
    });
  } catch (error: any) {
    console.error('[Resume] JD Match error:', error);
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: error.message || 'Failed to match job description' },
    });
  }
});

/* ------------------------------------------------------------------ */
/*  POST /api/resumes/match-jd — Match latest resume against a JD     */
/* ------------------------------------------------------------------ */
router.post('/match-jd', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { jobDescription, targetRole } = req.body;

    if (!jobDescription || jobDescription.trim().length < 50) {
      res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Target job description must be at least 50 characters long.' },
      });
      return;
    }

    const resume = await Resume.findOne({ userId: req.userId }).sort({ createdAt: -1 });
    if (!resume) {
      res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'No resume found. Please upload a resume first.' },
      });
      return;
    }

    const filePath = resume.fileUrl.replace(/^\//, '');
    let resumeText = '';
    try {
      if (fs.existsSync(filePath)) {
        resumeText = await extractTextFromFile(filePath, resume.fileName);
      }
    } catch {
      // Best effort
    }

    const match = await aiService.matchJobDescription({
      resumeText: resumeText || resume.skills.join(', '),
      resumeSkills: resume.skills,
      jobDescription: jobDescription.trim(),
      targetRole: targetRole || req.user?.targetRole,
    });

    resume.jobDescriptionMatches = resume.jobDescriptionMatches || [];
    resume.jobDescriptionMatches.unshift({
      ...match,
      analyzedAt: new Date(),
    });
    await resume.save();

    res.json({
      success: true,
      data: match,
      message: 'Job description alignment evaluated successfully',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: { code: 'SERVER_ERROR', message: error.message || 'Failed to match job description' },
    });
  }
});

/* ------------------------------------------------------------------ */
/*  GET /api/resumes/:id/report — Export structured audit report      */
/* ------------------------------------------------------------------ */
router.get('/:id/report', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, userId: req.userId });
    if (!resume) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Resume not found' } });
      return;
    }

    const rb = resume.resumeScoreBreakdown;
    const ab = resume.atsScoreBreakdown;

    const markdownReport = `# Artem AI Resume Audit Report

**Candidate File:** ${resume.fileName}  
**Analyzed Date:** ${new Date(resume.createdAt).toLocaleDateString()}  
**Overall Holistic Score:** ${resume.resumeScore}/100  
**Heuristic ATS Score:** ${resume.atsScore}/100  

---

## 1. Holistic Score Breakdown (Quality & Impact)
- **Impact & Metrics (35%):** ${rb?.impactAndMetrics?.score ?? 'N/A'}/100 — ${rb?.impactAndMetrics?.feedback ?? ''}
- **Content Relevance (25%):** ${rb?.contentRelevance?.score ?? 'N/A'}/100 — ${rb?.contentRelevance?.feedback ?? ''}
- **Structure & Formatting (20%):** ${rb?.structureAndFormatting?.score ?? 'N/A'}/100 — ${rb?.structureAndFormatting?.feedback ?? ''}
- **Language & Clarity (20%):** ${rb?.languageAndClarity?.score ?? 'N/A'}/100 — ${rb?.languageAndClarity?.feedback ?? ''}

---

## 2. ATS Machine-Readability Breakdown
- **Keyword Match Density (40%):** ${ab?.keywordMatch?.score ?? 'N/A'}/100
- **Standard Section Headers (25%):** ${ab?.sectionStructure?.score ?? 'N/A'}/100
- **Formatting Parsability (20%):** ${ab?.formattingParsability?.score ?? 'N/A'}/100
- **Contact Essentials (15%):** ${ab?.contactAndEssentials?.score ?? 'N/A'}/100

> **Important ATS Notice:** ATS score is an automated heuristic estimation. Hiring platforms configure custom boolean filters; no single metric guarantees machine acceptance.

---

## 3. Extracted Skills & Competencies
${resume.skills.map((s) => `- ${s}`).join('\n')}

---

## 4. High-Priority Missing Skills for Target Roles
${resume.missingSkills.map((s) => `- [ ] ${s}`).join('\n')}

---

## 5. Weak Descriptions & Suggested Improvements
*Note: Always replace bracketed placeholders with your genuine, verified metrics.*

${resume.weakDescriptions
  .map(
    (w, idx) => `### Item ${idx + 1} (${w.section})
- **Issue:** ${w.issue}
- **Verified Template:** \`${w.suggestion}\`
`,
  )
  .join('\n')}

---

## 6. Predicted Interview Questions
${resume.interviewQuestions.map((q, idx) => `${idx + 1}. ${q}`).join('\n')}

---
*Report generated by Artem — AI Interview Preparation Platform*
`;

    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="Artem_Resume_Report_${resume.fileName.replace(/\.[^/.]+$/, '')}.md"`);
    res.send(markdownReport);
  } catch (error: any) {
    res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: error.message || 'Failed to generate report' } });
  }
});

export default router;
