import { Interview, Progress } from '../models/index.js';

/**
 * Sanitizes existing interview and progress records in the database:
 * 1. Identifies sessions ended early (fewer than 2 questions answered) and marks them 'incomplete' or 'abandoned'.
 * 2. Ensures zero-answered sessions never retain a nonzero or 1% score.
 * 3. Removes or cleans corrupted Progress records generated from abandoned sessions.
 */
export async function sanitizeExistingInterviews(): Promise<{ updatedInterviews: number; cleanedProgress: number }> {
  try {
    let updatedInterviews = 0;
    let cleanedProgress = 0;

    // Find all interviews that may have invalid status or scores
    const candidateInterviews = await Interview.find({
      $or: [
        { status: 'completed', score: { $lte: 1 } },
        { status: 'active', createdAt: { $lt: new Date(Date.now() - 2 * 3600000) } },
        { status: { $exists: false } },
      ],
    });

    for (const inv of candidateInterviews) {
      const answersCount = (inv.answers || []).filter(
        (a: any) => a.answer && typeof a.answer === 'string' && a.answer.trim().length > 0
      ).length;

      const candidateTurns = (inv.transcript || []).filter(
        (t: any) => t.speaker === 'candidate' && t.text && t.text.trim().length > 0
      ).length;

      const answeredCount = Math.max(answersCount, candidateTurns);

      let targetStatus: 'completed' | 'incomplete' | 'abandoned';
      let targetScore = typeof inv.score === 'number' ? inv.score : 0;

      if (answeredCount === 0) {
        targetStatus = 'abandoned';
        targetScore = 0;
      } else if (answeredCount < 2) {
        targetStatus = 'incomplete';
        targetScore = 0;
      } else {
        targetStatus = 'completed';
        if (targetScore <= 1) {
          targetScore = 0;
        }
      }

      if (inv.status !== targetStatus || inv.score !== targetScore) {
        inv.status = targetStatus;
        inv.score = targetScore;
        await inv.save();
        updatedInterviews++;
      }
    }

    // Clean up corrupted topic progress records (e.g. 1 question attempted with 0 or 1 score from voice sessions ended early)
    const corruptedProgress = await Progress.find({
      questionsAttempted: { $lte: 1 },
      averageScore: { $lte: 1 },
    });

    for (const prog of corruptedProgress) {
      await Progress.deleteOne({ _id: prog._id });
      cleanedProgress++;
    }

    if (updatedInterviews > 0 || cleanedProgress > 0) {
      console.log(`[Data Sanitizer] Sanitized ${updatedInterviews} interview(s) and cleaned ${cleanedProgress} corrupted progress record(s).`);
    }

    return { updatedInterviews, cleanedProgress };
  } catch (error) {
    console.error('[Data Sanitizer] Error sanitizing existing interviews:', error);
    return { updatedInterviews: 0, cleanedProgress: 0 };
  }
}

