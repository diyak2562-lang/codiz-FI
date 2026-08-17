export type ProgressSubmission = { status: "Accepted" | "Wrong Answer" | "Runtime Error" };

export function summarizeLiveCodingProgress(submissions: ProgressSubmission[]) {
  return {
    submitted: submissions.length,
    solved: submissions.filter((submission) => submission.status === "Accepted").length,
  };
}
