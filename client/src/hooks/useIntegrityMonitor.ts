import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { trpc } from "@/lib/trpc";

export type IntegrityRound = "MCQ" | "Coding";
export type IntegrityEventType =
  | "tab_hidden"
  | "window_blur"
  | "fullscreen_exit"
  | "copy_blocked"
  | "cut_blocked"
  | "paste_blocked"
  | "selection_blocked"
  | "context_menu_blocked";

type ParticipantIdentity = {
  participantId: string;
  participantName: string;
  participantEmail: string;
};

const eventMessages: Record<IntegrityEventType, string> = {
  tab_hidden: "You left the competition tab. This has been recorded for organizer review.",
  window_blur: "The competition window lost focus. This has been recorded for organizer review.",
  fullscreen_exit: "Fullscreen mode was exited. This has been recorded for organizer review.",
  copy_blocked: "Copying is disabled during this competition. This attempt has been recorded.",
  cut_blocked: "Cutting text is disabled during this competition. This attempt has been recorded.",
  paste_blocked: "Pasting is disabled during this competition. This attempt has been recorded.",
  selection_blocked: "Text selection is disabled during this competition. This attempt has been recorded.",
  context_menu_blocked: "The context menu is disabled during this competition. This attempt has been recorded.",
};

export function useIntegrityMonitor({
  participant,
  round,
  active,
}: {
  participant: ParticipantIdentity | null;
  round: IntegrityRound;
  active: boolean;
}) {
  const [lastWarning, setLastWarning] = useState<string | null>(null);
  const lastRecordedAt = useRef<Record<string, number>>({});
  const statusInput = useMemo(() => participant
    ? { participantId: participant.participantId, participantEmail: participant.participantEmail }
    : { participantId: "unavailable", participantEmail: "unavailable@example.invalid" }, [participant]);
  const statusQuery = trpc.competition.getIntegrityStatus.useQuery(statusInput, {
    enabled: Boolean(participant && active),
    refetchInterval: active ? 5_000 : false,
    refetchOnWindowFocus: true,
  });
  const reportMutation = trpc.competition.reportIntegrityEvent.useMutation({
    onSuccess: () => void statusQuery.refetch(),
  });

  const recordEvent = useCallback((eventType: IntegrityEventType) => {
    if (!active || !participant) return;

    const now = Date.now();
    const lastTime = lastRecordedAt.current[eventType] ?? 0;
    if (now - lastTime < 750) return;
    lastRecordedAt.current[eventType] = now;
    setLastWarning(eventMessages[eventType]);
    reportMutation.mutate({ ...participant, round, eventType });
  }, [active, participant, reportMutation, round]);

  useEffect(() => {
    if (!active || !participant) return;

    const onVisibilityChange = () => {
      if (document.hidden) recordEvent("tab_hidden");
    };
    const onWindowBlur = () => {
      window.setTimeout(() => {
        if (!document.hidden) recordEvent("window_blur");
      }, 0);
    };
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) recordEvent("fullscreen_exit");
    };
    const blockClipboard = (event: ClipboardEvent) => {
      event.preventDefault();
      recordEvent(event.type === "copy" ? "copy_blocked" : event.type === "cut" ? "cut_blocked" : "paste_blocked");
    };
    const blockSelection = (event: Event) => {
      event.preventDefault();
      recordEvent("selection_blocked");
    };
    const blockContextMenu = (event: MouseEvent) => {
      event.preventDefault();
      recordEvent("context_menu_blocked");
    };
    const blockShortcut = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      const eventType = key === "c" ? "copy_blocked" : key === "x" ? "cut_blocked" : key === "v" ? "paste_blocked" : null;
      if (!eventType) return;
      event.preventDefault();
      recordEvent(eventType);
    };

    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("copy", blockClipboard, true);
    document.addEventListener("cut", blockClipboard, true);
    document.addEventListener("paste", blockClipboard, true);
    document.addEventListener("selectstart", blockSelection, true);
    document.addEventListener("contextmenu", blockContextMenu, true);
    document.addEventListener("keydown", blockShortcut, true);

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("copy", blockClipboard, true);
      document.removeEventListener("cut", blockClipboard, true);
      document.removeEventListener("paste", blockClipboard, true);
      document.removeEventListener("selectstart", blockSelection, true);
      document.removeEventListener("contextmenu", blockContextMenu, true);
      document.removeEventListener("keydown", blockShortcut, true);
    };
  }, [active, participant, recordEvent]);

  return {
    isDisqualified: statusQuery.data?.isDisqualified ?? false,
    disqualificationReason: statusQuery.data?.disqualificationReason ?? null,
    lastWarning,
    clearWarning: () => setLastWarning(null),
  };
}
