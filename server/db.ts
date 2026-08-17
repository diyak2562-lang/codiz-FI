import { and, desc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { competitionResults, eventSettings, integrityEvents, InsertCompetitionResult, InsertIntegrityEvent, InsertParticipantRegistration, InsertUser, participantIntegrityStatuses, participantProgresses, participantRegistrations, users } from "../drizzle/schema";
import { ENV } from './_core/env';
import { canReopenCompetitionSubmission, DISQUALIFIED_BY_ADMIN_STATUS, FINAL_COMPETITION_STATUS, rankFinalCompetitionResults, REOPENED_BY_ADMIN_STATUS } from "./competition";

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export type ParticipantRegistrationRecord = Omit<InsertParticipantRegistration, "id" | "registeredAt" | "updatedAt">;

export async function upsertParticipantRegistration(registration: ParticipantRegistrationRecord) {
  const db = await getDb();
  if (!db) throw new Error("The participant registration database is unavailable. Please try again shortly.");

  const participantEmail = registration.participantEmail.toLowerCase();
  await db
    .insert(participantRegistrations)
    .values({ ...registration, participantEmail })
    .onDuplicateKeyUpdate({
      set: {
        participantId: registration.participantId,
        participantName: registration.participantName,
        participantYear: registration.participantYear,
      },
    });

  const records = await db
    .select()
    .from(participantRegistrations)
    .where(eq(participantRegistrations.participantEmail, participantEmail))
    .limit(1);
  return records[0];
}

export async function getParticipantRegistrations() {
  const db = await getDb();
  if (!db) throw new Error("The participant registration database is unavailable. Please try again shortly.");
  return db.select().from(participantRegistrations).orderBy(desc(participantRegistrations.registeredAt));
}

type ParticipantProgressIdentity = {
  participantId: string;
  participantName: string;
  participantEmail: string;
  participantYear: "1st" | "2nd" | "3rd";
};

export async function upsertMcqParticipantProgress(input: ParticipantProgressIdentity & {
  stage: "Not started" | "In progress" | "Completed";
  answered: number;
  total: number;
  score: number;
  accuracy: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("The participant progress database is unavailable. Please try again shortly.");
  const now = new Date();
  const participantEmail = input.participantEmail.toLowerCase();
  await db.insert(participantProgresses).values({
    participantId: input.participantId,
    participantName: input.participantName,
    participantEmail,
    participantYear: input.participantYear,
    mcqStage: input.stage,
    mcqAnswered: input.answered,
    mcqTotal: input.total,
    mcqScore: input.score,
    mcqAccuracy: input.accuracy,
    lastActivityAt: now,
  }).onDuplicateKeyUpdate({
    set: {
      participantId: input.participantId,
      participantName: input.participantName,
      participantYear: input.participantYear,
      mcqStage: input.stage,
      mcqAnswered: input.answered,
      mcqTotal: input.total,
      mcqScore: input.score,
      mcqAccuracy: input.accuracy,
      lastActivityAt: now,
    },
  });
}

export async function upsertCodingParticipantProgress(input: ParticipantProgressIdentity & {
  stage: "Not started" | "In progress" | "Completed" | "Submitted";
  submitted: number;
  solved: number;
  total: number;
}) {
  const db = await getDb();
  if (!db) throw new Error("The participant progress database is unavailable. Please try again shortly.");
  const now = new Date();
  const participantEmail = input.participantEmail.toLowerCase();
  await db.insert(participantProgresses).values({
    participantId: input.participantId,
    participantName: input.participantName,
    participantEmail,
    participantYear: input.participantYear,
    codingStage: input.stage,
    codingSubmitted: input.submitted,
    codingSolved: input.solved,
    codingTotal: input.total,
    lastActivityAt: now,
  }).onDuplicateKeyUpdate({
    set: {
      participantId: input.participantId,
      participantName: input.participantName,
      participantYear: input.participantYear,
      codingStage: input.stage,
      codingSubmitted: input.submitted,
      codingSolved: input.solved,
      codingTotal: input.total,
      lastActivityAt: now,
    },
  });
}

export async function getOrganizerParticipantTrackingRoster() {
  const db = await getDb();
  if (!db) throw new Error("The participant tracking database is unavailable. Please try again shortly.");

  const [registrations, progressRows, integrityRows, integrityStatusRows, results] = await Promise.all([
    db.select().from(participantRegistrations).orderBy(desc(participantRegistrations.registeredAt)),
    db.select().from(participantProgresses),
    db.select().from(integrityEvents).orderBy(desc(integrityEvents.recordedAt)),
    db.select().from(participantIntegrityStatuses),
    db.select().from(competitionResults),
  ]);

  const progressByEmail = new Map(progressRows.map((row) => [row.participantEmail, row]));
  const statusByEmail = new Map(integrityStatusRows.map((row) => [row.participantEmail, row]));
  const resultByEmail = new Map(results.map((row) => [row.participantEmail, row]));
  const eventsByEmail = new Map<string, typeof integrityRows>();
  for (const event of integrityRows) {
    const events = eventsByEmail.get(event.participantEmail) ?? [];
    events.push(event);
    eventsByEmail.set(event.participantEmail, events);
  }

  return registrations.map((registration) => {
    const progress = progressByEmail.get(registration.participantEmail);
    const result = resultByEmail.get(registration.participantEmail);
    const events = eventsByEmail.get(registration.participantEmail) ?? [];
    const status = statusByEmail.get(registration.participantEmail);
    return {
      ...registration,
      mcqStage: progress?.mcqStage ?? (result ? "Completed" : "Not started"),
      mcqAnswered: progress?.mcqAnswered ?? (result ? 20 : 0),
      mcqTotal: progress?.mcqTotal ?? 20,
      mcqScore: progress?.mcqScore ?? result?.mcqScore ?? 0,
      mcqAccuracy: progress?.mcqAccuracy ?? result?.mcqAccuracy ?? 0,
      codingStage: progress?.codingStage ?? (result?.roundStatus === FINAL_COMPETITION_STATUS ? "Submitted" : result ? "Completed" : "Not started"),
      codingSubmitted: progress?.codingSubmitted ?? result?.submittedProblemCount ?? 0,
      codingSolved: progress?.codingSolved ?? result?.solvedProblems ?? 0,
      codingTotal: progress?.codingTotal ?? result?.totalProblems ?? 6,
      integrityEventCount: events.length,
      latestIntegrityEvent: events[0] ? { eventType: events[0].eventType, round: events[0].round, recordedAt: events[0].recordedAt } : null,
      isDisqualified: status?.isDisqualified ?? false,
      lastActivityAt: progress?.lastActivityAt ?? result?.updatedAt ?? registration.updatedAt,
    };
  });
}

export type FinalResultRecord = Omit<InsertCompetitionResult, "id" | "createdAt" | "updatedAt" | "submittedAt">;

export async function upsertFinalCompetitionResult(result: FinalResultRecord) {
  const db = await getDb();
  if (!db) {
    throw new Error("The results database is unavailable. Please try again shortly.");
  }

  const submittedAt = new Date();
  await db.insert(competitionResults).values({ ...result, submittedAt }).onDuplicateKeyUpdate({
    set: {
      participantId: result.participantId,
      participantName: result.participantName,
      participantYear: result.participantYear,
      mcqScore: result.mcqScore,
      mcqAccuracy: result.mcqAccuracy,
      codingScore: result.codingScore,
      solvedProblems: result.solvedProblems,
      submittedProblemCount: result.submittedProblemCount,
      totalProblems: result.totalProblems,
      durationSeconds: result.durationSeconds,
      roundStatus: result.roundStatus,
      submissionSummary: result.submissionSummary,
      submittedAt,
    },
  });
}

export async function getFinalCompetitionResults() {
  const db = await getDb();
  if (!db) {
    throw new Error("The results database is unavailable. Please try again shortly.");
  }

  const results = await db.select().from(competitionResults);
  return rankFinalCompetitionResults(results);
}

export async function getCompetitionResultByEmail(participantEmail: string) {
  const db = await getDb();
  if (!db) {
    throw new Error("The results database is unavailable. Please try again shortly.");
  }

  const records = await db
    .select()
    .from(competitionResults)
    .where(eq(competitionResults.participantEmail, participantEmail.toLowerCase()))
    .limit(1);

  return records[0];
}

export type IntegrityParticipantIdentity = {
  participantId: string;
  participantName: string;
  participantEmail: string;
};

export type IntegrityEventRecord = Omit<InsertIntegrityEvent, "id" | "recordedAt">;

export async function recordIntegrityEvent(event: IntegrityEventRecord) {
  const db = await getDb();
  if (!db) throw new Error("The integrity database is unavailable. Please try again shortly.");

  const participantEmail = event.participantEmail.toLowerCase();
  await db.insert(integrityEvents).values({ ...event, participantEmail });
  return getIntegrityStatusForParticipant(participantEmail);
}

export async function getIntegrityStatusForParticipant(participantEmail: string) {
  const db = await getDb();
  if (!db) throw new Error("The integrity database is unavailable. Please try again shortly.");

  const records = await db
    .select()
    .from(participantIntegrityStatuses)
    .where(eq(participantIntegrityStatuses.participantEmail, participantEmail.toLowerCase()))
    .limit(1);

  return records[0] ?? null;
}

export async function getIntegrityReview() {
  const db = await getDb();
  if (!db) throw new Error("The integrity database is unavailable. Please try again shortly.");

  const [events, statuses] = await Promise.all([
    db.select().from(integrityEvents).orderBy(desc(integrityEvents.recordedAt)),
    db.select().from(participantIntegrityStatuses),
  ]);

  const reviews = new Map<string, {
    participantId: string;
    participantName: string;
    participantEmail: string;
    isDisqualified: boolean;
    disqualificationReason: string | null;
    disqualifiedAt: Date | null;
    reinstatedAt: Date | null;
    events: typeof events;
  }>();

  for (const status of statuses) {
    reviews.set(status.participantEmail, {
      participantId: status.participantId,
      participantName: status.participantName,
      participantEmail: status.participantEmail,
      isDisqualified: status.isDisqualified,
      disqualificationReason: status.disqualificationReason,
      disqualifiedAt: status.disqualifiedAt,
      reinstatedAt: status.reinstatedAt,
      events: [],
    });
  }

  for (const event of events) {
    const key = event.participantEmail;
    const review = reviews.get(key) ?? {
      participantId: event.participantId,
      participantName: event.participantName,
      participantEmail: event.participantEmail,
      isDisqualified: false,
      disqualificationReason: null,
      disqualifiedAt: null,
      reinstatedAt: null,
      events: [],
    };
    review.events.push(event);
    reviews.set(key, review);
  }

  return Array.from(reviews.values()).sort((first, second) => {
    if (first.isDisqualified !== second.isDisqualified) return first.isDisqualified ? -1 : 1;
    return (second.events[0]?.recordedAt?.getTime() ?? 0) - (first.events[0]?.recordedAt?.getTime() ?? 0);
  });
}

export async function disqualifyParticipantForIntegrity(participant: IntegrityParticipantIdentity, reason?: string) {
  const db = await getDb();
  if (!db) throw new Error("The integrity database is unavailable. Please try again shortly.");

  const participantEmail = participant.participantEmail.toLowerCase();
  const now = new Date();
  await db
    .insert(participantIntegrityStatuses)
    .values({
      ...participant,
      participantEmail,
      isDisqualified: true,
      disqualificationReason: reason?.trim() || "Organizer review",
      disqualifiedAt: now,
      reinstatedAt: null,
    })
    .onDuplicateKeyUpdate({
      set: {
        participantId: participant.participantId,
        participantName: participant.participantName,
        isDisqualified: true,
        disqualificationReason: reason?.trim() || "Organizer review",
        disqualifiedAt: now,
        reinstatedAt: null,
      },
    });

  await db
    .update(competitionResults)
    .set({ roundStatus: DISQUALIFIED_BY_ADMIN_STATUS })
    .where(eq(competitionResults.participantEmail, participantEmail));

  return getIntegrityStatusForParticipant(participantEmail);
}

export async function reinstateParticipantForIntegrity(participant: IntegrityParticipantIdentity) {
  const db = await getDb();
  if (!db) throw new Error("The integrity database is unavailable. Please try again shortly.");

  const participantEmail = participant.participantEmail.toLowerCase();
  const now = new Date();
  await db
    .insert(participantIntegrityStatuses)
    .values({
      ...participant,
      participantEmail,
      isDisqualified: false,
      reinstatedAt: now,
    })
    .onDuplicateKeyUpdate({
      set: {
        participantId: participant.participantId,
        participantName: participant.participantName,
        isDisqualified: false,
        disqualificationReason: null,
        reinstatedAt: now,
      },
    });

  await db
    .update(competitionResults)
    .set({ roundStatus: REOPENED_BY_ADMIN_STATUS })
    .where(and(
      eq(competitionResults.participantEmail, participantEmail),
      eq(competitionResults.roundStatus, DISQUALIFIED_BY_ADMIN_STATUS),
    ));

  return getIntegrityStatusForParticipant(participantEmail);
}

export async function reopenCompetitionResult(resultId: number) {
  const db = await getDb();
  if (!db) {
    throw new Error("The results database is unavailable. Please try again shortly.");
  }

  const records = await db.select().from(competitionResults).where(eq(competitionResults.id, resultId)).limit(1);
  const result = records[0];
  if (!result) return null;
  if (!canReopenCompetitionSubmission(result.roundStatus)) return result;

  await db
    .update(competitionResults)
    .set({ roundStatus: REOPENED_BY_ADMIN_STATUS })
    .where(eq(competitionResults.id, resultId));

  return { ...result, roundStatus: REOPENED_BY_ADMIN_STATUS };
}

/** Returns the public-safe shape used by the participant leaderboard. */
export async function getPublicCompetitionLeaderboard() {
  const results = await getFinalCompetitionResults();
  return results
    .filter(result => result.roundStatus === FINAL_COMPETITION_STATUS)
    .map((result, index) => ({
      rank: index + 1,
      participantName: result.participantName,
      mcqScore: result.mcqScore,
      codingScore: result.codingScore,
      roundStatus: result.roundStatus,
    }));
}

export async function getEventSettings() {
  const db = await getDb();
  if (!db) {
    throw new Error("The settings database is unavailable. Please try again shortly.");
  }

  const settings = await db.select().from(eventSettings).where(eq(eventSettings.id, 1)).limit(1);
  return settings[0] ?? { id: 1, publicLeaderboardPublished: false, updatedAt: new Date(0) };
}

export async function setPublicLeaderboardPublished(publicLeaderboardPublished: boolean) {
  const db = await getDb();
  if (!db) {
    throw new Error("The settings database is unavailable. Please try again shortly.");
  }

  await db
    .insert(eventSettings)
    .values({ id: 1, publicLeaderboardPublished })
    .onDuplicateKeyUpdate({ set: { publicLeaderboardPublished } });

  return getEventSettings();
}
