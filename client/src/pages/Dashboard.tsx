/*
 * Codiz — Student Dashboard
 * Codiz Design: Arena gate for signed-out users, HUD stats for logged-in users.
 */
import { useAuth, getStoredMcqs } from "@/contexts/AuthContext";
import { Link } from "wouter";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Target,
  Code2,
  Trophy,
  Clock,
  CheckCircle2,
  ArrowRight,
  Lock,
  Zap,
  BarChart3,
  TrendingUp,
  Shield,
} from "lucide-react";

export default function Dashboard() {
  const { currentUser, isAdmin } = useAuth();

  if (!currentUser) {
    return (
      <div className="flex-1 py-12 command-page">
        <div className="container max-w-4xl command-page-header">
          {/* Codiz Gate — Signed Out */}
          <div className="relative p-8 rounded-lg border border-border bg-card command-panel command-grid overflow-hidden mb-8">
            <div className="absolute inset-0 opacity-5" style={{
              backgroundImage: "linear-gradient(rgb(103 232 249 / 0.3) 1px, transparent 1px), linear-gradient(90deg, rgb(103 232 249 / 0.3) 1px, transparent 1px)",
              backgroundSize: "40px 40px"
            }} />
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 rounded-lg bg-cyan/10 border border-cyan/30 flex items-center justify-center">
                  <Lock className="w-6 h-6 text-cyan" />
                </div>
                <div>
                  <h1 className="text-2xl font-heading font-bold">Welcome to <span className="text-cyan">Codiz</span></h1>
                  <p className="text-sm text-muted-foreground">Sign in or register to view your dashboard, track progress, and start competing.</p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                {[
                  { label: "Questions", value: "20", icon: Target },
                  { label: "Problems", value: "6", icon: Code2 },
                  { label: "Rounds", value: "2", icon: Trophy },
                  { label: "Years", value: "3", icon: BarChart3 },
                ].map((stat) => (
                  <div key={stat.label} className="command-stat p-3 rounded-md bg-surface border border-border/50">
                    <stat.icon className="w-4 h-4 text-cyan mb-1" />
                    <div className="font-mono font-bold text-xl">{stat.value}</div>
                    <div className="text-xs text-muted-foreground">{stat.label}</div>
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-3 mb-6">
                <div className="command-panel p-4 rounded-md border border-border/50 bg-surface/50">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-amber animate-pulse" />
                    <span className="text-xs font-mono text-muted-foreground">ROUND 1 STATUS</span>
                  </div>
                  <div className="text-sm font-heading font-bold">MCQ Sprint — 20 Questions</div>
                  <div className="text-xs text-muted-foreground mt-1">Year-wise topics &middot; 10 min timer</div>
                </div>
                <div className="command-panel p-4 rounded-md border border-border/50 bg-surface/50">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-2 h-2 rounded-full bg-muted-foreground" />
                    <span className="text-xs font-mono text-muted-foreground">ROUND 2 STATUS</span>
                  </div>
                  <div className="text-sm font-heading font-bold">Codiz Arena — 6 Problems</div>
                  <div className="text-xs text-muted-foreground mt-1">Easy &middot; Medium &middot; Hard &middot; Any language</div>
                </div>
              </div>

              <Link href="/register">
                <button className="gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97] inline-flex items-center px-6 py-2.5 text-sm font-medium" style={{ clipPath: "polygon(0% 0%, 100% 0%, 95% 100%, 5% 100%)" }}>
                  Enter Codiz
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isAdmin) {
    return (
      <div className="flex-1 py-12 command-page">
        <div className="container max-w-3xl command-page-header">
          <h1 className="text-3xl font-heading font-bold mb-3 flex items-center gap-3">
            <Shield className="w-7 h-7 text-cyan" />
            Admin Workspace
          </h1>
          <p className="text-muted-foreground mb-8">
            You have administrator access. Use the Admin panel to manage MCQs,
            coding problems, and view participant data.
          </p>
          <div className="grid sm:grid-cols-2 gap-4">
            <Link href="/admin">
              <div className="command-panel p-5 rounded-lg bg-card border border-border hover:border-cyan/30 transition-all duration-300 cursor-pointer">
                <Shield className="w-6 h-6 text-cyan mb-3" />
                <h3 className="font-heading font-bold mb-1">Admin Panel</h3>
                <p className="text-sm text-muted-foreground">
                  Manage questions, participants, and event settings.
                </p>
              </div>
            </Link>
            <Link href="/leaderboard">
              <div className="command-panel p-5 rounded-lg bg-card border border-border hover:border-cyan/30 transition-all duration-300 cursor-pointer">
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

  const qualified = (currentUser.quizScore ?? 0) >= 15;
  const isComplete = currentUser.status === "Coding round completed";

  return (
    <div className="flex-1 py-12 command-page">
      <div className="container max-w-5xl">
        {/* Player Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-heading font-bold">
              Your <span className="text-cyan">Codiz</span> Dashboard
            </h1>
            <p className="text-muted-foreground text-sm mt-1">
              {currentUser.name} &middot; {currentUser.year} Year &middot; {currentUser.email}
            </p>
          </div>
          <Badge variant="outline" className={`font-mono ${qualified ? "border-success/30 text-success" : "border-amber/30 text-amber"}`}>
            {qualified ? "QUALIFIED" : "NEEDS 15+ IN MCQ"}
          </Badge>
        </div>

        {/* Stats Grid */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card className="command-stat command-frame bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-mono text-muted-foreground flex items-center gap-2">
                <Target className="w-3.5 h-3.5" />
                MCQ SCORE
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="command-number">{currentUser.quizScore ?? 0}<span className="text-base text-muted-foreground">/{(() => { const allMcqs = getStoredMcqs(); return allMcqs.filter((q: any) => q.year === currentUser.year || q.year === "All").reduce((sum: number, q: any) => sum + (q.weight || 1), 0); })()}</span></div>
            </CardContent>
          </Card>

          <Card className="command-stat command-frame bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-mono text-muted-foreground flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                SOLVED
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="command-number">{currentUser.solvedProblems ?? 0}<span className="text-base text-muted-foreground">/6</span></div>
            </CardContent>
          </Card>

          <Card className="command-stat command-frame bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-mono text-muted-foreground flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5" />
                ACCURACY
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="command-number">{currentUser.accuracy ?? 0}<span className="text-base text-muted-foreground">%</span></div>
            </CardContent>
          </Card>

          <Card className="command-stat command-frame bg-card border-border">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-mono text-muted-foreground flex items-center gap-2">
                <Clock className="w-3.5 h-3.5" />
                TIME
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="command-number">{formatSeconds(currentUser.completionTime ?? 0)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <h2 className="font-heading font-bold text-lg mb-4">Quick Actions</h2>
        <div className="grid sm:grid-cols-2 gap-4 mb-8">
          <Link href="/quiz">
            <Card className="command-panel command-frame bg-card border-border hover:border-cyan/30 transition-colors cursor-pointer group">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-heading font-bold text-lg group-hover:text-cyan transition-colors">MCQ Round</h3>
                    <p className="text-sm text-muted-foreground mt-1">20 questions &middot; 10 minutes</p>
                    {currentUser.quizScore !== undefined && currentUser.quizScore > 0 && (
                      <p className="text-xs text-cyan font-mono mt-2">Current score: {currentUser.quizScore}/{(() => { const allMcqs = getStoredMcqs(); return allMcqs.filter((q: any) => q.year === currentUser.year || q.year === "All").reduce((sum: number, q: any) => sum + (q.weight || 1), 0); })()}</p>
                    )}
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-cyan group-hover:translate-x-1 transition-all" />
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href={qualified ? "/coding" : "#"}>
            <Card className={`bg-card border-border transition-colors ${qualified ? "hover:border-cyan/30 cursor-pointer group" : "opacity-60"}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading font-bold text-lg">Coding Round</h3>
                      {!qualified && <Lock className="w-4 h-4 text-amber" />}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">6 problems &middot; 60 minutes &middot; Any language</p>
                    {!qualified && (
                      <p className="text-xs text-amber mt-2 font-mono">Score 15+ in MCQ to unlock</p>
                    )}
                    {qualified && (
                      <div className="flex gap-2 mt-3">
                        <span className="px-2 py-0.5 rounded text-xs font-mono bg-success/10 text-success border border-success/20">2 Easy</span>
                        <span className="px-2 py-0.5 rounded text-xs font-mono bg-cobalt/10 text-cobalt border border-cobalt/20">2 Medium</span>
                        <span className="px-2 py-0.5 rounded text-xs font-mono bg-danger/10 text-danger border border-danger/20">2 Hard</span>
                      </div>
                    )}
                  </div>
                  {qualified && (
                    <ArrowRight className="w-5 h-5 text-muted-foreground group-hover:text-cyan group-hover:translate-x-1 transition-all" />
                  )}
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* Round Status */}
        <Card className="command-stat command-frame bg-card border-border">
          <CardHeader>
            <CardTitle className="text-sm font-heading flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan" />
              Competition Status
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className={`w-3 h-3 rounded-full ${currentUser.quizScore !== undefined ? "bg-success" : "bg-muted"}`} />
                <div className="flex-1">
                  <span className="text-sm font-medium">Round 1: MCQ Sprint</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    {currentUser.quizScore !== undefined ? `— Scored ${currentUser.quizScore}/${(() => { const allMcqs = getStoredMcqs(); return allMcqs.filter((q: any) => q.year === currentUser.year || q.year === "All").reduce((sum: number, q: any) => sum + (q.weight || 1), 0); })()}` : "— Not attempted"}
                  </span>
                </div>
                <Badge variant="outline" className={`font-mono text-xs ${currentUser.quizScore !== undefined ? (qualified ? "border-success/30 text-success" : "border-amber/30 text-amber") : "border-muted/30 text-muted-foreground"}`}>
                  {currentUser.quizScore !== undefined ? (qualified ? "QUALIFIED" : "NOT QUALIFIED") : "PENDING"}
                </Badge>
              </div>
              <div className="flex items-center gap-4">
                <div className={`w-3 h-3 rounded-full ${currentUser.solvedProblems !== undefined && currentUser.solvedProblems > 0 ? "bg-success" : qualified ? "bg-amber" : "bg-muted"}`} />
                <div className="flex-1">
                  <span className="text-sm font-medium">Round 2: Codiz Arena</span>
                  <span className="text-xs text-muted-foreground ml-2">
                    {currentUser.solvedProblems !== undefined && currentUser.solvedProblems > 0 ? `— ${currentUser.solvedProblems} problems solved` : qualified ? "— Available" : "— Locked"}
                  </span>
                </div>
                <Badge variant="outline" className={`font-mono text-xs ${isComplete ? "border-success/30 text-success" : currentUser.solvedProblems !== undefined && currentUser.solvedProblems > 0 ? "border-cyan/30 text-cyan" : qualified ? "border-amber/30 text-amber" : "border-muted/30 text-muted-foreground"}`}>
                  {isComplete ? "COMPLETED" : currentUser.solvedProblems !== undefined && currentUser.solvedProblems > 0 ? "IN PROGRESS" : qualified ? "UNLOCKED" : "LOCKED"}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function formatSeconds(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
