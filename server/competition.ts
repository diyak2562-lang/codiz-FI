export type FinalCodingSubmission = {
  problemId: string;
  language: "C" | "C++" | "Python" | "Java";
  status: "Accepted" | "Wrong Answer" | "Runtime Error";
  points: number;
};

export const CODING_ROUND_COMPLETED_STATUS = "Coding round completed" as const;
export const FINAL_COMPETITION_STATUS = "Competition submitted" as const;
export const REOPENED_BY_ADMIN_STATUS = "Reopened by organizer" as const;
export const DISQUALIFIED_BY_ADMIN_STATUS = "Disqualified by organizer" as const;

export function isFinalCompetitionSubmitted(roundStatus: string) {
  return roundStatus === FINAL_COMPETITION_STATUS;
}

export function canReopenCompetitionSubmission(roundStatus: string) {
  return roundStatus === FINAL_COMPETITION_STATUS;
}

export function isDisqualifiedCompetitionStatus(roundStatus: string) {
  return roundStatus === DISQUALIFIED_BY_ADMIN_STATUS;
}

export function buildPublicLeaderboardResponse<T>(isPublished: boolean, entries: T[]) {
  return { isPublished, entries: isPublished ? entries : [] };
}

/**
 * Derives the stored coding totals from the per-problem submission snapshot.
 * The final-record endpoint never trusts aggregate scores sent by the browser.
 */
export function summarizeFinalCodingRound(submissions: FinalCodingSubmission[]) {
  const seenProblemIds = new Set<string>();
  for (const submission of submissions) {
    if (seenProblemIds.has(submission.problemId)) {
      throw new Error("Each coding problem may appear only once in the final submission.");
    }
    seenProblemIds.add(submission.problemId);
  }

  const accepted = submissions.filter(submission => submission.status === "Accepted");
  return {
    solvedProblems: accepted.length,
    submittedProblemCount: submissions.length,
    codingScore: accepted.reduce((total, submission) => total + submission.points, 0),
    submissionSummary: submissions.map(({ problemId, language, status, points }) => ({
      problemId,
      language,
      status,
      points: status === "Accepted" ? points : 0,
    })),
  };
}

/**
 * Applies the event ranking rule consistently in every view: coding points,
 * then MCQ score, then less time used, then the earlier final submission.
 */
export function rankFinalCompetitionResults<
  T extends { codingScore: number | string; mcqScore: number | string; durationSeconds: number | string; submittedAt: Date }
>(results: T[]): T[] {
  return [...results].sort((first, second) => {
    const codingDifference = Number(second.codingScore) - Number(first.codingScore);
    if (codingDifference !== 0) return codingDifference;

    const mcqDifference = Number(second.mcqScore) - Number(first.mcqScore);
    if (mcqDifference !== 0) return mcqDifference;

    const timeDifference = Number(first.durationSeconds) - Number(second.durationSeconds);
    if (timeDifference !== 0) return timeDifference;

    return new Date(first.submittedAt).getTime() - new Date(second.submittedAt).getTime();
  });
}
