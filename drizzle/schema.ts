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

/** A singleton record for organizer-controlled event visibility settings. */
export const eventSettings = mysqlTable("eventSettings", {
  id: int("id").primaryKey().default(1),
  publicLeaderboardPublished: boolean("publicLeaderboardPublished").notNull().default(false),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type EventSettings = typeof eventSettings.$inferSelect;
