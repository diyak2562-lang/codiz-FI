import { describe, expect, it } from "vitest";
import { normalizeParticipantRegistration } from "./registration";

describe("participant registration normalization", () => {
  it("normalizes email, identifier, and display-name whitespace for the organizer roster", () => {
    expect(normalizeParticipantRegistration({
      participantId: "  codiz_123  ",
      participantName: "  Diya   K  ",
      participantEmail: "  DIYA@College.edu ",
      participantYear: "2nd",
    })).toEqual({
      participantId: "codiz_123",
      participantName: "Diya K",
      participantEmail: "diya@college.edu",
      participantYear: "2nd",
    });
  });
});
