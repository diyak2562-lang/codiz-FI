import { describe, expect, it } from "vitest";
import { summarizeLiveCodingProgress } from "./participantProgress";

describe("summarizeLiveCodingProgress", () => {
  it("reports submitted and accepted coding problems independently", () => {
    expect(summarizeLiveCodingProgress([
      { status: "Accepted" },
      { status: "Wrong Answer" },
      { status: "Runtime Error" },
    ])).toEqual({ submitted: 3, solved: 1 });
  });
});
