/*
 * Code Arena — Leaderboard
 * Arena Circuit Design: Table with ranking, scores, and status badges.
 */
import { useAuth, getStoredMcqs } from "@/contexts/AuthContext";
import { Trophy, Medal, Target, Code2, Clock } from "lucide-react";

const leaderBg = "/manus-storage/leaderboard-bg_d0d82cfc.png";

export default function Leaderboard() {
  const { users, currentUser } = useAuth();

  // Sort users by score (desc), then by completion time (asc)
  const sortedUsers = [...users]
    .filter((u) => u.role !== "admin")
    .sort((a, b) => {
      if (b.quizScore !== a.quizScore) return b.quizScore - a.quizScore;
      if (a.completionTime !== b.completionTime) return a.completionTime - b.completionTime;
      return b.solvedProblems - a.solvedProblems;
    });

  const getRankColor = (rank: number) => {
    if (rank === 1) return "text-amber";
    if (rank === 2) return "text-gray-300";
    if (rank === 3) return "text-orange-600";
    return "text-muted-foreground";
  };

  const getRankBg = (rank: number) => {
    if (rank === 1) return "bg-amber/10 border-amber/20";
    if (rank === 2) return "bg-gray-400/10 border-gray-400/20";
    if (rank === 3) return "bg-orange-500/10 border-orange-500/20";
    return "bg-transparent border-transparent";
  };

  return (
    <div className="flex-1 py-12">
      <div className="container max-w-5xl">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-heading font-bold mb-3">
            <span className="text-amber">Leaderboard</span>
          </h1>
          <p className="text-muted-foreground">
            Real-time rankings. Updated after every round and submission.
          </p>
        </div>

        {/* Table */}
        <div className="rounded-lg bg-card border border-border arena-glow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">
                    Rank
                  </th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">
                    Participant
                  </th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">
                    Year
                  </th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">
                    MCQ Score
                  </th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">
                    Accuracy
                  </th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">
                    Time
                  </th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">
                    Problems
                  </th>
                  <th className="text-left px-5 py-4 font-heading font-bold text-sm text-muted-foreground">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody>
                {sortedUsers.map((user, index) => {
                  const rank = index + 1;
                  const isCurrentUser = currentUser?.email === user.email;
                  return (
                    <tr
                      key={user.id}
                      className={`border-b border-border/30 transition-colors hover:bg-accent/30 ${
                        isCurrentUser ? "bg-cyan/5" : ""
                      } ${getRankBg(rank)}`}
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          {rank === 1 && <Trophy className="w-4 h-4 text-amber" />}
                          {rank === 2 && <Medal className="w-4 h-4 text-gray-300" />}
                          {rank === 3 && <Medal className="w-4 h-4 text-orange-600" />}
                          <span className={`font-mono font-bold ${getRankColor(rank)}`}>
                            #{rank}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-cyan/15 flex items-center justify-center">
                            <span className="text-xs font-bold text-cyan">
                              {user.name[0]?.toUpperCase()}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium text-sm">{user.name}</div>
                            <div className="text-xs text-muted-foreground">{user.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="text-sm font-mono">{user.year}</span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-cyan">
                          {user.quizScore}/{(() => { const allMcqs = getStoredMcqs(); return allMcqs.filter((q: any) => q.year === user.year || q.year === "All").reduce((sum: number, q: any) => sum + (q.weight || 1), 0); })()}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono text-sm">{user.accuracy}%</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1 text-sm font-mono">
                          <Clock className="w-3 h-3 text-muted-foreground" />
                          {user.completionTime}s
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-mono text-sm">
                          {user.solvedProblems}/6
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <StatusBadge status={user.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {sortedUsers.length === 0 && (
            <div className="py-16 text-center">
              <Trophy className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">
                No participants yet. Rankings will appear once people start competing.
              </p>
            </div>
          )}
        </div>

        {/* Legend */}
        <div className="mt-6 flex flex-wrap gap-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-success" />
            <span>Qualified</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber" />
            <span>Practice more</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-cyan" />
            <span>Coding round active</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-muted" />
            <span>Registered</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { color: string; bg: string }> = {
    Qualified: { color: "text-success", bg: "bg-success/10 border-success/20" },
    "Practice more": { color: "text-amber", bg: "bg-amber/10 border-amber/20" },
    "Coding round started": { color: "text-cyan", bg: "bg-cyan/10 border-cyan/20" },
    "Coding round completed": { color: "text-cyan", bg: "bg-cyan/10 border-cyan/20" },
    Registered: { color: "text-muted-foreground", bg: "bg-surface border-border/30" },
  };

  const c = config[status] || config.Registered;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${c.bg} ${c.color}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${c.color.replace("text-", "bg-")}`} />
      {status}
    </span>
  );
}
