export type ParticipantRegistrationInput = {
  participantId: string;
  participantName: string;
  participantEmail: string;
  participantYear: "1st" | "2nd" | "3rd";
};

/** Produces one canonical record for both duplicate detection and organizer display. */
export function normalizeParticipantRegistration(input: ParticipantRegistrationInput): ParticipantRegistrationInput {
  return {
    participantId: input.participantId.trim(),
    participantName: input.participantName.trim().replace(/\s+/g, " "),
    participantEmail: input.participantEmail.trim().toLowerCase(),
    participantYear: input.participantYear,
  };
}
