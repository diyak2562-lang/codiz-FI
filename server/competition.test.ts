import { describe, expect, it } from "vitest";
import { summarizeFinalCodingRound } from "./competition";

describe("summarizeFinalCodingRound", () => {
  it("counts only accepted solutions and stores zero points for failed attempts", () => {
    const summary = summarizeFinalCodingRound([
      { problemId: "easy-1", language: "Python", status: "Accepted", points: 10 },
      { problemId: "medium-1", language: "C++", status: "Wrong Answer", points: 20 },
      { problemId: "hard-1", language: "Java", status: "Runtime Error", points: 30 },
    ]);

    expect(summary).toMatchObject({ solvedProblems: 1, submittedProblemCount: 3, codingScore: 10 });
    expect(summary.submissionSummary[1].points).toBe(0);
    expect(summary.submissionSummary[2].points).toBe(0);
  });

  it("rejects a duplicate problem in one final submission", () => {
    expect(() => summarizeFinalCodingRound([
      { problemId: "easy-1", language: "Python", status: "Accepted", points: 10 },
      { problemId: "easy-1", language: "Python", status: "Accepted", points: 10 },
    ])).toThrow("only once");
  });
});
