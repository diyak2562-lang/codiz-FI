/*
 * Code Arena — Student Dashboard
 * Arena Circuit Design: Status cards, progress tracking, competition stats.
 */
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Target,
  Code2,
  Trophy,
  Clock,
  CheckCircle2,
  ArrowRight,
  Shield,
} from "lucide-react";

export default function Dashboard() {
  const { currentUser, isAdmin } = useAuth();

  if (!currentUser) {
    return (
      <div className="flex-1 py-20">
        <div className="container max-w-2xl text-center">
          <h1 className="text-3xl font-heading font-bold mb-4">
            Welcome to the <span className="text-cyan">Arena</span>
          </h1>
          <p className="text-muted-foreground mb-8">
            Sign in or register to view your dashboard, track progress, and start
            competing.
          </p>
          <Link href="/register">
            <Button className="gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]">
              Enter the Arena
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="flex-1 py-12">
        <div className="container max-w-3xl">
          <h1 className="text-3xl font-heading font-bold mb-3 flex items-center gap-3">
            <Shield className="w-7 h-7 text-amber" />
            Admin Workspace
          </h1>
          <p className="text-muted-foreground mb-8">
            You have administrator access. Use the Admin panel to manage MCQs,
            coding problems, and view participant data.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <Link href="/admin">
              <div className="p-5 rounded-lg bg-card border border-border hover:arena-glow-strong transition-all duration-300 cursor-pointer">
                <Shield className="w-6 h-6 text-amber mb-3" />
                <h3 className="font-heading font-bold mb-1">Admin Panel</h3>
                <p className="text-sm text-muted-foreground">
                  Manage questions, participants, and event settings.
                </p>
              </div>
            </Link>
            <Link href="/leaderboard">
              <div className="p-5 rounded-lg bg-card border border-border hover:arena-glow-strong transition-all duration-300 cursor-pointer">
                <Trophy className="w-6 h-6 text-cyan mb-3" />
                <h3 className="font-heading font-bold mb-1">Leaderboard</h3>
                <p className="text-sm text-muted-foreground">
                  View real-time rankings of all participants.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const qualified = currentUser.quizScore >= 15;

  return (
    <div className="flex-1 py-12">
      <div className="container max-w-4xl">
        {/* Header */}
        <div className="mb-10">
          <h1 className="text-3xl font-heading font-bold mb-1">
            Welcome, <span className="text-cyan">{currentUser.name}</span>
          </h1>
          <p className="text-muted-foreground">
            {currentUser.year} Year &middot; {currentUser.email}
          </p>
        </div>

        {/* Status Banner */}
        <div
          className={`p-5 rounded-lg mb-8 border ${
            qualified
              ? "bg-success/10 border-success/30"
              : "bg-surface border-border"
          }`}
        >
          <div className="flex items-center gap-3">
            {qualified ? (
              <CheckCircle2 className="w-6 h-6 text-success" />
            ) : (
              <Target className="w-6 h-6 text-amber" />
            )}
            <div>
              <h3 className="font-heading font-bold">
                {qualified ? "Qualified for Round 2" : "Round 1 In Progress"}
              </h3>
              <p className="text-sm text-muted-foreground">
                {qualified
                  ? `You scored ${currentUser.quizScore}/20. You can now attempt the coding round.`
                  : "Complete the MCQ round and score 15+ to unlock the coding round."}
              </p>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <StatBox
            icon={<Target className="w-5 h-5" />}
            label="MCQ Score"
            value={`${currentUser.quizScore}/20`}
            color="cyan"
          />
          <StatBox
            icon={<Trophy className="w-5 h-5" />}
            label="Accuracy"
            value={`${currentUser.accuracy}%`}
            color="success"
          />
          <StatBox
            icon={<Clock className="w-5 h-5" />}
            label="Completion"
            value={`${currentUser.completionTime}s`}
            color="amber"
          />
          <StatBox
            icon={<Code2 className="w-5 h-5" />}
            label="Problems Solved"
            value={`${currentUser.solvedProblems}/6`}
            color="cyan"
          />
        </div>

        {/* Quick Actions */}
        <h2 className="font-heading font-bold text-xl mb-4">Quick Actions</h2>
        <div className="grid sm:grid-cols-3 gap-4">
          <Link href="/quiz">
            <div className="p-5 rounded-lg bg-card border border-border hover:arena-glow-strong transition-all duration-300 cursor-pointer group">
              <Target className="w-6 h-6 text-cyan mb-3" />
              <h3 className="font-heading font-bold mb-1">MCQ Round</h3>
              <p className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                {currentUser.quizScore > 0
                  ? `Current score: ${currentUser.quizScore}/20`
                  : "20 questions, 10 minutes"}
              </p>
            </div>
          </Link>
          <Link href="/coding">
            <div className="p-5 rounded-lg bg-card border border-border hover:arena-glow-strong transition-all duration-300 cursor-pointer group">
              <Code2 className="w-6 h-6 text-amber mb-3" />
              <h3 className="font-heading font-bold mb-1">Coding Round</h3>
              <p className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                {qualified ? "6 problems available" : "Unlock with 15+ MCQ points"}
              </p>
            </div>
          </Link>
          <Link href="/leaderboard">
            <div className="p-5 rounded-lg bg-card border border-border hover:arena-glow-strong transition-all duration-300 cursor-pointer group">
              <Trophy className="w-6 h-6 text-cyan mb-3" />
              <h3 className="font-heading font-bold mb-1">Leaderboard</h3>
              <p className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                Check your rank among all participants
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}

function StatBox({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  color: string;
}) {
  const colorMap: Record<string, string> = {
    cyan: "text-cyan bg-cyan/10",
    amber: "text-amber bg-amber/10",
    success: "text-success bg-success/10",
  };
  const cls = colorMap[color] || colorMap.cyan;

  return (
    <div className="p-4 rounded-lg bg-card border border-border arena-glow">
      <div className={`w-9 h-9 rounded-md flex items-center justify-center mb-3 ${cls}`}>
        {icon}
      </div>
      <div className="font-mono font-bold text-lg">{value}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
