/*
 * Codiz — Rules Page
 * Codiz Design: Structured cards with angular accents.
 */
import { BookOpen, Timer, Code2, Trophy, AlertTriangle, CheckCircle2, Users, Shield } from "lucide-react";

export default function Rules() {
  return (
    <div className="flex-1 py-12 command-page">
      <div className="container max-w-4xl">
        <div className="command-page-header mb-10">
          <div className="command-kicker mb-4">EVENT PROTOCOL / READ BEFORE ENTRY</div>
          <h1 className="text-3xl lg:text-4xl font-heading font-bold mb-3">
            Competition <span className="text-cyan">Rules</span>
          </h1>
          <p className="text-muted-foreground">
            Read carefully before entering Codiz. Fair play ensures a fair fight.
          </p>
        </div>

        {/* General Rules */}
        <div className="mb-10">
          <h2 className="font-heading font-bold text-xl mb-5 flex items-center gap-2">
            <Shield className="w-5 h-5 text-cyan" />
            General Rules
          </h2>
          <div className="command-panel command-frame rounded-lg p-5 grid gap-3">
            <RuleItem text="This is an individual event. Each participant competes alone." />
            <RuleItem text="Participants must register with their college email and select their academic year." />
            <RuleItem text="No collaboration or discussion with other participants during the rounds." />
            <RuleItem text="Internet usage for searching answers is not permitted during the MCQ round." />
            <RuleItem text="During an active round, tab changes, loss of window focus, and attempts to copy, cut, paste, select text, or open the context menu are blocked and recorded for organizer review." />
            <RuleItem text="The organizer reviews recorded integrity events and may pause competition access. If an event was accidental, the organizer may reinstate the participant." />
            <RuleItem text="All submissions are final. You cannot change your answers after the timer ends." />
          </div>
        </div>

        {/* Round 1 Rules */}
        <div className="mb-10">
          <h2 className="font-heading font-bold text-xl mb-5 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-cyan" />
            Round 1: MCQ Sprint
          </h2>
          <div className="command-panel command-frame rounded-lg p-5 grid gap-3">
            <RuleItem text="Round 1 consists of 20 multiple-choice questions." />
            <RuleItem text="Questions are tailored to your year: 1st year (C, Python), 2nd year (MySQL, Python, DSA), 3rd year (Java, Python, MySQL)." />
            <RuleItem text="You have 10 minutes to complete all questions. The timer starts when you click 'Start Quiz'." />
            <RuleItem text="Each correct answer earns 1 point. No negative marking." />
            <RuleItem text="A score of 15 or above qualifies you for Round 2." />
            <RuleItem text="In case of a tie, the participant with the faster completion time ranks higher." />
          </div>
        </div>

        {/* Round 2 Rules */}
        <div className="mb-10">
          <h2 className="font-heading font-bold text-xl mb-5 flex items-center gap-2">
            <Code2 className="w-5 h-5 text-cobalt" />
            Round 2: Codiz Arena
          </h2>
          <div className="command-panel command-frame rounded-lg p-5 grid gap-3">
            <RuleItem text="Round 2 consists of 6 coding problems: 2 Easy, 2 Medium, 2 Hard." />
            <RuleItem text="Time limit: 60 minutes. The timer starts when you enter the coding round." />
            <RuleItem text="You can choose any language: C, C++, Python, or Java." />
            <RuleItem text="Use the built-in code editor to write, run, and submit your solutions." />
            <RuleItem text="Each problem has sample input and expected output for reference." />
            <RuleItem text="Scoring: Easy = 10 pts, Medium = 20 pts, Hard = 30 pts. Total = 120 pts." />
            <RuleItem text="You can attempt problems in any order." />
          </div>
        </div>

        {/* Leaderboard Rules */}
        <div className="mb-10">
          <h2 className="font-heading font-bold text-xl mb-5 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-cyan" />
            Leaderboard & Ranking
          </h2>
          <div className="command-panel command-frame rounded-lg p-5 grid gap-3">
            <RuleItem text="The leaderboard updates in real-time after each round." />
            <RuleItem text="Rankings are based on total score (MCQ + Coding)." />
            <RuleItem text="Tie-breakers: Higher MCQ score → Faster completion time → Earlier submission." />
          </div>
        </div>

        {/* Important Notes */}
        <div className="command-panel command-frame p-6 rounded-lg bg-amber/5 border border-amber/20">
          <h2 className="font-heading font-bold text-lg mb-4 flex items-center gap-2 text-amber">
            <AlertTriangle className="w-5 h-5" />
            Important Notes
          </h2>
          <div className="grid gap-3">
            <RuleItem text="Do not refresh or close the browser during a round — your progress may be lost." />
            <RuleItem text="If you face any technical issues, contact the admin immediately." />
            <RuleItem text="The admin has the authority to disqualify any participant for unfair practices." />
          </div>
        </div>
      </div>
    </div>
  );
}

function RuleItem({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-3 py-2">
      <CheckCircle2 className="w-4 h-4 text-cyan mt-1 shrink-0" />
      <span className="text-sm leading-relaxed">{text}</span>
    </div>
  );
}
