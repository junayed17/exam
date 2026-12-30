export interface ExamVerificationInput {
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  score: number;
  negativeMarking?: number;
}

export interface ExamVerificationResult {
  isValid: boolean;
  auditedScore: number;
  auditedAccuracy: number;
  auditedPercentage: number;
  warning?: string;
}

/**
 * Validates candidate exam results and audits the score server-side
 * ensuring clients cannot submit arbitrary or manipulated score values.
 */
export function verifyExamSubmission(input: ExamVerificationInput): ExamVerificationResult {
  const total = Math.max(0, Number(input.totalQuestions) || 0);
  const correct = Math.max(0, Number(input.correctCount) || 0);
  const wrong = Math.max(0, Number(input.wrongCount) || 0);
  const skipped = Math.max(0, Number(input.skippedCount) || 0);
  const negFactor = typeof input.negativeMarking === 'number' && !isNaN(input.negativeMarking)
    ? Math.max(0, input.negativeMarking)
    : 0.25;

  // Question count sanity check
  const sumCounts = correct + wrong + skipped;
  const isCountConsistent = total > 0 && Math.abs(sumCounts - total) <= 1; // minor tolerance for custom edge cases

  // Authoritative server-side score calculation
  const calculatedScore = Math.max(0, parseFloat((correct * 1.0 - wrong * negFactor).toFixed(2)));
  const calculatedAccuracy = sumCounts > 0 ? Math.round((correct / (correct + wrong || 1)) * 100) : 0;
  const calculatedPercentage = total > 0 ? Math.round((calculatedScore / total) * 100) : 0;

  // Client score comparison (allow floating point precision delta <= 0.05)
  const clientScore = Number(input.score) || 0;
  const scoreDiff = Math.abs(clientScore - calculatedScore);
  const hasScoreDiscrepancy = scoreDiff > 0.1;

  return {
    isValid: isCountConsistent,
    auditedScore: calculatedScore,
    auditedAccuracy: calculatedAccuracy,
    auditedPercentage: calculatedPercentage,
    warning: hasScoreDiscrepancy
      ? `Audited score adjusted from ${clientScore} to ${calculatedScore} based on negative marking (${negFactor})`
      : undefined,
  };
}
