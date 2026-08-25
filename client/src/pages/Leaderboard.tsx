/*
 * Codiz — Participant Leaderboard
 * A privacy-focused ranking view based only on final, persisted results.
 */
import { useAuth } from "@/contexts/AuthContext";
import { trpc } from "@/lib/trpc";
import { EyeOff, Medal, Trophy, Users } from "lucide-react";
import type { ReactNode } from "react";

type PublicLeaderboardEntry = {
  rank: number;
  participantName: string;
  mcqScore: number;
  codingScore: number;
  roundStatus: string;
};

type PublicLeaderboardResponse = { isPublished: boolean; entries: PublicLeaderboardEntry[] };

function getRankColor(rank: number) {
  if (rank === 1) return "text-cyan";
  if (rank === 2) return "text-cobalt";
  if (rank === 3) return "text-cyan/75";
  return "text-muted-foreground";
}

function getRankRow(rank: number) {
  if (rank === 1) return "bg-cyan/8 border-cyan/20";
  if (rank === 2) return "bg-cobalt/8 border-cobalt/20";
  if (rank === 3) return "bg-cyan/5 border-cyan/15";
  return "bg-transparent border-border/30";
}

export default function Leaderboard() {
  const { currentUser } = useAuth();
  const leaderboardQuery = trpc.competition.listPublicLeaderboard.useQuery(undefined, {
    refetchInterval: 5_000,
    refetchOnWindowFocus: true,
  });
  const response = (leaderboardQuery.data ?? { isPublished: false, entries: [] }) as PublicLeaderboardResponse;
  const entries = response.entries;

  return (
    <div className="flex-1 py-12 command-page">
      <div className="container max-w-5xl">
        <header className="command-page-header mb-10">
          <div className="command-kicker mb-4">LIVE RANKINGS / FINAL STANDINGS</div>
          <h1 className="text-3xl font-heading font-bold mb-3"><span className="text-cyan">Leaderboard</span></h1>
          <p className="text-muted-foreground">Live final standings with participant-friendly score details only.</p>
        </header>

        {!leaderboardQuery.isLoading && !leaderboardQuery.error && !response.isPublished ? (
          <section className="command-panel command-frame command-grid rounded-lg border border-cobalt/25 bg-cobalt/5 py-16 px-6 text-center">
            <EyeOff className="w-11 h-11 text-cobalt mx-auto mb-4" />
            <h2 className="font-heading font-bold text-xl mb-2">Rankings are not published yet</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">The organizer is still reviewing final submissions. Please check back after the results are released.</p>
          </section>
        ) : (
          <>
        {(entries[0] || entries[1]) && (
          <section className="grid sm:grid-cols-2 gap-4 mb-6" aria-label="Current leaders">
            {entries[0] && <LeaderCard entry={entries[0]} label="1st Place" icon={<Trophy className="w-5 h-5 text-cyan" />} className="border-cyan/35 bg-cyan/5" />}
            {entries[1] && <LeaderCard entry={entries[1]} label="2nd Place" icon={<Medal className="w-5 h-5 text-cobalt" />} className="border-cobalt/30 bg-cobalt/5" />}
          </section>
        )}

        <div className="command-panel command-frame command-table rounded-lg bg-card border border-border arena-glow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">Rank</th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">Participant</th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">MCQ Score</th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">Coding Score</th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">Status</th>
                </tr>
              </thead>
              <tbody>
                {entries.map((entry) => {
                  const isCurrentUser = currentUser?.name === entry.participantName;
                  return (
                    <tr key={`${entry.rank}-${entry.participantName}`} className={`border-b transition-colors hover:bg-accent/30 ${getRankRow(entry.rank)} ${isCurrentUser ? "ring-1 ring-inset ring-cyan/40" : ""}`}>
                      <td className="px-5 py-4">
                        <div className={`flex items-center gap-2 font-mono font-bold ${getRankColor(entry.rank)}`}>
                          {entry.rank === 1 && <Trophy className="w-4 h-4" />}
                          {entry.rank === 2 && <Medal className="w-4 h-4" />}
                          {entry.rank === 3 && <Medal className="w-4 h-4" />}
                          #{entry.rank}
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-cyan/15 flex items-center justify-center"><span className="text-xs font-bold text-cyan">{entry.participantName[0]?.toUpperCase()}</span></div>
                          <span className="font-medium text-sm">{entry.participantName}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4"><span className="font-mono font-bold text-cyan">{entry.mcqScore}</span></td>
                      <td className="px-5 py-4"><span className="font-mono font-bold text-cobalt">{entry.codingScore} pts</span></td>
                      <td className="px-5 py-4"><StatusBadge status={entry.roundStatus} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {leaderboardQuery.isLoading && <div className="py-16 text-center"><p className="text-muted-foreground">Loading live rankings…</p></div>}
          {!leaderboardQuery.isLoading && leaderboardQuery.error && <div className="py-16 text-center"><p className="text-danger">Could not load the leaderboard. Please try again shortly.</p></div>}
          {!leaderboardQuery.isLoading && !leaderboardQuery.error && entries.length === 0 && (
            <div className="py-16 text-center"><Users className="w-12 h-12 text-muted-foreground mx-auto mb-4" /><p className="text-muted-foreground">No final results yet. Rankings appear after the first coding-round submission.</p></div>
          )}
        </div>

        <p className="mt-6 text-xs font-mono tracking-wide text-muted-foreground">Rank order: coding points, then MCQ score, then faster final completion. Accuracy, timing, email, and detailed solutions remain private.</p>
          </>
        )}
      </div>
    </div>
  );
}

function LeaderCard({ entry, label, icon, className }: { entry: PublicLeaderboardEntry; label: string; icon: ReactNode; className: string }) {
  return (
    <div className={`command-panel command-frame rounded-lg border p-5 ${className}`}>
      <div className="flex items-center gap-2 text-sm font-heading font-bold mb-3">{icon}{label}</div>
      <div className="text-xl font-heading font-bold">{entry.participantName}</div>
      <div className="flex gap-4 mt-3 text-xs font-mono text-muted-foreground"><span>MCQ <b className="text-cyan">{entry.mcqScore}</b></span><span>CODING <b className="text-cobalt">{entry.codingScore}</b></span></div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  return <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium border bg-cyan/10 text-cyan border-cyan/20">{status}</span>;
}
