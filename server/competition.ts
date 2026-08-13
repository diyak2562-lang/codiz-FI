export type FinalCodingSubmission = {
  problemId: string;
  language: "C" | "C++" | "Python" | "Java";
  status: "Accepted" | "Wrong Answer" | "Runtime Error";
  points: number;
};

export const FINAL_ROUND_STATUS = "Coding round completed" as const;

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
