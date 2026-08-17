import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { disqualifyParticipantForIntegrity, getCompetitionResultByEmail, getEventSettings, getFinalCompetitionResults, getIntegrityReview, getIntegrityStatusForParticipant, getOrganizerParticipantTrackingRoster, getParticipantRegistrations, getPublicCompetitionLeaderboard, recordIntegrityEvent, reinstateParticipantForIntegrity, reopenCompetitionResult, setPublicLeaderboardPublished, upsertCodingParticipantProgress, upsertFinalCompetitionResult, upsertMcqParticipantProgress, upsertParticipantRegistration } from "./db";
import { buildPublicLeaderboardResponse, CODING_ROUND_COMPLETED_STATUS, DISQUALIFIED_BY_ADMIN_STATUS, FINAL_COMPETITION_STATUS, isFinalCompetitionSubmitted, REOPENED_BY_ADMIN_STATUS, summarizeFinalCodingRound } from "./competition";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";
import { normalizeParticipantRegistration } from "./registration";
import { summarizeLiveCodingProgress } from "./participantProgress";

const finalCodingSubmissionSchema = z.object({
  problemId: z.string().trim().min(1).max(96),
  language: z.enum(["C", "C++", "Python", "Java"]),
  status: z.enum(["Accepted", "Wrong Answer", "Runtime Error"]),
  points: z.number().int().min(0).max(100),
});

const finalCompetitionResultSchema = z.object({
  participantId: z.string().trim().min(1).max(96),
  participantName: z.string().trim().min(1).max(160),
  participantEmail: z.string().trim().email().max(320),
  participantYear: z.enum(["1st", "2nd", "3rd"]),
  mcqScore: z.number().int().min(0).max(100),
  mcqAccuracy: z.number().int().min(0).max(100),
  durationSeconds: z.number().int().min(0).max(3600),
  submissions: z.array(finalCodingSubmissionSchema).max(6),
});

const integrityParticipantSchema = z.object({
  participantId: z.string().trim().min(1).max(96),
  participantName: z.string().trim().min(1).max(160),
  participantEmail: z.string().trim().email().max(320),
});

const participantRegistrationSchema = z.object({
  participantId: z.string().trim().min(1).max(96),
  participantName: z.string().trim().min(1).max(160),
  participantEmail: z.string().trim().email().max(320),
  participantYear: z.enum(["1st", "2nd", "3rd"]),
});

const integrityEventSchema = integrityParticipantSchema.extend({
  round: z.enum(["MCQ", "Coding"]),
  eventType: z.enum([
    "tab_hidden",
    "window_blur",
    "fullscreen_exit",
    "copy_blocked",
    "cut_blocked",
    "paste_blocked",
    "selection_blocked",
    "context_menu_blocked",
  ]),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  registration: router({
    registerParticipant: publicProcedure.input(participantRegistrationSchema).mutation(async ({ input }) => {
      return upsertParticipantRegistration(normalizeParticipantRegistration(input));
    }),
    listParticipants: adminProcedure.query(async () => getParticipantRegistrations()),
    listParticipantTracking: adminProcedure.query(async () => getOrganizerParticipantTrackingRoster()),
  }),
  competition: router({
    reportMcqProgress: publicProcedure.input(participantRegistrationSchema.extend({
      stage: z.enum(["Not started", "In progress", "Completed"]),
      answered: z.number().int().min(0).max(20),
      total: z.number().int().min(1).max(20),
      score: z.number().int().min(0).max(100),
      accuracy: z.number().int().min(0).max(100),
    })).mutation(async ({ input }) => {
      await upsertMcqParticipantProgress(input);
      return { success: true } as const;
    }),
    reportCodingProgress: publicProcedure.input(participantRegistrationSchema.extend({
      stage: z.enum(["Not started", "In progress", "Completed", "Submitted"]),
      submitted: z.number().int().min(0).max(6),
      solved: z.number().int().min(0).max(6),
      total: z.number().int().min(1).max(6),
    })).mutation(async ({ input }) => {
      await upsertCodingParticipantProgress(input);
      return { success: true } as const;
    }),
    completeCodingRound: publicProcedure.input(finalCompetitionResultSchema).mutation(async ({ input }) => {
      const email = input.participantEmail.toLowerCase();
      const integrityStatus = await getIntegrityStatusForParticipant(email);
      if (integrityStatus?.isDisqualified) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Your competition access has been paused by the organizer." });
      }
      const existing = await getCompetitionResultByEmail(email);
      if (existing && isFinalCompetitionSubmitted(existing.roundStatus)) {
        throw new TRPCError({ code: "CONFLICT", message: "This competition result has already been finally submitted and is locked." });
      }

      const summary = summarizeFinalCodingRound(input.submissions);
      await upsertFinalCompetitionResult({
        participantId: input.participantId,
        participantName: input.participantName,
        participantEmail: email,
        participantYear: input.participantYear,
        mcqScore: input.mcqScore,
        mcqAccuracy: input.mcqAccuracy,
        durationSeconds: input.durationSeconds,
        totalProblems: 6,
        roundStatus: CODING_ROUND_COMPLETED_STATUS,
        ...summary,
      });
      await upsertCodingParticipantProgress({
        participantId: input.participantId,
        participantName: input.participantName,
        participantEmail: email,
        participantYear: input.participantYear,
        stage: "Completed",
        total: 6,
        ...summarizeLiveCodingProgress(input.submissions),
      });
      return { success: true, ...summary } as const;
    }),
    submitFinal: publicProcedure.input(finalCompetitionResultSchema).mutation(async ({ input }) => {
      const email = input.participantEmail.toLowerCase();
      const integrityStatus = await getIntegrityStatusForParticipant(email);
      if (integrityStatus?.isDisqualified) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Your competition access has been paused by the organizer." });
      }
      const existing = await getCompetitionResultByEmail(email);
      if (existing && (existing.participantId !== input.participantId || isFinalCompetitionSubmitted(existing.roundStatus))) {
        throw new TRPCError({ code: "CONFLICT", message: "This competition result is already locked or does not match the active participant." });
      }

      const summary = summarizeFinalCodingRound(input.submissions);
      await upsertFinalCompetitionResult({
        participantId: input.participantId,
        participantName: input.participantName,
        participantEmail: email,
        participantYear: input.participantYear,
        mcqScore: input.mcqScore,
        mcqAccuracy: input.mcqAccuracy,
        durationSeconds: input.durationSeconds,
        totalProblems: 6,
        roundStatus: FINAL_COMPETITION_STATUS,
        ...summary,
      });
      await upsertMcqParticipantProgress({
        participantId: input.participantId,
        participantName: input.participantName,
        participantEmail: email,
        participantYear: input.participantYear,
        stage: "Completed",
        answered: 20,
        total: 20,
        score: input.mcqScore,
        accuracy: input.mcqAccuracy,
      });
      await upsertCodingParticipantProgress({
        participantId: input.participantId,
        participantName: input.participantName,
        participantEmail: email,
        participantYear: input.participantYear,
        stage: "Submitted",
        total: 6,
        ...summarizeLiveCodingProgress(input.submissions),
      });
      return { success: true, ...summary } as const;
    }),
    getSubmissionState: publicProcedure.input(z.object({
      participantId: z.string().trim().min(1).max(96),
      participantEmail: z.string().trim().email().max(320),
    })).query(async ({ input }) => {
      const integrityStatus = await getIntegrityStatusForParticipant(input.participantEmail.toLowerCase());
      if (integrityStatus?.isDisqualified) return { roundStatus: DISQUALIFIED_BY_ADMIN_STATUS };
      const result = await getCompetitionResultByEmail(input.participantEmail.toLowerCase());
      if (!result || result.participantId !== input.participantId) return { roundStatus: null };
      return { roundStatus: result.roundStatus };
    }),
    reportIntegrityEvent: publicProcedure.input(integrityEventSchema).mutation(async ({ input }) => {
      const status = await recordIntegrityEvent({ ...input, participantEmail: input.participantEmail.toLowerCase() });
      return { isDisqualified: status?.isDisqualified ?? false };
    }),
    getIntegrityStatus: publicProcedure.input(integrityParticipantSchema.pick({ participantId: true, participantEmail: true })).query(async ({ input }) => {
      const status = await getIntegrityStatusForParticipant(input.participantEmail.toLowerCase());
      if (status && status.participantId !== input.participantId) return { isDisqualified: false };
      return {
        isDisqualified: status?.isDisqualified ?? false,
        disqualificationReason: status?.disqualificationReason ?? null,
        reinstatedAt: status?.reinstatedAt ?? null,
      };
    }),
    listIntegrityReview: adminProcedure.query(async () => getIntegrityReview()),
    disqualifyParticipant: adminProcedure.input(integrityParticipantSchema.extend({ reason: z.string().trim().max(500).optional() })).mutation(async ({ input }) => {
      return disqualifyParticipantForIntegrity(input, input.reason);
    }),
    reinstateParticipant: adminProcedure.input(integrityParticipantSchema).mutation(async ({ input }) => {
      return reinstateParticipantForIntegrity(input);
    }),
    reopenFinalSubmission: adminProcedure.input(z.object({ resultId: z.number().int().positive() })).mutation(async ({ input }) => {
      const result = await reopenCompetitionResult(input.resultId);
      if (!result) throw new TRPCError({ code: "NOT_FOUND", message: "The participant result was not found." });
      if (result.roundStatus !== REOPENED_BY_ADMIN_STATUS) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Only a locked competition submission can be reopened." });
      }
      return result;
    }),
    getLeaderboardSettings: adminProcedure.query(async () => getEventSettings()),
    setLeaderboardPublished: adminProcedure.input(z.object({ isPublished: z.boolean() })).mutation(async ({ input }) => setPublicLeaderboardPublished(input.isPublished)),
    listPublicLeaderboard: publicProcedure.query(async () => {
      const settings = await getEventSettings();
      if (!settings.publicLeaderboardPublished) return buildPublicLeaderboardResponse(false, []);
      return buildPublicLeaderboardResponse(true, await getPublicCompetitionLeaderboard());
    }),
    listFinalResults: adminProcedure.query(async () => getFinalCompetitionResults()),
  }),
});

export type AppRouter = typeof appRouter;
