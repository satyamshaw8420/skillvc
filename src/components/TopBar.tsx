import { useState } from "react";
import { useConnectionQualityIndicator, useParticipants } from "@livekit/components-react";
import { ConnectionQuality } from "livekit-client";
import { Check, Copy, Share2, Users } from "lucide-react";
import { useRoomState } from "../context/RoomContext";
import { useClipboard } from "../hooks/useClipboard";
import { useTimer } from "../hooks/useTimer";
import { InviteCard } from "./InviteCard";
import { Modal, StatusDot, cx } from "./ui";

const QUALITY_MAP: Record<ConnectionQuality, { tone: "lime" | "warn" | "danger" | "dim"; label: string }> = {
  [ConnectionQuality.Excellent]: { tone: "lime", label: "Excellent" },
  [ConnectionQuality.Good]: { tone: "lime", label: "Good" },
  [ConnectionQuality.Poor]: { tone: "warn", label: "Poor" },
  [ConnectionQuality.Lost]: { tone: "danger", label: "Lost" },
  [ConnectionQuality.Unknown]: { tone: "dim", label: "…" },
};

export function TopBar() {
  const { code, startedAt } = useRoomState();
  const timer = useTimer(startedAt);
  const { quality } = useConnectionQualityIndicator();
  const participants = useParticipants();
  const { copied, copy } = useClipboard();
  const [inviteOpen, setInviteOpen] = useState(false);
  const q = QUALITY_MAP[quality];

  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3">
      {/* left: code + live */}
      <div className="flex min-w-0 items-center gap-3">
        <button
          onClick={() => void copy(code)}
          aria-label="Room code copy karo"
          className={cx(
            "group flex items-center gap-2 rounded-ctl border px-2.5 py-1.5 font-mono text-[13px] font-bold tracking-[0.1em] transition-all duration-150 active:scale-95",
            copied
              ? "border-lime/50 bg-lime/10 text-lime"
              : "border-line bg-surface2 text-accent hover:border-accent/40",
          )}
        >
          {code}
          {copied ? <Check size={13} /> : <Copy size={13} className="text-faint transition-colors group-hover:text-accent" />}
        </button>
        <span className="flex items-center gap-1.5 rounded-ctl border border-danger/40 bg-danger/10 px-2 py-1">
          <StatusDot tone="danger" blink />
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-danger">Live</span>
        </span>
      </div>

      {/* center: timer */}
      <div className="flex items-baseline gap-2">
        <span className="tnum font-display text-2xl font-bold leading-none tracking-tight text-ink sm:text-3xl">
          {timer.label}
        </span>
      </div>

      {/* right: participants + quality + invite */}
      <div className="flex items-center gap-2.5">
        <span className="flex items-center gap-1.5 rounded-ctl border border-line bg-surface2 px-2 py-1.5 text-xs font-bold text-ink">
          <Users size={14} className="text-accent" />
          <span className="tnum">{participants.length}</span>
        </span>
        <span
          className="flex items-center gap-1.5 rounded-ctl border border-line bg-surface2 px-2 py-1.5"
          title={`Connection: ${q.label}`}
        >
          <StatusDot tone={q.tone} blink={q.tone === "danger"} />
          <span className="hidden font-mono text-[9px] uppercase tracking-[0.1em] text-dim sm:inline">{q.label}</span>
        </span>
        <button
          onClick={() => setInviteOpen(true)}
          className="flex items-center gap-1.5 rounded-ctl bg-accent px-3 py-1.5 text-xs font-bold text-accentink transition-all hover:brightness-110 active:scale-95"
        >
          <Share2 size={14} />
          Invite
        </button>
      </div>

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Invite participant" kicker="Share room">
        <InviteCard code={code} />
      </Modal>
    </div>
  );
}
