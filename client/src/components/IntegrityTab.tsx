import { useState } from "react";
import { Ban, ShieldAlert, UserRoundCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type IntegrityReview = {
  participantId: string;
  participantName: string;
  participantEmail: string;
  isDisqualified: boolean;
  disqualificationReason: string | null;
  disqualifiedAt: Date | null;
  reinstatedAt: Date | null;
  events: Array<{
    id: number;
    round: "MCQ" | "Coding";
    eventType: string;
    recordedAt: Date;
  }>;
};

function formatEventType(eventType: string) {
  return eventType.replace(/_/g, " ").replace(/\b\w/g, letter => letter.toUpperCase());
}

export function IntegrityTab({
  reviews,
  isLoading,
  isUpdating,
  onDisqualify,
  onReinstate,
}: {
  reviews: IntegrityReview[];
  isLoading: boolean;
  isUpdating: boolean;
  onDisqualify: (participant: Pick<IntegrityReview, "participantId" | "participantName" | "participantEmail">, reason?: string) => void;
  onReinstate: (participant: Pick<IntegrityReview, "participantId" | "participantName" | "participantEmail">) => void;
}) {
  const [reasons, setReasons] = useState<Record<string, string>>({});

  return (
    <div>
      <div className="mb-6">
        <h2 className="font-heading font-bold text-xl flex items-center gap-2"><ShieldAlert className="h-5 w-5 text-cyan" /> Integrity Review</h2>
        <p className="text-xs text-muted-foreground mt-1">Every tab/focus change and blocked copy, cut, paste, selection, or context-menu attempt is shown here. Review the evidence before pausing a participant.</p>
      </div>

      <div className="space-y-4">
        {reviews.map((review) => {
          const participant = {
            participantId: review.participantId,
            participantName: review.participantName,
            participantEmail: review.participantEmail,
          };
          const reason = reasons[review.participantEmail] ?? "";

          return (
            <article key={review.participantEmail} className={`rounded-lg border p-5 ${review.isDisqualified ? "border-danger/40 bg-danger/5" : "border-border bg-card arena-glow"}`}>
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading font-bold">{review.participantName}</h3>
                    <span className={`rounded-full border px-2 py-0.5 text-xs font-mono ${review.isDisqualified ? "border-danger/30 bg-danger/10 text-danger" : "border-amber/30 bg-amber/10 text-amber"}`}>
                      {review.isDisqualified ? "Access paused" : `${review.events.length} recorded event${review.events.length === 1 ? "" : "s"}`}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{review.participantEmail}</p>
                  {review.isDisqualified && (
                    <p className="mt-3 text-sm text-danger">Paused {review.disqualifiedAt ? new Date(review.disqualifiedAt).toLocaleString() : ""}{review.disqualificationReason ? ` — ${review.disqualificationReason}` : ""}</p>
                  )}
                </div>

                <div className="flex min-w-[260px] flex-col gap-2">
                  {review.isDisqualified ? (
                    <Button size="sm" variant="outline" disabled={isUpdating} onClick={() => onReinstate(participant)} className="gap-2 border-success/40 text-success hover:bg-success/10 hover:text-success">
                      <UserRoundCheck className="h-4 w-4" /> Reinstate Participant
                    </Button>
                  ) : (
                    <>
                      <Input value={reason} onChange={(event) => setReasons((current) => ({ ...current, [review.participantEmail]: event.target.value }))} maxLength={500} placeholder="Optional organizer note" />
                      <Button size="sm" variant="outline" disabled={isUpdating} onClick={() => onDisqualify(participant, reason || undefined)} className="gap-2 border-danger/40 text-danger hover:bg-danger/10 hover:text-danger">
                        <Ban className="h-4 w-4" /> Disqualify & Pause Access
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <details className="mt-4 rounded-md border border-border/70 bg-surface/50 px-3 py-2">
                <summary className="cursor-pointer text-xs font-mono text-cyan">View event timeline ({review.events.length})</summary>
                <ol className="mt-3 space-y-2">
                  {review.events.map((event) => (
                    <li key={event.id} className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                      <span className="font-mono text-foreground">{new Date(event.recordedAt).toLocaleString()}</span>
                      <span className="rounded bg-cyan/10 px-1.5 py-0.5 font-mono text-cyan">{event.round}</span>
                      <span>{formatEventType(event.eventType)}</span>
                    </li>
                  ))}
                </ol>
              </details>
            </article>
          );
        })}

        {isLoading && <div className="rounded-lg border border-border bg-card py-12 text-center text-sm text-muted-foreground">Loading integrity events…</div>}
        {!isLoading && reviews.length === 0 && <div className="rounded-lg border border-border bg-card py-12 text-center text-sm text-muted-foreground">No integrity events have been recorded yet.</div>}
      </div>
    </div>
  );
}
