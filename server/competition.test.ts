import { describe, expect, it } from "vitest";
import { buildPublicLeaderboardResponse, canReopenCompetitionSubmission, CODING_ROUND_COMPLETED_STATUS, DISQUALIFIED_BY_ADMIN_STATUS, FINAL_COMPETITION_STATUS, isDisqualifiedCompetitionStatus, isFinalCompetitionSubmitted, rankFinalCompetitionResults, summarizeFinalCodingRound } from "./competition";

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

  it("creates a valid result from one submitted coding problem", () => {
    const summary = summarizeFinalCodingRound([
      { problemId: "easy-1", language: "Python", status: "Accepted", points: 10 },
    ]);

    expect(summary).toMatchObject({ solvedProblems: 1, submittedProblemCount: 1, codingScore: 10 });
  });

  it("rejects a duplicate problem in one final submission", () => {
    expect(() => summarizeFinalCodingRound([
      { problemId: "easy-1", language: "Python", status: "Accepted", points: 10 },
      { problemId: "easy-1", language: "Python", status: "Accepted", points: 10 },
    ])).toThrow("only once");
  });

  it("ranks results by coding score, then MCQ score, then faster completion", () => {
    const ranked = rankFinalCompetitionResults([
      { id: "second", codingScore: 30, mcqScore: 18, durationSeconds: 900, submittedAt: new Date("2026-08-13T10:03:00Z") },
      { id: "first", codingScore: 40, mcqScore: 12, durationSeconds: 1200, submittedAt: new Date("2026-08-13T10:04:00Z") },
      { id: "third", codingScore: 30, mcqScore: 18, durationSeconds: 1200, submittedAt: new Date("2026-08-13T10:01:00Z") },
    ]);

    expect(ranked.map(result => result.id)).toEqual(["first", "second", "third"]);
  });

  it("recognizes only an explicit whole-competition submission as final", () => {
    expect(isFinalCompetitionSubmitted(CODING_ROUND_COMPLETED_STATUS)).toBe(false);
    expect(isFinalCompetitionSubmitted(FINAL_COMPETITION_STATUS)).toBe(true);
  });

  it("allows the organizer to reopen only a locked final submission", () => {
    expect(canReopenCompetitionSubmission(CODING_ROUND_COMPLETED_STATUS)).toBe(false);
    expect(canReopenCompetitionSubmission(FINAL_COMPETITION_STATUS)).toBe(true);
  });

  it("recognizes an organizer disqualification as a distinct competition status", () => {
    expect(isDisqualifiedCompetitionStatus(DISQUALIFIED_BY_ADMIN_STATUS)).toBe(true);
    expect(isDisqualifiedCompetitionStatus(FINAL_COMPETITION_STATUS)).toBe(false);
  });

  it("removes all entries from the participant response when rankings are unpublished", () => {
    const response = buildPublicLeaderboardResponse(false, [{ participantName: "Hidden entrant" }]);
    expect(response).toEqual({ isPublished: false, entries: [] });
  });
});
