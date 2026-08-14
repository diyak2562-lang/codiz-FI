import { COOKIE_NAME } from "@shared/const";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { getCompetitionResultByEmail, getEventSettings, getFinalCompetitionResults, getPublicCompetitionLeaderboard, reopenCompetitionResult, setPublicLeaderboardPublished, upsertFinalCompetitionResult } from "./db";
import { buildPublicLeaderboardResponse, CODING_ROUND_COMPLETED_STATUS, FINAL_COMPETITION_STATUS, isFinalCompetitionSubmitted, REOPENED_BY_ADMIN_STATUS, summarizeFinalCodingRound } from "./competition";
import { adminProcedure, publicProcedure, router } from "./_core/trpc";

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

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),
  competition: router({
    completeCodingRound: publicProcedure.input(finalCompetitionResultSchema).mutation(async ({ input }) => {
      const email = input.participantEmail.toLowerCase();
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
      return { success: true, ...summary } as const;
    }),
    submitFinal: publicProcedure.input(finalCompetitionResultSchema).mutation(async ({ input }) => {
      const email = input.participantEmail.toLowerCase();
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
      return { success: true, ...summary } as const;
    }),
    getSubmissionState: publicProcedure.input(z.object({
      participantId: z.string().trim().min(1).max(96),
      participantEmail: z.string().trim().email().max(320),
    })).query(async ({ input }) => {
      const result = await getCompetitionResultByEmail(input.participantEmail.toLowerCase());
      if (!result || result.participantId !== input.participantId) return { roundStatus: null };
      return { roundStatus: result.roundStatus };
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
      if (!settings.publicLeaderboardPublished) {
        return buildPublicLeaderboardResponse(false, []);
      }
      return buildPublicLeaderboardResponse(true, await getPublicCompetitionLeaderboard());
    }),
    listFinalResults: adminProcedure.query(async () => getFinalCompetitionResults()),
  }),
});

export type AppRouter = typeof appRouter;
