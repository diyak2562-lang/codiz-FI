import { boolean, int, json, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Event-facing participant registrations. These are independent of Manus OAuth
 * accounts because participants currently sign up with the Codiz event form.
 */
export const participantRegistrations = mysqlTable("participantRegistrations", {
  id: int("id").autoincrement().primaryKey(),
  participantId: varchar("participantId", { length: 96 }).notNull().unique(),
  participantName: varchar("participantName", { length: 160 }).notNull(),
  participantEmail: varchar("participantEmail", { length: 320 }).notNull().unique(),
  participantYear: mysqlEnum("participantYear", ["1st", "2nd", "3rd"]).notNull(),
  registeredAt: timestamp("registeredAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ParticipantRegistration = typeof participantRegistrations.$inferSelect;
export type InsertParticipantRegistration = typeof participantRegistrations.$inferInsert;

/** Live round milestones that let organizers follow registered participants before final submission. */
export const participantProgresses = mysqlTable("participantProgresses", {
  id: int("id").autoincrement().primaryKey(),
  participantId: varchar("participantId", { length: 96 }).notNull().unique(),
  participantName: varchar("participantName", { length: 160 }).notNull(),
  participantEmail: varchar("participantEmail", { length: 320 }).notNull().unique(),
  participantYear: mysqlEnum("participantYear", ["1st", "2nd", "3rd"]).notNull(),
  mcqStage: mysqlEnum("mcqStage", ["Not started", "In progress", "Completed"]).notNull().default("Not started"),
  mcqAnswered: int("mcqAnswered").notNull().default(0),
  mcqTotal: int("mcqTotal").notNull().default(20),
  mcqScore: int("mcqScore").notNull().default(0),
  mcqAccuracy: int("mcqAccuracy").notNull().default(0),
  codingStage: mysqlEnum("codingStage", ["Not started", "In progress", "Completed", "Submitted"]).notNull().default("Not started"),
  codingSubmitted: int("codingSubmitted").notNull().default(0),
  codingSolved: int("codingSolved").notNull().default(0),
  codingTotal: int("codingTotal").notNull().default(6),
  lastActivityAt: timestamp("lastActivityAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ParticipantProgress = typeof participantProgresses.$inferSelect;
export type InsertParticipantProgress = typeof participantProgresses.$inferInsert;

export const competitionResults = mysqlTable("competitionResults", {
  id: int("id").autoincrement().primaryKey(),
  participantId: varchar("participantId", { length: 96 }).notNull(),
  participantName: varchar("participantName", { length: 160 }).notNull(),
  participantEmail: varchar("participantEmail", { length: 320 }).notNull().unique(),
  participantYear: mysqlEnum("participantYear", ["1st", "2nd", "3rd"]).notNull(),
  mcqScore: int("mcqScore").notNull().default(0),
  mcqAccuracy: int("mcqAccuracy").notNull().default(0),
  codingScore: int("codingScore").notNull().default(0),
  solvedProblems: int("solvedProblems").notNull().default(0),
  submittedProblemCount: int("submittedProblemCount").notNull().default(0),
  totalProblems: int("totalProblems").notNull().default(6),
  durationSeconds: int("durationSeconds").notNull().default(0),
  roundStatus: varchar("roundStatus", { length: 64 }).notNull(),
  submissionSummary: json("submissionSummary")
    .$type<Array<{ problemId: string; language: string; status: string; points: number }>>()
    .notNull(),
  submittedAt: timestamp("submittedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type CompetitionResult = typeof competitionResults.$inferSelect;
export type InsertCompetitionResult = typeof competitionResults.$inferInsert;

/** Participant-originated integrity signals recorded during active competition rounds. */
export const integrityEvents = mysqlTable("integrityEvents", {
  id: int("id").autoincrement().primaryKey(),
  participantId: varchar("participantId", { length: 96 }).notNull(),
  participantName: varchar("participantName", { length: 160 }).notNull(),
  participantEmail: varchar("participantEmail", { length: 320 }).notNull(),
  round: mysqlEnum("round", ["MCQ", "Coding"]).notNull(),
  eventType: mysqlEnum("eventType", [
    "tab_hidden",
    "window_blur",
    "fullscreen_exit",
    "copy_blocked",
    "cut_blocked",
    "paste_blocked",
    "selection_blocked",
    "context_menu_blocked",
  ]).notNull(),
  recordedAt: timestamp("recordedAt").defaultNow().notNull(),
});

export type IntegrityEvent = typeof integrityEvents.$inferSelect;
export type InsertIntegrityEvent = typeof integrityEvents.$inferInsert;

/** Organizer-controlled access status that applies before or after a final result exists. */
export const participantIntegrityStatuses = mysqlTable("participantIntegrityStatuses", {
  id: int("id").autoincrement().primaryKey(),
  participantId: varchar("participantId", { length: 96 }).notNull(),
  participantName: varchar("participantName", { length: 160 }).notNull(),
  participantEmail: varchar("participantEmail", { length: 320 }).notNull().unique(),
  isDisqualified: boolean("isDisqualified").notNull().default(false),
  disqualificationReason: text("disqualificationReason"),
  disqualifiedAt: timestamp("disqualifiedAt"),
  reinstatedAt: timestamp("reinstatedAt"),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type ParticipantIntegrityStatus = typeof participantIntegrityStatuses.$inferSelect;

/** A singleton record for organizer-controlled event visibility settings. */
export const eventSettings = mysqlTable("eventSettings", {
  id: int("id").primaryKey().default(1),
  publicLeaderboardPublished: boolean("publicLeaderboardPublished").notNull().default(false),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EventSettings = typeof eventSettings.$inferSelect;
