/*
 * Codiz — Coding Round (Enhanced)
 * Codiz Design: Full-width editor with problem panel, language selector,
 * output console, Run/Submit per-problem, coding-round completion, and a separate final competition submission.
 * Locked/unauthorized states render as arena gates with HUD data.
 */
import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useAuth, getStoredProblems, getStoredMcqs } from "@/contexts/AuthContext";
import { trpc } from "@/lib/trpc";
import { useIntegrityMonitor } from "@/hooks/useIntegrityMonitor";
import { Link } from "wouter";
import Editor from "@monaco-editor/react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import {
  Code2,
  Play,
  Send,
  CheckCircle2,
  Lock,
  ArrowRight,
  Clock,
  Flag,
  AlertCircle,
  Trophy,
  XCircle,
  Terminal,
  BarChart3,
  Target,
  Zap,
  Moon,
  Sun,
  Save,
} from "lucide-react";

interface Problem {
  id: string;
  year: string;
  difficulty: "Easy" | "Medium" | "Hard";
  title: string;
  description: string;
  sampleInput: string;
  expectedOutput: string;
  points: number;
}

interface Submission {
  problemId: string;
  language: string;
  status: "Accepted" | "Wrong Answer" | "Runtime Error";
  output: string;
  points: number;
  time: string;
}

interface CodingDraft {
  selectedLang: string;
  currentProblem: number;
  code: string;
  inputValue: string;
  submissions: Submission[];
  savedAt: number;
}

function getCodingDraft(participantId?: string): CodingDraft | null {
  if (!participantId) return null;
  try {
    const rawDraft = localStorage.getItem(`codiz_coding_draft_${participantId}`);
    return rawDraft ? JSON.parse(rawDraft) as CodingDraft : null;
  } catch {
    return null;
  }
}

const LANGUAGES = ["C", "C++", "Python", "Java"];

const monacoLanguages: Record<string, string> = {
  C: "c",
  "C++": "cpp",
  Python: "python",
  Java: "java",
};

const monacoThemes: Record<string, string> = {
  C: "vs-dark",
  "C++": "vs-dark",
  Python: "vs-dark",
  Java: "vs-dark",
};

const difficultyColors: Record<string, string> = {
  Easy: "bg-success/15 text-success border-success/30",
  Medium: "bg-cobalt/15 text-cobalt border-cobalt/30",
  Hard: "bg-danger/15 text-danger border-danger/30",
};

const defaultTemplates: Record<string, string> = {
  C: `#include <stdio.h>\n\nint main() {\n    // Write your solution here\n    \n    return 0;\n}`,
  "C++": `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    \n    return 0;\n}`,
  Python: `# Write your solution here\n# Example:\n# n = int(input())\n# print(n * 2)\n\n`,
  Java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n        \n    }\n}`,
};

async function executeCode(code: string, language: string, stdin: string = ""): Promise<{ output: string; errors: string; status: string; exitCode: number }> {
  try {
    const res = await fetch("/api/execute", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ language, code, stdin, timeout: 5000 }),
    });
    const data = await res.json();
    if (!res.ok) {
      return { output: "", errors: data.error || data.details || "Execution failed", status: "Runtime Error", exitCode: -1 };
    }
    return data;
  } catch (err: any) {
    return { output: "", errors: err.message || "Network error", status: "Runtime Error", exitCode: -1 };
  }
}

function simulateExecution(code: string, language: string, sampleInput: string): { output: string; error?: string } {
  return { output: "", error: "Use the Run button for real execution." };
}

function evaluateExpression(expr: string, inputValues: any[], language: string): string {
  const cleanExpr = expr.trim();
  const num = parseFloat(cleanExpr);
  if (!isNaN(num) && cleanExpr.length < 10) return String(num);

  if (cleanExpr.includes(",")) {
    return cleanExpr.split(",").map((part) => evaluateExpression(part, inputValues, language)).join(" ");
  }

  let result = cleanExpr;
  if (inputValues.length > 0) {
    const varPatterns = [
      { regex: /\bn\b/g, value: inputValues[0] },
      { regex: /\bnum\b/g, value: inputValues[0] },
      { regex: /\bx\b/g, value: inputValues[0] },
      { regex: /\by\b/g, value: inputValues[1] ?? 0 },
      { regex: /\ba\b/g, value: inputValues[0] },
      { regex: /\bb\b/g, value: inputValues[1] ?? 0 },
      { regex: /\bc\b/g, value: inputValues[2] ?? 0 },
      { regex: /\bfirst\b/g, value: inputValues[0] },
      { regex: /\bsecond\b/g, value: inputValues[1] ?? 0 },
      { regex: /\bsum\b/g, value: inputValues.reduce((s: number, v: any) => typeof v === "number" ? s + v : s, 0) },
    ];
    for (const pattern of varPatterns) {
      result = result.replace(pattern.regex, String(pattern.value));
    }
    result = result.replace(/\barr\[[^\]]*\]/g, inputValues[0] !== undefined ? String(inputValues[0]) : "0");
    result = result.replace(/\blist\[[^\]]*\]/g, inputValues[0] !== undefined ? String(inputValues[0]) : "0");
    result = result.replace(/\blength\b/g, String(inputValues.length));
    result = result.replace(/\bsize\(\)/g, String(inputValues.length));
    result = result.replace(/len\([^)]*\)/g, String(inputValues.length));
    result = result.replace(/input\(\)/g, String(inputValues[0] ?? ""));
    result = result.replace(/int\(input\(\)\)/g, String(inputValues[0] ?? "0"));
    result = result.replace(/float\(input\(\)\)/g, String(inputValues[0] ?? "0"));
    result = result.replace(/sc\.nextInt\(\)/g, String(inputValues[0] ?? "0"));
    result = result.replace(/sc\.nextLine\(\)/g, String(inputValues[0] ?? ""));
  }

  result = result.replace(/str\(([^)]*)\)/g, "$1");
  result = result.replace(/int\(([^)]*)\)/g, "$1");
  result = result.replace(/float\(([^)]*)\)/g, "$1");
  result = result.replace(/\+ ""/g, "");
  result = result.replace(/"" \+/g, "");

  try {
    const evalResult = Function('"use strict";return (' + result + ")")();
    if (typeof evalResult === "number") return String(evalResult);
    if (typeof evalResult === "string") return evalResult;
  } catch {
    // Not a simple expression
  }

  result = result.replace(/^["']|["']$/g, "");
  return result || "(output)";
}

function checkAnswer(output: string, expected: string): boolean {
  const normalize = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
  return normalize(output) === normalize(expected);
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

const CODING_TIME = 3600;

export default function CodingRound() {
  const { currentUser, updateScore } = useAuth();
  const initialDraft = getCodingDraft(currentUser?.id);
  const completeCodingMutation = trpc.competition.completeCodingRound.useMutation();
  const submitFinalMutation = trpc.competition.submitFinal.useMutation();
  const reportCodingProgressMutation = trpc.competition.reportCodingProgress.useMutation();
  const [allProblems] = useState<Problem[]>(() => getStoredProblems() as Problem[]);
  const [selectedLang, setSelectedLang] = useState(() => initialDraft?.selectedLang ?? "Python");
  const [currentProblem, setCurrentProblem] = useState(() => initialDraft?.currentProblem ?? 0);
  const [code, setCode] = useState(() => initialDraft?.code ?? "");
  const [output, setOutput] = useState("");
  const [showOutput, setShowOutput] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>(() => initialDraft?.submissions ?? []);
  const [roundCompleted, setRoundCompleted] = useState(() => currentUser?.status === "Coding round completed" || currentUser?.status === "Competition submitted");
  const [timeLeft, setTimeLeft] = useState(CODING_TIME);
  const [isRunning, setIsRunning] = useState(false);
  const [inputValue, setInputValue] = useState(() => initialDraft?.inputValue ?? "");
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isCompletingCoding, setIsCompletingCoding] = useState(false);
  const [isFinalizingCompetition, setIsFinalizingCompetition] = useState(false);
  const [showFinalCompetitionDialog, setShowFinalCompetitionDialog] = useState(false);
  const [editorTheme, setEditorTheme] = useState<"dark" | "light">("dark");
  const [draftStatus, setDraftStatus] = useState<"Saving…" | "Saved locally">("Saved locally");
  const [draftSavedAt, setDraftSavedAt] = useState<number | null>(initialDraft?.savedAt ?? null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const codingProgressStartedRef = useRef(false);
  const participantIdentity = useMemo(() => currentUser ? { participantId: currentUser.id, participantEmail: currentUser.email } : null, [currentUser?.id, currentUser?.email]);
  const submissionStateQuery = trpc.competition.getSubmissionState.useQuery(participantIdentity ?? { participantId: "unavailable", participantEmail: "unavailable@example.invalid" }, {
    enabled: Boolean(participantIdentity && currentUser?.status === "Competition submitted"),
    refetchInterval: 5_000,
    refetchOnWindowFocus: true,
  });

  const problems = allProblems.filter(
    (p) => p.year === "All" || p.year === currentUser?.year
  );

  const qualified = (currentUser?.quizScore ?? 0) >= 15;
  const integrityParticipant = useMemo(() => currentUser ? {
    participantId: currentUser.id,
    participantName: currentUser.name,
    participantEmail: currentUser.email,
  } : null, [currentUser?.email, currentUser?.id, currentUser?.name]);
  const integrity = useIntegrityMonitor({
    participant: integrityParticipant,
    round: "Coding",
    active: Boolean(currentUser && qualified && !roundCompleted),
  });

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!currentUser || roundCompleted) return;
    setDraftStatus("Saving…");
    const saveTimer = window.setTimeout(() => {
      const savedAt = Date.now();
      const draft: CodingDraft = { selectedLang, currentProblem, code, inputValue, submissions, savedAt };
      localStorage.setItem(`codiz_coding_draft_${currentUser.id}`, JSON.stringify(draft));
      setDraftSavedAt(savedAt);
      setDraftStatus("Saved locally");
    }, 600);
    return () => window.clearTimeout(saveTimer);
  }, [code, currentProblem, currentUser?.id, inputValue, roundCompleted, selectedLang, submissions]);

  useEffect(() => {
    if (submissionStateQuery.data?.roundStatus !== "Reopened by organizer" || currentUser?.status !== "Competition submitted") return;
    updateScore({ status: "Coding round started" });
    setRoundCompleted(false);
    codingProgressStartedRef.current = false;
    toast.info("Your submission has been reopened by the organizer. You may edit and submit again.");
  }, [currentUser?.status, submissionStateQuery.data?.roundStatus, updateScore]);

  useEffect(() => {
    if (!currentUser || !qualified || roundCompleted || integrity.isDisqualified || codingProgressStartedRef.current) return;
    codingProgressStartedRef.current = true;
    void reportCodingProgressMutation.mutateAsync({
      participantId: currentUser.id,
      participantName: currentUser.name,
      participantEmail: currentUser.email,
      participantYear: currentUser.year,
      stage: "In progress",
      submitted: submissions.length,
      solved: submissions.filter((submission) => submission.status === "Accepted").length,
      total: problems.length || 6,
    }).catch(() => undefined);
  }, [currentUser, integrity.isDisqualified, problems.length, qualified, reportCodingProgressMutation, roundCompleted, submissions]);

  useEffect(() => {
    if (currentUser && qualified && !roundCompleted && !integrity.isDisqualified) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            stopTimer();
            setRoundCompleted(true);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => stopTimer();
  }, [currentUser, qualified, roundCompleted, stopTimer, integrity.isDisqualified]);

  useEffect(() => {
    if (problems.length > 0 && currentProblem < problems.length) {
      const existingSubmission = submissions.find((s) => s.problemId === problems[currentProblem].id);
      if (!existingSubmission) {
        setCode(`// ${problems[currentProblem].title}\n// Language: ${selectedLang}\n\n${defaultTemplates[selectedLang] || ""}`);
      }
      setOutput("");
      setShowOutput(false);
    }
  }, [currentProblem, selectedLang]);

  useEffect(() => {
    if (problems.length > 0 && currentProblem < problems.length) {
      setCode(`// ${problems[currentProblem].title}\n// Language: ${selectedLang}\n\n${defaultTemplates[selectedLang] || ""}`);
    }
  }, [problems.length]);

  const handleRun = async () => {
    if (!code.trim()) {
      toast.error("Write some code first.");
      return;
    }
    setIsRunning(true);
    const problem = problems[currentProblem];

    const testInput = inputValue || problem.sampleInput;
    const result = await executeCode(code, selectedLang, testInput);

    if (result.status === "Runtime Error") {
      setOutput(`${result.errors}\n\n---\nExecution terminated with errors.`);
      toast.error(result.errors || "Runtime Error");
    } else if (result.status === "Time Limit Exceeded") {
      setOutput(`Time Limit Exceeded\nYour code took too long to execute. Optimize your solution.\nInput: ${testInput}\nExpected: ${problem.expectedOutput}`);
      toast.warning("Time limit exceeded!");
    } else {
      const isCorrect = checkAnswer(result.output, problem.expectedOutput);
      setOutput(`Output:\n${result.output}\n\n---\nTest Case: ${isCorrect ? "Passed" : "Failed"}\nInput: ${testInput}\nExpected: ${problem.expectedOutput}\nGot: ${result.output}`);
      if (isCorrect) {
        toast.success("Test case passed!");
      } else {
        toast.warning("Test case failed. Expected different output.");
      }
    }
    setShowOutput(true);
    setIsRunning(false);
  };

  const handleSubmit = async () => {
    if (!currentUser) { toast.error("Please sign in to submit."); return; }
    if (!code.trim()) { toast.error("Write some code before submitting."); return; }

    const problem = problems[currentProblem];
    if (!problem) return;

    const existingSub = submissions.find((s) => s.problemId === problem.id);
    if (existingSub) {
      toast.info(`You've already submitted "${problem.title}" as ${existingSub.status}.`);
      return;
    }

    setIsRunning(true);
    try {
      const result = await executeCode(code, selectedLang, problem.sampleInput);
      let status: Submission["status"];
      let points = 0;
      let outputText = "";

      if (result.status === "Runtime Error" || result.status === "Time Limit Exceeded") {
        status = "Runtime Error";
        outputText = `${result.status}: ${result.errors || result.output}`;
        toast.error(`Submission failed: ${result.status}`);
      } else if (checkAnswer(result.output, problem.expectedOutput)) {
        status = "Accepted";
        points = problem.points;
        outputText = `Output: ${result.output}\nExpected: ${problem.expectedOutput}\n\nResult: ACCEPTED! +${problem.points} points awarded`;
        toast.success(`"${problem.title}" accepted! +${problem.points} points!`);
      } else {
        status = "Wrong Answer";
        outputText = `Output: ${result.output}\nExpected: ${problem.expectedOutput}\n\nResult: Wrong Answer`;
        toast.warning(`"${problem.title}" — Wrong Answer`);
      }

      const submission: Submission = { problemId: problem.id, language: selectedLang, status, output: outputText, points, time: new Date().toLocaleTimeString() };
      const nextSubmissions = [...submissions, submission];
      setSubmissions(nextSubmissions);
      void reportCodingProgressMutation.mutateAsync({
        participantId: currentUser.id,
        participantName: currentUser.name,
        participantEmail: currentUser.email,
        participantYear: currentUser.year,
        stage: "In progress",
        submitted: nextSubmissions.length,
        solved: nextSubmissions.filter((entry) => entry.status === "Accepted").length,
        total: problems.length || 6,
      }).catch(() => undefined);
      setOutput(outputText);
      setShowOutput(true);
    } catch (err: any) {
      toast.error("Submission failed: " + err.message);
    } finally {
      setIsRunning(false);
    }
  };

  const buildCompetitionPayload = () => {
    if (!currentUser) return null;
    return {
      participantId: currentUser.id,
      participantName: currentUser.name,
      participantEmail: currentUser.email,
      participantYear: currentUser.year,
      mcqScore: currentUser.quizScore,
      mcqAccuracy: currentUser.accuracy,
      durationSeconds: Math.max(0, CODING_TIME - timeLeft),
      submissions: submissions.map(({ problemId, language, status, points }) => ({
        problemId,
        language: language as "C" | "C++" | "Python" | "Java",
        status,
        points,
      })),
    };
  };

  const handleCompleteCodingRound = async () => {
    const payload = buildCompetitionPayload();
    if (!payload || isCompletingCoding) return;

    const acceptedCount = submissions.filter((s) => s.status === "Accepted").length;
    const totalPoints = submissions.reduce((sum, s) => sum + s.points, 0);
    setIsCompletingCoding(true);

    try {
      await completeCodingMutation.mutateAsync(payload);

      stopTimer();
      updateScore({ solvedProblems: acceptedCount, status: "Coding round completed" });
      setRoundCompleted(true);
      setShowConfirmDialog(false);
      toast.success(`Coding round complete. Review your summary, then submit the full competition result.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to complete the coding round.";
      toast.error(message);
    } finally {
      setIsCompletingCoding(false);
    }
  };

  const handleFinalCompetitionSubmission = async () => {
    const payload = buildCompetitionPayload();
    if (!payload || isFinalizingCompetition) return;

    setIsFinalizingCompetition(true);
    try {
      await submitFinalMutation.mutateAsync(payload);
      stopTimer();
      updateScore({ status: "Competition submitted" });
      localStorage.removeItem(`codiz_coding_draft_${currentUser?.id}`);
      setShowFinalCompetitionDialog(false);
      setRoundCompleted(true);
      toast.success("Competition submitted successfully. Your final result is locked.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to submit the final competition result.";
      toast.error(message);
    } finally {
      setIsFinalizingCompetition(false);
    }
  };

  // Not logged in — Codiz Gate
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
                  <h1 className="text-2xl font-heading font-bold">Coding Round — <span className="text-cyan">Access Required</span></h1>
                  <p className="text-sm text-muted-foreground">Sign in to enter the arena and attempt the 6 coding challenges.</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3 mb-6">
                <div className="p-3 rounded-md bg-surface border border-border/50">
                  <Code2 className="w-4 h-4 text-cyan mb-1" />
                  <div className="font-mono font-bold text-xl">6</div>
                  <div className="text-xs text-muted-foreground">Problems</div>
                </div>
                <div className="p-3 rounded-md bg-surface border border-border/50">
                  <Clock className="w-4 h-4 text-cobalt mb-1" />
                  <div className="font-mono font-bold text-xl">60:00</div>
                  <div className="text-xs text-muted-foreground">Time Limit</div>
                </div>
                <div className="p-3 rounded-md bg-surface border border-border/50">
                  <BarChart3 className="w-4 h-4 text-success mb-1" />
                  <div className="font-mono font-bold text-xl">4</div>
                  <div className="text-xs text-muted-foreground">Languages</div>
                </div>
              </div>
              <Link href="/register">
                <button className="gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97] inline-flex items-center px-6 py-2.5 text-sm font-medium" style={{ clipPath: "polygon(0% 0%, 100% 0%, 95% 100%, 5% 100%)" }}>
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

  // Not qualified — Locked Gate
  if (!qualified) {
    return (
      <div className="flex-1 py-12 command-page">
        <div className="container max-w-4xl">
          <div className="command-panel command-grid relative p-8 rounded-lg border border-cyan/30 bg-cyan/5 overflow-hidden">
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
                  <h1 className="text-2xl font-heading font-bold">Coding Round — <span className="text-cyan">Locked</span></h1>
                  <p className="text-sm text-muted-foreground">Score 15+ in the MCQ round to unlock the coding challenges.</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 mb-6">
                <div className="p-4 rounded-md bg-surface border border-border/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Target className="w-4 h-4 text-cobalt" />
                    <span className="text-xs font-mono text-muted-foreground">YOUR MCQ SCORE</span>
                  </div>
                  <div className="font-mono font-bold text-2xl text-cobalt">{currentUser.quizScore}/{(() => { const allMcqs = getStoredMcqs(); return allMcqs.filter((q: any) => q.year === currentUser.year || q.year === "All").reduce((sum: number, q: any) => sum + (q.weight || 1), 0); })()}</div>
                  <div className="text-xs text-muted-foreground mt-1">Need 15+ to qualify</div>
                </div>
                <div className="p-4 rounded-md bg-surface border border-border/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Code2 className="w-4 h-4 text-muted-foreground" />
                    <span className="text-xs font-mono text-muted-foreground">CODING ROUND</span>
                  </div>
                  <div className="font-mono font-bold text-2xl text-muted-foreground">LOCKED</div>
                  <div className="text-xs text-muted-foreground mt-1">6 problems &middot; 60 minutes</div>
                </div>
              </div>
              <Link href="/quiz">
                <button className="gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97] inline-flex items-center px-6 py-2.5 text-sm font-medium" style={{ clipPath: "polygon(0% 0%, 100% 0%, 95% 100%, 5% 100%)" }}>
                  Go to MCQ Round
                  <ArrowRight className="w-4 h-4" />
                </button>
              </Link>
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
              The organizer has paused your competition access for an integrity review. Please contact the event organizer. You may continue only after they reinstate you.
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

  // Round completed
  if (roundCompleted) {
    const acceptedCount = submissions.filter((s) => s.status === "Accepted").length;
    const totalPoints = submissions.reduce((sum, s) => sum + s.points, 0);
    const totalTime = CODING_TIME - timeLeft;

    return (
      <div className="flex-1 py-12 command-page">
        <div className="container max-w-3xl">
          <div className="command-panel command-grid p-8 rounded-lg border text-center mb-8 bg-card border-border arena-glow">
            <Trophy className="w-16 h-16 text-cyan mx-auto mb-4" />
            <h1 className="text-3xl font-heading font-bold mb-2">Coding Round <span className="text-cyan">Complete</span></h1>
            <p className="text-sm text-muted-foreground">Review the combined round summary below, then use the final competition submission to lock your result.</p>
            <div className="grid grid-cols-3 gap-4 mt-6 mb-6">
              <div className="p-4 rounded-md bg-surface border border-border/30">
                <div className="font-mono font-bold text-2xl text-cyan">{acceptedCount}</div>
                <div className="text-xs text-muted-foreground">Accepted</div>
              </div>
              <div className="p-4 rounded-md bg-surface border border-border/30">
                <div className="font-mono font-bold text-2xl text-cobalt">{totalPoints}</div>
                <div className="text-xs text-muted-foreground">Total Points</div>
              </div>
              <div className="p-4 rounded-md bg-surface border border-border/30">
                <div className="font-mono font-bold text-2xl text-success">{formatTime(totalTime)}</div>
                <div className="text-xs text-muted-foreground">Time Taken</div>
              </div>
            </div>
            {submissions.length > 0 && (
              <div className="text-left mt-6">
                <h3 className="font-heading font-bold mb-3">Submission Summary</h3>
                <div className="space-y-2">
                  {submissions.map((sub, i) => {
                    const problem = problems.find((p) => p.id === sub.problemId);
                    return (
                      <div key={i} className="flex items-center justify-between p-3 rounded-md bg-surface border border-border/30">
                        <div className="flex items-center gap-3">
                          {sub.status === "Accepted" ? <CheckCircle2 className="w-5 h-5 text-success" /> : sub.status === "Wrong Answer" ? <XCircle className="w-5 h-5 text-danger" /> : <AlertCircle className="w-5 h-5 text-amber" />}
                          <div>
                            <div className="text-sm font-medium">{problem?.title || "Problem"}</div>
                            <div className="text-xs text-muted-foreground">{sub.language} &middot; {sub.time}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded text-xs font-mono font-bold ${sub.status === "Accepted" ? "bg-success/10 text-success" : sub.status === "Wrong Answer" ? "bg-danger/10 text-danger" : "bg-amber/10 text-amber"}`}>{sub.status}</span>
                          {sub.points > 0 && <span className="text-sm font-mono text-cyan">+{sub.points} pts</span>}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {currentUser?.status === "Competition submitted" ? (
              <div className="mt-6 p-4 rounded-md bg-success/10 border border-success/30 text-success text-sm font-medium">
                Competition submitted and locked. Your organizer can now view the final result.
              </div>
            ) : (
              <AlertDialog open={showFinalCompetitionDialog} onOpenChange={setShowFinalCompetitionDialog}>
                <AlertDialogTrigger asChild>
                  <Button className="mt-6 gap-2 bg-cyan text-background hover:bg-cyan-dim" style={{ clipPath: "polygon(0% 0%, 100% 0%, 95% 100%, 5% 100%)" }}>
                    <Flag className="w-4 h-4" /> Final Submit Competition
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card border-border">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2"><AlertCircle className="w-5 h-5 text-amber" /> Confirm Final Competition Submission</AlertDialogTitle>
                    <AlertDialogDescription className="text-muted-foreground">
                      This is your final step. Your MCQ score, coding score, and submitted solutions will be locked and shared with the organizer. You will not be able to change this result afterward.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Review Again</AlertDialogCancel>
                    <AlertDialogAction onClick={(event) => { event.preventDefault(); void handleFinalCompetitionSubmission(); }} disabled={isFinalizingCompetition} className="bg-cyan text-background hover:bg-cyan-dim">
                      {isFinalizingCompetition ? "Submitting Competition..." : "Yes, Submit Everything"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <div className="flex gap-3 justify-center mt-6">
              <Link href="/leaderboard">
                <button className="gap-2 bg-cyan text-background hover:bg-cyan-dim inline-flex items-center px-6 py-2.5 text-sm font-medium" style={{ clipPath: "polygon(0% 0%, 100% 0%, 95% 100%, 5% 100%)" }}>
                  <Trophy className="w-4 h-4" /> View Leaderboard
                </button>
              </Link>
              <Link href="/dashboard">
                <button className="gap-2 border border-border hover:border-cyan/30 inline-flex items-center px-6 py-2.5 text-sm font-medium">
                  Go to Dashboard
                </button>
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

const problem = problems[currentProblem];

return (
<div className="flex-1 py-8 command-page">
<div className="container max-w-7xl">
        <div className="command-kicker mb-4">CODIZ // CODING ROUND / LIVE WORKSPACE</div>
        {integrity.lastWarning && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-amber/40 bg-amber/10 px-4 py-3 text-sm text-amber">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{integrity.lastWarning}</span>
            </div>
            <button onClick={integrity.clearWarning} className="font-mono text-xs underline underline-offset-2">Dismiss</button>
          </div>
        )}
<div className="mb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-2xl font-heading font-bold">Round 2: <span className="text-cyan">Codiz Arena</span></h1>
                <p className="text-muted-foreground text-sm">{problems.length} problems &middot; Choose your language &middot; Write, run, and submit</p>
              </div>
              <div className={`flex items-center gap-2 px-4 py-2 rounded-lg border font-mono ${
                timeLeft <= 120
                  ? "bg-danger/10 border-danger/30 text-danger animate-pulse"
                  : "bg-card border-border text-cobalt"
              }`}>
                <Clock className="w-4 h-4" />
                <span className="font-bold text-lg">{formatTime(timeLeft)}</span>
              </div>
              <div className="flex items-center gap-1.5 text-xs font-mono text-muted-foreground" title={draftSavedAt ? `Saved at ${new Date(draftSavedAt).toLocaleTimeString()}` : undefined}>
                <Save className={`w-3.5 h-3.5 ${draftStatus === "Saving…" ? "text-cobalt animate-pulse" : "text-success"}`} />
                <span>{draftStatus}</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <AlertDialog open={showFinalCompetitionDialog} onOpenChange={setShowFinalCompetitionDialog}>
                <AlertDialogTrigger asChild>
                  <Button className="command-button gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]">
                    <Send className="w-4 h-4" />
                    Final Submit Competition
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card border-border">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2"><AlertCircle className="w-5 h-5 text-amber" /> Submit Current Competition Result?</AlertDialogTitle>
                    <AlertDialogDescription className="text-muted-foreground">
                      You can submit the event now, even after completing only one coding problem. Your current MCQ score and every coding submission made so far will be locked. You cannot add or change answers afterward.
                      <div className="mt-3 p-3 rounded-md bg-cyan/10 border border-cyan/20 text-sm font-mono">
                        <p>Submitted coding problems: <span className="text-cyan font-bold">{submissions.length}</span> / {problems.length}</p>
                        <p className="mt-1">Accepted: <span className="text-success font-bold">{submissions.filter((s) => s.status === "Accepted").length}</span></p>
                    <p className="mt-1">Current coding points: <span className="text-cyan font-bold">{submissions.reduce((sum, s) => sum + s.points, 0)}</span></p>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Continue Coding</AlertDialogCancel>
                    <AlertDialogAction onClick={(event) => { event.preventDefault(); void handleFinalCompetitionSubmission(); }} disabled={isFinalizingCompetition} className="bg-cyan text-background hover:bg-cyan-dim">
                      {isFinalizingCompetition ? "Submitting Competition..." : "Yes, Submit Everything Now"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="command-button gap-2 border-cyan/40 text-cyan hover:bg-cyan/10 hover:text-cyan">
                    <Flag className="w-4 h-4" />
                    Complete Coding Round
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-card border-border">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="flex items-center gap-2">
                      <AlertCircle className="w-5 h-5 text-amber" />
                      Confirm Coding Round Completion
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-muted-foreground">
                      Are you sure you want to complete the coding round? You can review this summary before using the separate final competition submission to lock all results.
                      <div className="mt-3 p-3 rounded-md bg-amber/10 border border-amber/20">
                        <p className="text-sm font-mono">
                          Accepted: <span className="text-success font-bold">{submissions.filter((s) => s.status === "Accepted").length}</span> / {problems.length}
                          &nbsp;&middot;&nbsp;
                          Total Points: <span className="text-cyan font-bold">{submissions.reduce((sum, s) => sum + s.points, 0)}</span>
                        </p>
                      </div>
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Go Back</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={(event) => {
                        event.preventDefault();
                        void handleCompleteCodingRound();
                      }}
                      disabled={isCompletingCoding}
                      className="bg-cyan text-background hover:bg-cyan-dim"
                    >
                      {isCompletingCoding ? "Completing Coding Round..." : "Yes, Complete Coding Round"}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-[1fr,340px] gap-6">
          {/* Problem + Editor */}
          <div className="space-y-4">
            {problem && (
              <div className="command-panel command-frame p-5 rounded-lg bg-card border border-border arena-glow">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-heading font-bold text-lg">{problem.title}</h2>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded text-xs font-mono font-bold border ${difficultyColors[problem.difficulty]}`}>{problem.difficulty}</span>
                    <span className="px-3 py-1 rounded bg-cyan/10 text-cyan text-xs font-mono border border-cyan/20">{problem.points} pts</span>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3 leading-relaxed">{problem.description}</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-md bg-surface border border-border/50">
                    <span className="text-xs text-muted-foreground font-mono">Sample Input</span>
                    <div className="font-mono text-sm mt-1">{problem.sampleInput || "—"}</div>
                  </div>
                  <div className="p-3 rounded-md bg-surface border border-border/50">
                    <span className="text-xs text-muted-foreground font-mono">Expected Output</span>
                    <div className="font-mono text-sm mt-1">{problem.expectedOutput || "—"}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Editor */}
            <div className="command-panel command-frame rounded-lg bg-card border border-border arena-glow p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-mono text-muted-foreground">Code Editor</span>
                  <button
                    onClick={() => setEditorTheme(editorTheme === "dark" ? "light" : "dark")}
                    className="p-1.5 rounded-md border border-border hover:border-cyan/30 transition-colors"
                    title={`Switch to ${editorTheme === "dark" ? "light" : "dark"} mode`}
                  >
                    {editorTheme === "dark" ? <Sun className="w-3.5 h-3.5 text-cyan" /> : <Moon className="w-3.5 h-3.5 text-cyan" />}
                  </button>
                </div>
                <Select value={selectedLang} onValueChange={setSelectedLang}>
                  <SelectTrigger className="w-36 bg-surface border-border text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((lang) => (
                      <SelectItem key={lang} value={lang}>{lang}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="rounded-md overflow-hidden border border-border">
                <Editor
                  height="340px"
                  language={monacoLanguages[selectedLang] || "python"}
                  theme={editorTheme === "dark" ? "vs-dark" : "light"}
                  value={code}
                  onChange={(value) => setCode(value || "")}
                  options={{
                    fontSize: 14,
                    fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                    minimap: { enabled: false },
                    scrollBeyondLastLine: false,
                    lineNumbers: "on",
                    renderLineHighlight: "line",
                    automaticLayout: true,
                    tabSize: 4,
                    wordWrap: "on",
                    padding: { top: 12, bottom: 12 },
                    smoothScrolling: true,
                    cursorBlinking: "smooth",
                    cursorStyle: "line",
                    matchBrackets: "always",
                    autoClosingBrackets: "always",
                    autoClosingOvertype: "always",
                    autoClosingQuotes: "always",
                    bracketPairColorization: { enabled: true },
                    suggestOnTriggerCharacters: true,
                    quickSuggestions: true,
                  }}
                />
              </div>
              <div className="mt-3 flex items-center gap-2">
                <Input
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Custom input (optional, uses sample input if empty)"
                  className="bg-surface border-border text-sm font-mono flex-1"
                />
              </div>
              <div className="flex items-center gap-3 mt-3">
                <Button onClick={handleRun} variant="outline" className="gap-2" disabled={isRunning}>
                  <Play className="w-4 h-4" />
                  {isRunning ? "Running..." : "Run"}
                </Button>
                <Button onClick={handleSubmit} className="command-button gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]" disabled={isRunning}>
                  <Send className="w-4 h-4" />
                  Submit Solution
                </Button>
              </div>
            </div>

            {/* Output Console */}
            <div className="command-panel command-frame rounded-lg border border-border bg-background p-4 min-h-[120px]">
              <div className="flex items-center gap-2 mb-2">
                <Terminal className="w-4 h-4 text-cyan" />
                <span className="text-xs font-mono text-muted-foreground">Output Console</span>
                {showOutput && <span className="text-xs text-cyan ml-auto">Executed</span>}
              </div>
              {showOutput ? (
                <pre className="font-mono text-sm whitespace-pre-wrap text-foreground">{output}</pre>
              ) : (
                <pre className="font-mono text-sm whitespace-pre-wrap text-muted-foreground/50">
                  {"// Output will appear here after you run or submit your code.\n// Use the Run button to test, or Submit to finalize."}
                </pre>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="command-rail space-y-4">
            {/* Timer */}
            <div className={`command-timer command-frame p-5 rounded-lg border text-center ${timeLeft <= 120 ? "bg-danger/10 border-danger/30 animate-pulse" : "bg-card border-border arena-glow"}`}>
              <Clock className={`w-6 h-6 mx-auto mb-2 ${timeLeft <= 120 ? "text-danger" : "text-cyan"}`} />
              <div className={`command-timer-value font-mono font-bold ${timeLeft <= 120 ? "text-danger" : "text-cyan"}`}>{formatTime(timeLeft)}</div>
              <div className="text-xs text-muted-foreground mt-1">Time Remaining</div>
            </div>

            {/* Problem Navigator */}
            <div className="command-panel command-frame command-progress-rail p-5 rounded-lg bg-card border border-border arena-glow">
              <h3 className="font-heading font-bold text-sm mb-4">Problems</h3>
              <div className="space-y-2">
                {problems.map((p, i) => {
                  const sub = submissions.find((s) => s.problemId === p.id);
                  return (
                    <button
                      key={p.id}
                      onClick={() => setCurrentProblem(i)}
                      className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all duration-150 text-left ${
                        i === currentProblem
                          ? "border-cyan bg-cyan/10"
                          : sub?.status === "Accepted"
                          ? "border-success/30 bg-success/5"
                          : sub?.status === "Wrong Answer"
                          ? "border-danger/30 bg-danger/5"
                          : "border-border bg-surface hover:border-cyan/20"
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className={`w-6 h-6 rounded flex items-center justify-center text-xs font-mono font-bold ${
                          i === currentProblem ? "bg-cyan text-background" : sub?.status === "Accepted" ? "bg-success/20 text-success" : sub?.status === "Wrong Answer" ? "bg-danger/20 text-danger" : "bg-surface-elevated text-muted-foreground"
                        }`}>{i + 1}</span>
                        <div>
                          <div className="text-sm font-medium">{p.title}</div>
                          <div className="text-xs text-muted-foreground">{p.difficulty}</div>
                        </div>
                      </div>
                      {sub && (sub.status === "Accepted" ? <CheckCircle2 className="w-4 h-4 text-success" /> : sub.status === "Wrong Answer" ? <XCircle className="w-4 h-4 text-danger" /> : <AlertCircle className="w-4 h-4 text-amber" />)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Summary */}
            <div className="command-panel command-frame p-5 rounded-lg bg-card border border-border">
              <h3 className="font-heading font-bold text-sm mb-3">Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Accepted</span>
                  <span className="font-mono font-bold text-success">{submissions.filter((s) => s.status === "Accepted").length}/{problems.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Wrong Answer</span>
                  <span className="font-mono font-bold text-danger">{submissions.filter((s) => s.status === "Wrong Answer").length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Points</span>
                  <span className="font-mono font-bold text-cyan">{submissions.reduce((sum, s) => sum + s.points, 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Language</span>
                  <span className="font-mono">{selectedLang}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
