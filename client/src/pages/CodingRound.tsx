/*
 * Code Arena — Coding Round
 * Arena Circuit Design: Full-width editor layout with problem panel,
 * language selector, output window, run & submit buttons.
 */
import { useState, useEffect } from "react";
import { useAuth, getStoredProblems } from "@/contexts/AuthContext";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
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
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Lock,
  ArrowRight,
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

const LANGUAGES = ["C", "C++", "Python", "Java"];

const difficultyColors: Record<string, string> = {
  Easy: "bg-success/15 text-success border-success/30",
  Medium: "bg-amber/15 text-amber border-amber/30",
  Hard: "bg-danger/15 text-danger border-danger/30",
};

const defaultTemplates: Record<string, string> = {
  C: `#include <stdio.h>

int main() {
    // Write your solution here
    
    return 0;
}`,
  "C++": `#include <iostream>
using namespace std;

int main() {
    // Write your solution here
    
    return 0;
}`,
  Python: `# Write your solution here
# Example:
# n = int(input())
# print(n * 2)

`,
  Java: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        // Write your solution here
        
    }
}`,
};

export default function CodingRound() {
  const { currentUser, updateScore } = useAuth();
  const [allProblems] = useState<Problem[]>(() => getStoredProblems() as Problem[]);
  const [selectedLang, setSelectedLang] = useState("Python");
  const [currentProblem, setCurrentProblem] = useState(0);
  const [code, setCode] = useState("");
  const [output, setOutput] = useState("Execution panel ready. Select a problem and write your solution.");
  const [solvedIds, setSolvedIds] = useState<Set<string>>(new Set());

  // Filter problems by user's year
  const problems = allProblems.filter(
    (p) => p.year === "All" || p.year === currentUser?.year
  );

  const qualified = (currentUser?.quizScore ?? 0) >= 15;

  useEffect(() => {
    if (problems.length > 0 && currentProblem < problems.length) {
      setCode(`// ${problems[currentProblem].title}\n// Language: ${selectedLang}\n\n${defaultTemplates[selectedLang] || ""}`);
      setOutput("Execution panel ready. Write your solution and click Run.");
    }
  }, [currentProblem, selectedLang]);

  // Also reset when problems change
  useEffect(() => {
    if (problems.length > 0 && currentProblem < problems.length) {
      setCode(`// ${problems[currentProblem].title}\n// Language: ${selectedLang}\n\n${defaultTemplates[selectedLang] || ""}`);
    }
  }, [problems.length]);

  const handleRun = () => {
    if (!code.trim()) {
      toast.error("Write some code first.");
      return;
    }
    const problem = problems[currentProblem];
    setOutput(
      `Running sample test for "${problem.title}"...\n\nInput: ${problem.sampleInput}\nExpected Output: ${problem.expectedOutput}\n\n---\nCode execution simulated.\n(Note: This is a frontend demo. In production, code would be executed on a backend sandbox.)`
    );
    toast.info("Code execution simulated (frontend-only demo).");
  };

  const handleSubmit = () => {
    if (!currentUser) {
      toast.error("Please sign in to submit.");
      return;
    }
    if (!code.trim()) {
      toast.error("Write some code before submitting.");
      return;
    }

    const problem = problems[currentProblem];
    if (!problem) return;

    if (solvedIds.has(problem.id)) {
      toast.info("You've already submitted this problem.");
      return;
    }

    const newSolved = new Set(solvedIds);
    newSolved.add(problem.id);
    setSolvedIds(newSolved);

    updateScore({
      solvedProblems: (currentUser.solvedProblems || 0) + 1,
      status: "Coding round started",
    });

    setOutput(
      `Solution submitted for "${problem.title}"!\nDifficulty: ${problem.difficulty} (${problem.points} pts)\nLanguage: ${selectedLang}\n\nStatus: Pending review by admin.\n(Note: Actual code evaluation requires a backend sandbox.)`
    );
    toast.success(`Solution submitted for "${problem.title}"!`);
  };

  if (!currentUser) {
    return (
      <div className="flex-1 py-20">
        <div className="container max-w-2xl text-center">
          <h1 className="text-3xl font-heading font-bold mb-4">
            Sign In to Access the <span className="text-cyan">Coding Round</span>
          </h1>
          <Link href="/register">
            <Button className="bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]">
              Sign In
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!qualified) {
    return (
      <div className="flex-1 py-20">
        <div className="container max-w-2xl text-center">
          <Lock className="w-16 h-16 text-amber mx-auto mb-6" />
          <h1 className="text-3xl font-heading font-bold mb-4">
            Coding Round <span className="text-amber">Locked</span>
          </h1>
          <p className="text-muted-foreground mb-6 max-w-md mx-auto">
            You need to score 15 or above in the MCQ round to unlock the coding
            challenges. Complete Round 1 first.
          </p>
          <div className="flex gap-3 justify-center">
            <Link href="/quiz">
              <Button className="gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]">
                Go to MCQ Round
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const problem = problems[currentProblem];

  return (
    <div className="flex-1 py-8">
      <div className="container max-w-7xl">
        <div className="mb-6">
          <h1 className="text-2xl font-heading font-bold">
            Round 2: <span className="text-amber">Coding Arena</span>
          </h1>
          <p className="text-muted-foreground text-sm">
            {problems.length} problems available &middot; Choose your language &middot; Write, run, and submit
          </p>
        </div>

        <div className="grid lg:grid-cols-[1fr,340px] gap-6">
          {/* Problem + Editor */}
          <div className="space-y-4">
            {/* Problem Description */}
            {problem && (
              <div className="p-5 rounded-lg bg-card border border-border arena-glow">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-heading font-bold text-lg">{problem.title}</h2>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${
                        difficultyColors[problem.difficulty]
                      }`}
                    >
                      {problem.difficulty}
                    </span>
                    <span className="px-3 py-1 rounded-full bg-cyan/10 text-cyan text-xs font-mono border border-cyan/20">
                      {problem.points} pts
                    </span>
                    {solvedIds.has(problem.id) && (
                      <span className="flex items-center gap-1 px-3 py-1 rounded-full bg-success/10 text-success text-xs font-mono border border-success/30">
                        <CheckCircle2 className="w-3 h-3" />
                        Solved
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-sm text-muted-foreground mb-3 leading-relaxed">
                  {problem.description}
                </p>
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
            <div className="rounded-lg bg-card border border-border arena-glow p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-mono text-muted-foreground">
                  Code Editor
                </span>
                <Select
                  value={selectedLang}
                  onValueChange={setSelectedLang}
                >
                  <SelectTrigger className="w-36 bg-surface border-border text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((lang) => (
                      <SelectItem key={lang} value={lang}>
                        {lang}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="font-mono text-sm min-h-[300px] bg-[#0a0f1a] text-foreground border-border focus-visible:ring-cyan resize-none"
                spellCheck={false}
                placeholder="// Write your solution here..."
              />
              <div className="flex items-center gap-3 mt-3">
                <Button
                  onClick={handleRun}
                  variant="outline"
                  className="gap-2"
                >
                  <Play className="w-4 h-4" />
                  Run
                </Button>
                <Button
                  onClick={handleSubmit}
                  className="gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]"
                >
                  <Send className="w-4 h-4" />
                  Submit Solution
                </Button>
              </div>
            </div>

            {/* Output Panel */}
            <div className="rounded-lg border border-border bg-[#0a0f1a] p-4 min-h-[120px]">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-3 h-3 rounded-full bg-cyan/50" />
                <span className="text-xs font-mono text-muted-foreground">Output Panel</span>
              </div>
              <pre className="font-mono text-sm whitespace-pre-wrap text-muted-foreground">
                {output}
              </pre>
            </div>
          </div>

          {/* Sidebar — Problem Navigator */}
          <div className="space-y-4">
            <div className="p-5 rounded-lg bg-card border border-border arena-glow">
              <h3 className="font-heading font-bold text-sm mb-4">Problems</h3>
              <div className="space-y-2">
                {problems.map((p, i) => (
                  <button
                    key={p.id}
                    onClick={() => setCurrentProblem(i)}
                    className={`w-full flex items-center justify-between p-3 rounded-lg border transition-all duration-150 text-left ${
                      i === currentProblem
                        ? "border-cyan bg-cyan/10"
                        : solvedIds.has(p.id)
                        ? "border-success/30 bg-success/5"
                        : "border-border bg-surface hover:border-cyan/20"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-6 h-6 rounded-md flex items-center justify-center text-xs font-mono font-bold ${
                          i === currentProblem
                            ? "bg-cyan text-background"
                            : solvedIds.has(p.id)
                            ? "bg-success/20 text-success"
                            : "bg-surface-elevated text-muted-foreground"
                        }`}
                      >
                        {i + 1}
                      </span>
                      <div>
                        <div className="text-sm font-medium">{p.title}</div>
                        <div className="text-xs text-muted-foreground">{p.difficulty}</div>
                      </div>
                    </div>
                    {solvedIds.has(p.id) && (
                      <CheckCircle2 className="w-4 h-4 text-success" />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="p-5 rounded-lg bg-card border border-border">
              <h3 className="font-heading font-bold text-sm mb-3">Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Solved</span>
                  <span className="font-mono font-bold">{solvedIds.size}/{problems.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Language</span>
                  <span className="font-mono">{selectedLang}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <span className="text-success font-medium">Coding Active</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
