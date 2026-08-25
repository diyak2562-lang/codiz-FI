/*
 * Codiz — Admin Panel
 * Codiz Design: Only visible to admin users.
 * Manage MCQs, coding problems, and view participant data.
 */
import { useState } from "react";
import { useAuth, getStoredMcqs, getStoredProblems, saveMcqs, saveProblems } from "@/contexts/AuthContext";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Select as SelectRadix,
  SelectContent as SelectContentRadix,
  SelectItem as SelectItemRadix,
  SelectTrigger as SelectTriggerRadix,
  SelectValue as SelectValueRadix,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { IntegrityTab, type IntegrityReview } from "@/components/IntegrityTab";
import { toast } from "sonner";
import {
  Shield,
  Plus,
  Trash2,
  Users,
  BookOpen,
  Code2,
  Download,
  Upload,
  Lock,
  Trophy,
  RotateCcw,
  ShieldAlert,
} from "lucide-react";

interface Mcq {
  year: string;
  topic: string;
  text: string;
  options: string[];
  answer: number;
}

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

type FinalCompetitionResult = {
  id: number;
  participantId: string;
  participantName: string;
  participantEmail: string;
  participantYear: "1st" | "2nd" | "3rd";
  mcqScore: number;
  mcqAccuracy: number;
  codingScore: number;
  solvedProblems: number;
  submittedProblemCount: number;
  totalProblems: number;
  durationSeconds: number;
  roundStatus: string;
  submittedAt: Date;
};

type ParticipantTracking = {
  id: number;
  participantId: string;
  participantName: string;
  participantEmail: string;
  participantYear: "1st" | "2nd" | "3rd";
  registeredAt: Date;
  mcqStage: "Not started" | "In progress" | "Completed";
  mcqAnswered: number;
  mcqTotal: number;
  mcqScore: number;
  mcqAccuracy: number;
  codingStage: "Not started" | "In progress" | "Completed" | "Submitted";
  codingSubmitted: number;
  codingSolved: number;
  codingTotal: number;
  integrityEventCount: number;
  latestIntegrityEvent: { eventType: string; round: string; recordedAt: Date } | null;
  isDisqualified: boolean;
  lastActivityAt: Date;
};

export default function Admin() {
  const { currentUser, isAdminAuthLoading } = useAuth();
  const finalResultsQuery = trpc.competition.listFinalResults.useQuery(undefined, {
    enabled: currentUser?.role === "admin",
    refetchInterval: 5_000,
    refetchOnWindowFocus: true,
  });
  const leaderboardSettingsQuery = trpc.competition.getLeaderboardSettings.useQuery(undefined, {
    enabled: currentUser?.role === "admin",
  });
  const integrityReviewsQuery = trpc.competition.listIntegrityReview.useQuery(undefined, {
    enabled: currentUser?.role === "admin",
    refetchInterval: 5_000,
    refetchOnWindowFocus: true,
  });
  const participantTrackingQuery = trpc.registration.listParticipantTracking.useQuery(undefined, {
    enabled: currentUser?.role === "admin",
    refetchInterval: 5_000,
    refetchOnWindowFocus: true,
  });
  const setLeaderboardPublishedMutation = trpc.competition.setLeaderboardPublished.useMutation({
    onSuccess: (settings) => {
      leaderboardSettingsQuery.refetch();
      toast.success(settings.publicLeaderboardPublished ? "Public leaderboard published." : "Public leaderboard hidden from participants.");
    },
    onError: () => toast.error("Could not update leaderboard visibility. Please try again."),
  });
  const reopenSubmissionMutation = trpc.competition.reopenFinalSubmission.useMutation({
    onSuccess: () => {
      finalResultsQuery.refetch();
      toast.success("Submission reopened. The participant can edit and submit again.");
    },
    onError: (error) => toast.error(error.message || "Could not reopen this submission."),
  });
  const disqualifyParticipantMutation = trpc.competition.disqualifyParticipant.useMutation({
    onSuccess: () => {
      void integrityReviewsQuery.refetch();
      void finalResultsQuery.refetch();
      void participantTrackingQuery.refetch();
      toast.success("Participant access paused and result excluded from the public leaderboard.");
    },
    onError: (error) => toast.error(error.message || "Could not pause participant access."),
  });
  const reinstateParticipantMutation = trpc.competition.reinstateParticipant.useMutation({
    onSuccess: () => {
      void integrityReviewsQuery.refetch();
      void finalResultsQuery.refetch();
      void participantTrackingQuery.refetch();
      toast.success("Participant access restored. Their competition session can continue.");
    },
    onError: (error) => toast.error(error.message || "Could not restore participant access."),
  });

  if (isAdminAuthLoading) {
    return (
      <div className="flex-1 py-20 command-page">
        <div className="container max-w-2xl text-center command-panel rounded-lg p-8">
          <p className="font-mono text-sm text-cyan">Verifying organizer session…</p>
        </div>
      </div>
    );
  }

  if (!currentUser || currentUser.role !== "admin") {
    return (
      <div className="flex-1 py-20 command-page">
        <div className="container max-w-2xl text-center command-panel rounded-lg p-8">
          <Lock className="w-16 h-16 text-cyan mx-auto mb-6" />
          <h1 className="text-3xl font-heading font-bold mb-4">
            Access <span className="text-cyan">Restricted</span>
          </h1>
          <p className="text-muted-foreground mb-6">
            This panel is only accessible to the event organizer. Please log in
            with admin credentials.
          </p>
          <Link href="/register">
            <Button className="gap-2 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]">
              Admin Login
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 py-12 command-page">
      <div className="container max-w-6xl">
        {/* Header */}
        <div className="command-page-header mb-10">
          <div className="command-kicker mb-4">ORGANIZER CONSOLE / LIVE CONTROL</div>
          <h1 className="text-3xl font-heading font-bold mb-3 flex items-center gap-3">
            <Shield className="w-8 h-8 text-cyan" />
            Codiz <span className="text-cyan">Control Room</span>
          </h1>
          <p className="text-muted-foreground">
            Admin Panel // manage competition content, monitor participants, and control event settings.
          </p>
        </div>

        <Tabs defaultValue="registrations" className="w-full">
          <TabsList className="command-tabs command-frame flex w-full max-w-full justify-start gap-1 overflow-x-auto mb-8 p-1">
            <TabsTrigger value="registrations" className="shrink-0 whitespace-nowrap px-3 text-xs sm:text-sm">
              <Users className="w-4 h-4 mr-2" />
              Registrations
            </TabsTrigger>
            <TabsTrigger value="participants" className="shrink-0 whitespace-nowrap px-3 text-xs sm:text-sm">
              <Users className="w-4 h-4 mr-2" />
              Leaderboard
            </TabsTrigger>
            <TabsTrigger value="mcqs" className="shrink-0 whitespace-nowrap px-3 text-xs sm:text-sm">
              <BookOpen className="w-4 h-4 mr-2" />
              MCQs
            </TabsTrigger>
            <TabsTrigger value="problems" className="shrink-0 whitespace-nowrap px-3 text-xs sm:text-sm">
              <Code2 className="w-4 h-4 mr-2" />
              Problems
            </TabsTrigger>
            <TabsTrigger value="integrity" className="shrink-0 whitespace-nowrap px-3 text-xs sm:text-sm">
              <ShieldAlert className="w-4 h-4 mr-2" />
              Integrity
            </TabsTrigger>
            <TabsTrigger value="settings" className="shrink-0 whitespace-nowrap px-3 text-xs sm:text-sm">
              <Shield className="w-4 h-4 mr-2" />
              Settings
            </TabsTrigger>
          </TabsList>

          <TabsContent value="registrations">
            <RegistrationsTab
              registrations={(participantTrackingQuery.data ?? []) as ParticipantTracking[]}
              isLoading={participantTrackingQuery.isLoading}
              error={participantTrackingQuery.error?.message}
            />
          </TabsContent>

          <TabsContent value="participants">
            <ParticipantsTab
              results={(finalResultsQuery.data ?? []) as FinalCompetitionResult[]}
              isLoading={finalResultsQuery.isLoading}
              error={finalResultsQuery.error?.message}
              reopeningId={reopenSubmissionMutation.isPending ? reopenSubmissionMutation.variables?.resultId : undefined}
              onReopen={(resultId) => reopenSubmissionMutation.mutate({ resultId })}
            />
          </TabsContent>

          <TabsContent value="mcqs">
            <McqsTab />
          </TabsContent>

          <TabsContent value="problems">
            <ProblemsTab />
          </TabsContent>

          <TabsContent value="integrity">
            <IntegrityTab
              reviews={(integrityReviewsQuery.data ?? []) as IntegrityReview[]}
              isLoading={integrityReviewsQuery.isLoading}
              isUpdating={disqualifyParticipantMutation.isPending || reinstateParticipantMutation.isPending}
              onDisqualify={(participant, reason) => disqualifyParticipantMutation.mutate({ ...participant, reason })}
              onReinstate={(participant) => reinstateParticipantMutation.mutate(participant)}
            />
          </TabsContent>

          <TabsContent value="settings">
            <SettingsTab
              results={(finalResultsQuery.data ?? []) as FinalCompetitionResult[]}
              leaderboardPublished={leaderboardSettingsQuery.data?.publicLeaderboardPublished ?? false}
              settingsLoading={leaderboardSettingsQuery.isLoading}
              settingsUpdating={setLeaderboardPublishedMutation.isPending}
              onLeaderboardPublishedChange={(isPublished) => setLeaderboardPublishedMutation.mutate({ isPublished })}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function RegistrationsTab({ registrations, isLoading, error }: { registrations: ParticipantTracking[]; isLoading: boolean; error?: string }) {
  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-heading font-bold text-xl">Participant Tracker ({registrations.length})</h2>
          <p className="text-xs text-muted-foreground mt-1">Every registration appears immediately. MCQ, coding, and integrity activity refresh automatically while the event is running.</p>
        </div>
      </div>
      <div className="command-panel command-frame command-table rounded-lg bg-card border border-border arena-glow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Name</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Year</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">MCQ progress</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Coding progress</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Integrity</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Last activity</th>
              </tr>
            </thead>
            <tbody>
              {registrations.map((registration) => (
                <tr key={registration.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                  <td className="px-5 py-3 text-sm font-medium">{registration.participantName}</td>
                  <td className="px-5 py-3 text-sm font-mono text-cyan">{registration.participantYear}</td>
                  <td className="px-5 py-3 min-w-44">
                    <p className="text-xs font-semibold text-foreground">{registration.mcqStage}</p>
                    <p className="text-xs text-muted-foreground">{registration.mcqAnswered}/{registration.mcqTotal} answered · {registration.mcqScore} pts</p>
                  </td>
                  <td className="px-5 py-3 min-w-44">
                    <p className="text-xs font-semibold text-foreground">{registration.codingStage}</p>
                    <p className="text-xs text-muted-foreground">{registration.codingSubmitted}/{registration.codingTotal} submitted · {registration.codingSolved} solved</p>
                  </td>
                  <td className="px-5 py-3 min-w-44">
                    {registration.isDisqualified ? (
                      <p className="text-xs font-semibold text-danger">Access paused</p>
                    ) : registration.integrityEventCount > 0 ? (
                      <>
                        <p className="text-xs font-semibold text-amber">{registration.integrityEventCount} recorded event{registration.integrityEventCount === 1 ? "" : "s"}</p>
                        {registration.latestIntegrityEvent && <p className="text-xs text-muted-foreground">Latest: {registration.latestIntegrityEvent.eventType.replaceAll("_", " ")} ({registration.latestIntegrityEvent.round})</p>}
                      </>
                    ) : (
                      <p className="text-xs font-semibold text-success">No events</p>
                    )}
                  </td>
                  <td className="px-5 py-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(registration.lastActivityAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {isLoading && <div className="py-12 text-center"><p className="text-sm text-muted-foreground">Loading registered participants…</p></div>}
        {!isLoading && error && <div className="py-12 text-center"><p className="text-sm text-danger">Could not load registrations: {error}</p></div>}
        {!isLoading && !error && registrations.length === 0 && (
          <div className="py-12 text-center">
            <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No participants have registered through the event form yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function ParticipantsTab({ results, isLoading, error, reopeningId, onReopen }: { results: FinalCompetitionResult[]; isLoading: boolean; error?: string; reopeningId?: number; onReopen: (resultId: number) => void }) {

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="font-heading font-bold text-xl">Organizer Leaderboard ({results.length})</h2>
          <p className="text-xs text-muted-foreground mt-1">Detailed result audit. “Competition submitted” is a locked final result; “Coding round completed” still awaits the participant’s final confirmation.</p>
        </div>
      </div>

      <div className="command-panel command-frame command-table rounded-lg bg-card border border-border arena-glow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Rank</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Name</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Email</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Year</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">MCQ</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Accuracy</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Problems</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Coding</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Time Used</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Status</th>
                <th className="text-left px-5 py-3 font-heading font-bold text-xs text-muted-foreground uppercase">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result, index) => (
                <tr key={result.id} className="border-b border-border/30 hover:bg-accent/30 transition-colors">
                  <td className="px-5 py-3 text-sm font-mono font-bold text-cyan">#{index + 1}</td>
                  <td className="px-5 py-3 text-sm font-medium">{result.participantName}</td>
                  <td className="px-5 py-3 text-sm text-muted-foreground">{result.participantEmail}</td>
                  <td className="px-5 py-3 text-sm font-mono">{result.participantYear}</td>
                  <td className="px-5 py-3 text-sm font-mono text-cyan">{result.mcqScore}</td>
                  <td className="px-5 py-3 text-sm font-mono">{result.mcqAccuracy}%</td>
                  <td className="px-5 py-3 text-sm font-mono">{result.solvedProblems}/{result.totalProblems}</td>
                  <td className="px-5 py-3 text-sm font-mono text-cobalt">{result.codingScore} pts</td>
                  <td className="px-5 py-3 text-sm font-mono whitespace-nowrap">{formatDuration(Number(result.durationSeconds))}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2 min-w-[150px]">
                      <span className="px-2 py-1 rounded-full text-xs font-medium border bg-cyan/10 text-cyan border-cyan/20">{result.roundStatus}</span>
                      {result.roundStatus === "Competition submitted" && (
                        <Button size="sm" variant="outline" disabled={reopeningId === result.id} onClick={() => onReopen(result.id)} className="gap-1 border-cyan/35 px-2 text-cyan hover:bg-cyan/10 hover:text-cyan">
                          <RotateCcw className="w-3.5 h-3.5" />
                          {reopeningId === result.id ? "…" : "Reopen"}
                        </Button>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3 text-xs text-muted-foreground whitespace-nowrap">{new Date(result.submittedAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {isLoading && (
          <div className="py-12 text-center"><p className="text-sm text-muted-foreground">Loading submitted results…</p></div>
        )}

        {!isLoading && error && (
          <div className="py-12 text-center"><p className="text-sm text-danger">Could not load submitted results: {error}</p></div>
        )}

        {!isLoading && !error && results.length === 0 && (
          <div className="py-12 text-center">
            <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No final coding-round results have been submitted yet.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function formatDuration(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function McqsTab() {
  const [mcqs, setMcqs] = useState<Mcq[]>(() => getStoredMcqs() as Mcq[]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({
    year: "All",
    topic: "C",
    text: "",
    optionA: "",
    optionB: "",
    optionC: "",
    optionD: "",
    answer: 0,
    weight: 1,
  });

  const handleAdd = () => {
    if (!form.text.trim() || !form.optionA.trim() || !form.optionB.trim()) {
      toast.error("Please fill in the question and at least options A and B.");
      return;
    }
    const newMcq: Mcq = {
      year: form.year,
      topic: form.topic,
      text: form.text,
      options: [form.optionA, form.optionB, form.optionC, form.optionD],
      answer: form.answer,
      ...(form.weight === 2 ? { weight: 2 } : {}),
    } as any;
    const updated = [...mcqs, newMcq];
    setMcqs(updated);
    saveMcqs(updated);
    setForm({ year: "All", topic: "C", text: "", optionA: "", optionB: "", optionC: "", optionD: "", answer: 0, weight: 1 });
    setShowAddForm(false);
    toast.success("MCQ added successfully.");
  };

  const handleDelete = (index: number) => {
    const updated = mcqs.filter((_, i) => i !== index);
    setMcqs(updated);
    saveMcqs(updated);
    toast.success("MCQ deleted.");
  };

  const handleImport = () => {
    const json = prompt("Paste JSON array of MCQs:");
    if (!json) return;
    try {
      const imported = JSON.parse(json);
      if (Array.isArray(imported)) {
        const updated = [...mcqs, ...imported];
        setMcqs(updated);
        saveMcqs(updated);
        toast.success(`${imported.length} MCQs imported.`);
      }
    } catch {
      toast.error("Invalid JSON format.");
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading font-bold text-xl">MCQ Bank ({mcqs.length})</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleImport} className="gap-1">
            <Upload className="w-3.5 h-3.5" />
            Import
          </Button>
          <Button
            size="sm"
            onClick={() => setShowAddForm(!showAddForm)}
            className="gap-1 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]"
          >
            <Plus className="w-3.5 h-3.5" />
            Add MCQ
          </Button>
        </div>
      </div>

      {showAddForm && (
        <div className="command-panel p-6 rounded-lg bg-card border border-border arena-glow mb-6">
          <h3 className="font-heading font-bold mb-4">Add New MCQ</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Year</Label>
              <Select value={form.year} onValueChange={(v) => setForm({ ...form, year: v })}>
                <SelectTrigger className="bg-surface border-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Years</SelectItem>
                  <SelectItem value="1st">1st Year</SelectItem>
                  <SelectItem value="2nd">2nd Year</SelectItem>
                  <SelectItem value="3rd">3rd Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Topic</Label>
              <Select value={form.topic} onValueChange={(v) => setForm({ ...form, topic: v })}>
                <SelectTrigger className="bg-surface border-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="C">C</SelectItem>
                  <SelectItem value="Python">Python</SelectItem>
                  <SelectItem value="Java">Java</SelectItem>
                  <SelectItem value="MySQL">MySQL</SelectItem>
                  <SelectItem value="DSA">DSA</SelectItem>
                  <SelectItem value="C++">C++</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Question</Label>
              <Textarea
                value={form.text}
                onChange={(e) => setForm({ ...form, text: e.target.value })}
                className="bg-surface border-border"
                placeholder="Enter the question..."
              />
            </div>
            <div className="space-y-2">
              <Label>Option A</Label>
              <Input value={form.optionA} onChange={(e) => setForm({ ...form, optionA: e.target.value })} className="bg-surface border-border" />
            </div>
            <div className="space-y-2">
              <Label>Option B</Label>
              <Input value={form.optionB} onChange={(e) => setForm({ ...form, optionB: e.target.value })} className="bg-surface border-border" />
            </div>
            <div className="space-y-2">
              <Label>Option C</Label>
              <Input value={form.optionC} onChange={(e) => setForm({ ...form, optionC: e.target.value })} className="bg-surface border-border" />
            </div>
            <div className="space-y-2">
              <Label>Option D</Label>
              <Input value={form.optionD} onChange={(e) => setForm({ ...form, optionD: e.target.value })} className="bg-surface border-border" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Correct Answer</Label>
              <Select value={String(form.answer)} onValueChange={(v) => setForm({ ...form, answer: Number(v) })}>
                <SelectTrigger className="bg-surface border-border w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">A</SelectItem>
                  <SelectItem value="1">B</SelectItem>
                  <SelectItem value="2">C</SelectItem>
                  <SelectItem value="3">D</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Weight</Label>
              <Select value={String(form.weight)} onValueChange={(v) => setForm({ ...form, weight: Number(v) })}>
                <SelectTrigger className="bg-surface border-border w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 pt</SelectItem>
                  <SelectItem value="2">2 pts (Bonus)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <Button onClick={handleAdd} className="gap-1 bg-cyan text-background hover:bg-cyan-dim">
              <Plus className="w-4 h-4" />
              Save MCQ
            </Button>
            <Button variant="ghost" onClick={() => setShowAddForm(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* MCQ List */}
      <div className="command-panel command-grid rounded-lg bg-card border border-border overflow-hidden">
        <div className="max-h-[500px] overflow-y-auto">
          {mcqs.map((mcq, i) => (
            <div key={i} className="flex items-start gap-4 p-4 border-b border-border/30 hover:bg-accent/20 transition-colors">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-full bg-cyan/10 text-cyan text-xs font-mono border border-cyan/20">{mcq.year}</span>
                  <span className="px-2 py-0.5 rounded-full bg-surface text-muted-foreground text-xs font-mono border border-border/50">{mcq.topic}</span>
                  {(mcq as any).weight === 2 && (
                    <span className="px-2 py-0.5 rounded-full bg-cobalt/10 text-cobalt text-xs font-mono font-bold border border-cobalt/20">★ 2 pts</span>
                  )}
                </div>
                <p className="text-sm mb-2">{mcq.text}</p>
                <div className="grid grid-cols-2 gap-1">
                  {mcq.options.map((opt, j) => (
                    <span key={j} className={`text-xs px-2 py-1 rounded ${j === mcq.answer ? "bg-success/10 text-success font-medium" : "text-muted-foreground"}`}>
                      {String.fromCharCode(65 + j)}. {opt}
                    </span>
                  ))}
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(i)}
                className="text-destructive hover:text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ProblemsTab() {
  const [problems, setProblems] = useState<Problem[]>(() => getStoredProblems() as Problem[]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [form, setForm] = useState({
    year: "All",
    difficulty: "Easy" as "Easy" | "Medium" | "Hard",
    title: "",
    description: "",
    sampleInput: "",
    expectedOutput: "",
    points: 10,
  });

  const handleAdd = () => {
    if (!form.title.trim() || !form.description.trim()) {
      toast.error("Please fill in the title and description.");
      return;
    }
    const newProblem: Problem = {
      id: Math.random().toString(36).substring(2, 11),
      year: form.year,
      difficulty: form.difficulty,
      title: form.title,
      description: form.description,
      sampleInput: form.sampleInput,
      expectedOutput: form.expectedOutput,
      points: form.points,
    };
    const updated = [...problems, newProblem];
    setProblems(updated);
    saveProblems(updated);
    setForm({ year: "All", difficulty: "Easy", title: "", description: "", sampleInput: "", expectedOutput: "", points: 10 });
    setShowAddForm(false);
    toast.success("Problem added successfully.");
  };

  const handleDelete = (id: string) => {
    const updated = problems.filter((p) => p.id !== id);
    setProblems(updated);
    saveProblems(updated);
    toast.success("Problem deleted.");
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-heading font-bold text-xl">Coding Problems ({problems.length})</h2>
        <Button
          size="sm"
          onClick={() => setShowAddForm(!showAddForm)}
          className="gap-1 bg-cyan text-background hover:bg-cyan-dim transition-all duration-150 active:scale-[0.97]"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Problem
        </Button>
      </div>

      {showAddForm && (
        <div className="command-panel p-6 rounded-lg bg-card border border-border arena-glow mb-6">
          <h3 className="font-heading font-bold mb-4">Add New Problem</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select value={form.difficulty} onValueChange={(v) => setForm({ ...form, difficulty: v as any })}>
                <SelectTrigger className="bg-surface border-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Easy">Easy</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Year</Label>
              <Select value={form.year} onValueChange={(v) => setForm({ ...form, year: v })}>
                <SelectTrigger className="bg-surface border-border"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Years</SelectItem>
                  <SelectItem value="1st">1st Year</SelectItem>
                  <SelectItem value="2nd">2nd Year</SelectItem>
                  <SelectItem value="3rd">3rd Year</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Title</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="bg-surface border-border" />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>Description</Label>
              <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="bg-surface border-border" />
            </div>
            <div className="space-y-2">
              <Label>Sample Input</Label>
              <Input value={form.sampleInput} onChange={(e) => setForm({ ...form, sampleInput: e.target.value })} className="bg-surface border-border" />
            </div>
            <div className="space-y-2">
              <Label>Expected Output</Label>
              <Input value={form.expectedOutput} onChange={(e) => setForm({ ...form, expectedOutput: e.target.value })} className="bg-surface border-border" />
            </div>
            <div className="space-y-2">
              <Label>Points</Label>
              <Input type="number" value={form.points} onChange={(e) => setForm({ ...form, points: Number(e.target.value) })} className="bg-surface border-border w-24" />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <Button onClick={handleAdd} className="gap-1 bg-cyan text-background hover:bg-cyan-dim">
              <Plus className="w-4 h-4" />
              Save Problem
            </Button>
            <Button variant="ghost" onClick={() => setShowAddForm(false)}>Cancel</Button>
          </div>
        </div>
      )}

      {/* Problems List */}
      <div className="grid gap-3">
        {problems.map((p) => (
          <div key={p.id} className="flex items-start gap-4 p-4 rounded-lg bg-card border border-border hover:arena-glow transition-all">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <h3 className="font-heading font-bold">{p.title}</h3>
                <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold border ${
                  p.difficulty === "Easy" ? "bg-success/10 text-success border-success/20" :
                  p.difficulty === "Medium" ? "bg-amber/10 text-amber border-amber/20" :
                  "bg-danger/10 text-danger border-danger/20"
                }`}>
                  {p.difficulty}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-cyan/10 text-cyan text-xs font-mono border border-cyan/20">{p.points} pts</span>
                <span className="px-2 py-0.5 rounded-full bg-surface text-muted-foreground text-xs font-mono border border-border/50">{p.year}</span>
              </div>
              <p className="text-sm text-muted-foreground mb-2">{p.description}</p>
              <div className="flex gap-4 text-xs font-mono">
                <span className="text-muted-foreground">Input: <span className="text-foreground">{p.sampleInput || "—"}</span></span>
                <span className="text-muted-foreground">Output: <span className="text-foreground">{p.expectedOutput || "—"}</span></span>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDelete(p.id)}
              className="text-destructive hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}

function SettingsTab({ results, leaderboardPublished, settingsLoading, settingsUpdating, onLeaderboardPublishedChange }: {
  results: FinalCompetitionResult[];
  leaderboardPublished: boolean;
  settingsLoading: boolean;
  settingsUpdating: boolean;
  onLeaderboardPublishedChange: (isPublished: boolean) => void;
}) {

  return (
    <div>
      <h2 className="font-heading font-bold text-xl mb-6">Event Settings</h2>

      <div className="grid gap-6">
        <div className="p-6 rounded-lg bg-card border border-border arena-glow">
          <h3 className="font-heading font-bold mb-4">Event Statistics</h3>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="command-stat p-4 rounded-md bg-surface border border-border/30 text-center">
              <div className="font-mono font-bold text-2xl text-cyan">{results.length}</div>
              <div className="text-xs text-muted-foreground">Final Results</div>
            </div>
            <div className="command-stat p-4 rounded-md bg-surface border border-border/30 text-center">
              <div className="font-mono font-bold text-2xl text-success">
                {results.filter((result) => result.mcqScore >= 15).length}
              </div>
              <div className="text-xs text-muted-foreground">Qualified</div>
            </div>
            <div className="command-stat p-4 rounded-md bg-surface border border-border/30 text-center">
              <div className="font-mono font-bold text-2xl text-cobalt">
                {results.filter((result) => result.solvedProblems > 0).length}
              </div>
              <div className="text-xs text-muted-foreground">Coding Active</div>
            </div>
          </div>
        </div>

        <div className="command-panel p-6 rounded-lg bg-card border border-border">
          <h3 className="font-heading font-bold mb-4">Participant Leaderboard</h3>
          <div className="flex items-center justify-between gap-5 p-4 rounded-md bg-surface border border-border/30">
            <div>
              <div className="text-sm font-medium">Publish final rankings</div>
              <p className="text-xs text-muted-foreground mt-1">When off, participants see a results-pending message while organizer access remains available.</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <span className={`text-xs font-mono ${leaderboardPublished ? "text-success" : "text-cobalt"}`}>{leaderboardPublished ? "PUBLISHED" : "HIDDEN"}</span>
              <Switch
                checked={leaderboardPublished}
                disabled={settingsLoading || settingsUpdating}
                onCheckedChange={onLeaderboardPublishedChange}
                aria-label="Publish public leaderboard"
              />
            </div>
          </div>
        </div>

        <div className="command-panel p-6 rounded-lg bg-card border border-border">
          <h3 className="font-heading font-bold mb-4">Admin Access</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-md bg-surface border border-border/30">
              <div>
                <div className="text-sm font-medium">Username</div>
                <div className="font-mono text-sm">codiz_admin</div>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              The password is checked securely on the server and is not displayed in the dashboard. Share organizer access only with authorized event staff.
            </p>
          </div>
        </div>

        <div className="command-panel p-6 rounded-lg bg-card border border-border">
          <h3 className="font-heading font-bold mb-4">Export Data</h3>
          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => {
                const data = JSON.stringify(results, null, 2);
                const blob = new Blob([data], { type: "application/json" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "codiz-final-results.json";
                a.click();
                URL.revokeObjectURL(url);
              }}
              className="gap-2"
            >
              <Download className="w-4 h-4" />
              Export Final Results
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
