/*
 * Codiz — Quiz Round (MCQ)
 * Codiz Design: Split layout with question panel and timer sidebar.
 * 20 MCQ questions, 10-minute timer, year-wise filtering.
 */
import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth, getStoredMcqs } from "@/contexts/AuthContext";
import { useIntegrityMonitor } from "@/hooks/useIntegrityMonitor";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  Clock,
  ChevronLeft,
  ChevronRight,
  Play,
  CheckCircle2,
  AlertCircle,
  Trophy,
  Lock,
  Target,
  ArrowRight,
} from "lucide-react";

interface Mcq {
  year: string;
  topic: string;
  text: string;
  options: string[];
  answer: number;
}

const QUIZ_TIME = 600; // 10 minutes in seconds

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function QuizRound() {
  const { currentUser, updateScore } = useAuth();
  const reportMcqProgressMutation = trpc.competition.reportMcqProgress.useMutation();
  const [allMcqs] = useState<Mcq[]>(() => getStoredMcqs());
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizFinished, setQuizFinished] = useState(false);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [showFinishConfirm, setShowFinishConfirm] = useState(false);
  const [timeLeft, setTimeLeft] = useState(QUIZ_TIME);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const integrityParticipant = currentUser ? {
    participantId: currentUser.id,
    participantName: currentUser.name,
    participantEmail: currentUser.email,
  } : null;
  const integrity = useIntegrityMonitor({
    participant: integrityParticipant,
    round: "MCQ",
    active: Boolean(currentUser && quizStarted && !quizFinished),
  });

  // Filter MCQs by user's year
  const mcqs = allMcqs.filter(
    (q) => q.year === "All" || q.year === currentUser?.year
  );

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (quizStarted && !quizFinished && !integrity.isDisqualified) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopTimer();
            setQuizFinished(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => stopTimer();
  }, [quizStarted, quizFinished, stopTimer, integrity.isDisqualified]);

  const handleStart = () => {
    if (!currentUser) {
      toast.error("Please sign in first.");
      return;
    }
    setQuizStarted(true);
    setCurrentQ(0);
    setAnswers({});
    setTimeLeft(QUIZ_TIME);
    void reportMcqProgressMutation.mutateAsync({
      participantId: currentUser.id,
      participantName: currentUser.name,
      participantEmail: currentUser.email,
      participantYear: currentUser.year,
      stage: "In progress",
      answered: 0,
      total: mcqs.length || 20,
      score: 0,
      accuracy: 0,
    }).catch(() => undefined);
  };

  const handleSelect = (optionIndex: number) => {
    setAnswers((prev) => {
      const nextAnswers = { ...prev, [currentQ]: optionIndex };
      if (currentUser) {
        void reportMcqProgressMutation.mutateAsync({
          participantId: currentUser.id,
          participantName: currentUser.name,
          participantEmail: currentUser.email,
          participantYear: currentUser.year,
          stage: "In progress",
          answered: Object.keys(nextAnswers).length,
          total: mcqs.length || 20,
          score: currentUser.quizScore ?? 0,
          accuracy: currentUser.accuracy ?? 0,
        }).catch(() => undefined);
      }
      return nextAnswers;
    });
  };

  const handleFinish = () => {
    stopTimer();
    setQuizFinished(true);

    let score = 0;
    let totalPossible = 0;
    mcqs.forEach((q, i) => {
      const weight = (q as any).weight || 1;
      totalPossible += weight;
      if (answers[i] === q.answer) score += weight;
    });

    const accuracy = Math.round((score / totalPossible) * 100);
    const completionTime = QUIZ_TIME - timeLeft;
    const qualified = score >= 15;

    updateScore({
      quizScore: score,
      accuracy,
      completionTime,
      status: qualified ? "Qualified" : "Practice more",
    });
    if (currentUser) {
      void reportMcqProgressMutation.mutateAsync({
        participantId: currentUser.id,
        participantName: currentUser.name,
        participantEmail: currentUser.email,
        participantYear: currentUser.year,
        stage: "Completed",
        answered: Object.keys(answers).length,
        total: mcqs.length || 20,
        score,
        accuracy,
      }).catch(() => undefined);
    }

    if (qualified) {
      toast.success(`You scored ${score}/${totalPossible}! Qualified for Round 2.`);
    } else {
      toast.warning(`You scored ${score}/${totalPossible}. Need 15+ to qualify.`);
    }
  };

  if (!currentUser) {
    return (
      <div className="flex-1 py-12 command-page">
        <div className="container max-w-4xl">
          <div className="command-panel command-grid relative p-8 rounded-lg border border-border bg-card overflow-hidden mb-8">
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
                  <h1 className="text-2xl font-heading font-bold">MCQ Round — <span className="text-cyan">Access Required</span></h1>
                  <p className="text-sm text-muted-foreground">Sign in to attempt the MCQ questions for your year and qualify for the coding round.</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 mb-6">
                <div className="p-3 rounded-md bg-surface border border-border/50">
                  <Target className="w-4 h-4 text-cyan mb-1" />
                  <div className="font-mono font-bold text-xl">{mcqs.length}</div>
                  <div className="text-xs text-muted-foreground">Questions</div>
                </div>
                <div className="p-3 rounded-md bg-surface border border-border/50">
                  <Clock className="w-4 h-4 text-cyan mb-1" />
                  <div className="font-mono font-bold text-xl">10:00</div>
                  <div className="text-xs text-muted-foreground">Time Limit</div>
                </div>
                <div className="p-3 rounded-md bg-surface border border-border/50">
                  <Trophy className="w-4 h-4 text-success mb-1" />
                  <div className="font-mono font-bold text-xl">15+</div>
                  <div className="text-xs text-muted-foreground">To Qualify</div>
                </div>
              </div>
              <Link href="/register">
                <button className="gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97] inline-flex items-center px-6 py-2.5 text-sm font-medium" style={{ clipPath: "polygon(0% 0%, 100% 0%, 95% 100%, 5% 100%)", border: "none" }}>
                  Sign In to Enter
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!quizStarted && !quizFinished) {
    return (
      <div className="flex-1 py-12 command-page">
        <div className="container max-w-3xl">
          <div className="command-kicker mb-4">MCQ SPRINT / BRIEFING</div>
          <h1 className="command-page-header text-3xl font-heading font-bold mb-3">
            Round 1: <span className="text-cyan">MCQ Sprint</span>
          </h1>
          <p className="text-muted-foreground mb-8">
            {mcqs.length} questions tailored for your year. You have 10 minutes.
            Score 15+ to qualify for the coding round.
          </p>

          <div className="command-panel command-grid p-6 rounded-lg bg-card border border-border arena-glow mb-8">
            <div className="grid sm:grid-cols-3 gap-4 mb-6">
              <div className="text-center">
                <div className="font-mono font-bold text-2xl text-cyan">{mcqs.length}</div>
                <div className="text-xs text-muted-foreground">Questions</div>
              </div>
              <div className="text-center">
                <div className="font-mono font-bold text-2xl text-cyan">10:00</div>
                <div className="text-xs text-muted-foreground">Time Limit</div>
              </div>
              <div className="text-center">
                <div className="font-mono font-bold text-2xl text-success">15</div>
                <div className="text-xs text-muted-foreground">Pass Score</div>
              </div>
            </div>
            <Button
              onClick={handleStart}
              size="lg"
              className="w-full gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]"
            >
              <Play className="w-5 h-5" />
              Start Quiz
            </Button>
          </div>

          <div className="text-sm text-muted-foreground space-y-2">
            <p>Topics for {currentUser.year} year:</p>
            <div className="flex flex-wrap gap-2">
              {mcqs
                .filter((q, i, arr) => arr.findIndex((x) => x.topic === x.topic) === i)
                .map((q) => (
                  <span
                    key={q.topic}
                    className="px-3 py-1 rounded-full bg-cyan/10 text-cyan text-xs font-mono border border-cyan/20"
                  >
                    {q.topic}
                  </span>
                ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (integrity.isDisqualified) {
    return (
      <div className="flex-1 py-12 command-page">
        <div className="container max-w-3xl">
          <div className="command-panel p-8 rounded-lg border border-danger/35 bg-danger/10 text-center">
            <Lock className="w-16 h-16 text-danger mx-auto mb-4" />
            <h1 className="text-3xl font-heading font-bold mb-3">Competition Access Paused</h1>
            <p className="text-muted-foreground max-w-xl mx-auto">
              The organizer has paused your competition access for an integrity review. Please contact the event organizer to request reinstatement.
            </p>
            {integrity.disqualificationReason && (
              <p className="mt-5 rounded-md border border-danger/30 bg-background/40 px-4 py-3 text-sm text-danger">
                Organizer note: {integrity.disqualificationReason}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (quizFinished) {
    let score = 0;
    let totalPossible = 0;
    mcqs.forEach((q, i) => {
      const weight = (q as any).weight || 1;
      totalPossible += weight;
      if (answers[i] === q.answer) score += weight;
    });
    const qualified = score >= 15;

    return (
      <div className="flex-1 py-12 command-page">
        <div className="container max-w-3xl">
          <div
            className={`command-panel command-grid p-8 rounded-lg border text-center mb-8 ${
              qualified
                ? "bg-success/10 border-success/30"
                : "bg-amber/10 border-amber/30"
            }`}
          >
            {qualified ? (
              <CheckCircle2 className="w-16 h-16 text-success mx-auto mb-4" />
            ) : (
              <AlertCircle className="w-16 h-16 text-amber mx-auto mb-4" />
            )}
            <h1 className="text-3xl font-heading font-bold mb-2">
              {qualified ? "Qualified!" : "Keep Practicing"}
            </h1>
            <p className="text-lg font-mono mb-4">
              Score: <span className="text-cyan">{score}</span> / {totalPossible}
            </p>
            <p className="text-muted-foreground mb-6">
              {qualified
                ? "Congratulations! You can now attempt the coding round."
                : "You need 15+ points to qualify. Review the rules and try again."}
            </p>
            <div className="flex gap-3 justify-center">
              {qualified && (
                <Link href="/coding">
                  <Button className="gap-2 bg-cyan text-background hover:bg-cyan-dim">
                    Go to Coding Round
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </Link>
              )}
              <Link href="/leaderboard">
                <Button variant="outline" className="gap-2">
                  <Trophy className="w-4 h-4" />
                  View Leaderboard
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const question = mcqs[currentQ];
  const selectedAnswer = answers[currentQ];
  const isLowTime = timeLeft <= 60;

  return (
    <div className="flex-1 py-8 command-page">
      <div className="container max-w-5xl">
        <div className="command-kicker mb-4">MCQ SPRINT / LIVE SESSION</div>
        {integrity.lastWarning && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-amber">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{integrity.lastWarning}</span>
            </div>
            <button onClick={integrity.clearWarning} className="font-mono text-xs underline underline-offset-2">Dismiss</button>
          </div>
        )}
        <div className="grid lg:grid-cols-[1fr,280px] gap-6">
          {/* Question Panel */}
          <div className="command-panel command-frame rounded-lg bg-card border border-border arena-glow p-6">
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <div>
                <span className="text-xs text-muted-foreground font-mono">
                  Question {currentQ + 1} of {mcqs.length}
                </span>
                <h2 className="font-heading font-bold text-lg mt-1">
                  {question?.text || "No questions available"}
                </h2>
              </div>
              <span className="px-3 py-1 rounded-full bg-cyan/10 text-cyan text-xs font-mono border border-cyan/20">
                {question?.topic}
              </span>
              {(question as any)?.weight === 2 && (
                <span className="px-3 py-1 rounded-full bg-cobalt/10 text-cobalt text-xs font-mono font-bold border border-cobalt/20">
                  ★ 2 PTS
                </span>
              )}
            </div>

            {/* Options */}
            {question && (
              <div className="space-y-3 mb-6">
                {question.options.map((option, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSelect(idx)}
                    className={`w-full text-left p-4 rounded-lg border transition-all duration-150 ${
                      selectedAnswer === idx
                        ? "border-cyan bg-cyan/10 text-cyan"
                        : "border-border bg-surface hover:border-cyan/30 hover:bg-surface-elevated"
                    }`}
                  >
                    <span className="font-mono text-sm mr-3 opacity-60">
                      {String.fromCharCode(65 + idx)}.
                    </span>
                    {option}
                  </button>
                ))}
              </div>
            )}

            {/* Navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-border/50">
              <Button
                variant="outline"
                onClick={() => setCurrentQ((prev) => Math.max(0, prev - 1))}
                disabled={currentQ === 0}
                className="gap-1"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              {currentQ < mcqs.length - 1 ? (
                <Button
                  onClick={() => setCurrentQ((prev) => prev + 1)}
                  className="command-button gap-1 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]"
                >
                  Next
                  <ChevronRight className="w-4 h-4" />
                </Button>
              ) : (
                <AlertDialog open={showFinishConfirm} onOpenChange={setShowFinishConfirm}>
                  <AlertDialogTrigger asChild>
                    <Button
                      className="command-button gap-1 bg-success text-background hover:bg-success/80 transition-all duration-150 active:scale-[0.97]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Finish Quiz
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Finish MCQ Round?</AlertDialogTitle>
                      <AlertDialogDescription>
                        You have answered {Object.keys(answers).length} out of {mcqs.length} questions.
                        Unanswered questions will be counted as incorrect.
                        You cannot change your answers after submitting.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Go Back</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          setShowFinishConfirm(false);
                          handleFinish();
                        }}
                      >
                        Yes, Submit Now
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="command-rail space-y-4">
            {/* Timer */}
            <div
              className={`command-timer command-frame p-5 rounded-lg border text-center ${
                isLowTime
                  ? "bg-danger/10 border-danger/30 animate-pulse"
                  : "bg-card border-border arena-glow"
              }`}
            >
              <Clock className={`w-6 h-6 mx-auto mb-2 ${isLowTime ? "text-danger" : "text-cyan"}`} />
              <div className={`command-timer-value font-mono font-bold ${isLowTime ? "text-danger" : "text-cyan"}`}>
                {formatTime(timeLeft)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">Time Remaining</div>
            </div>

            {/* Progress */}
            <div className="command-panel command-frame command-progress-rail p-5 rounded-lg bg-card border border-border">
              <h3 className="font-heading font-bold text-sm mb-3">Progress</h3>
              <div className="grid grid-cols-5 gap-2">
                {mcqs.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrentQ(i)}
                    className={`w-8 h-8 rounded-md text-xs font-mono font-bold transition-all duration-100 ${
                      i === currentQ
                        ? "bg-cyan text-background"
                        : answers[i] !== undefined
                        ? "bg-cyan/20 text-cyan"
                        : "bg-surface text-muted-foreground"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <div className="mt-3 text-xs text-muted-foreground">
                {Object.keys(answers).length} of {mcqs.length} answered
              </div>
            </div>

            {/* Quick Finish */}
            <Button
              variant="outline"
              onClick={handleFinish}
              className="command-button w-full text-sm"
            >
              Submit & Finish
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
