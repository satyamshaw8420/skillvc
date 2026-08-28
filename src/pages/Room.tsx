import { motion } from "framer-motion";
import { ArrowLeft, Check, Copy, Link2 } from "lucide-react";
import { useSession } from "../context/SessionContext";
import { useToast } from "../components/Toast";
import { useClipboard } from "../hooks/useClipboard";
import { useTimer } from "../hooks/useTimer";
import { navigate } from "../lib/router";
import { normalizeRoomCode } from "../services/roomService";
import { Avatar, Badge, Button, StatusDot, cx } from "../components/ui";

/**
 * Room — Step 1/2 mein STANDBY shell.
 * Step 3/4: token endpoint + useRoomConfig · Step 6: device preview ·
 * Step 7: LiveKitRoom + VideoGrid · Step 8: ControlBar · Step 9: ChatDrawer.
 */

const ROADMAP = [
  { label: "Token endpoint (FastAPI)", step: "Step 3", tone: "warn" as const },
  { label: "Device preview gate", step: "Step 6", tone: "dim" as const },
  { label: "LiveKitRoom + VideoGrid", step: "Step 7", tone: "dim" as const },
  { label: "ControlBar + shortcuts", step: "Step 8", tone: "dim" as const },
  { label: "ChatDrawer (data channel)", step: "Step 9", tone: "dim" as const },
];

export default function Room({ code }: { code: string }) {
  const { name, role } = useSession();
  const { push } = useToast();
  const timer = useTimer(true);
  const codeClip = useClipboard();
  const linkClip = useClipboard();

  const normalized = normalizeRoomCode(code);
  const displayName = name.trim() || "Guest";

  if (!normalized) {
    return (
      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center justify-center px-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full rounded-card border border-danger/30 bg-surface p-8 text-center"
        >
          <Badge tone="danger">Invalid code</Badge>
          <h1 className="mt-4 font-display text-3xl font-bold text-ink">
            Yeh room code valid nahi hai
          </h1>
          <p className="mt-2 text-sm text-dim">
            <span className="font-mono text-[13px] text-danger">{code}</span> — expected format{" "}
            <span className="font-mono text-[13px] text-accent">SS-XXXX-XXXX</span> (8 chars, no
            0/O/1/l).
          </p>
          <Button variant="soft" className="mt-6" onClick={() => navigate("/")}>
            <ArrowLeft size={15} aria-hidden="true" />
            Lobby pe wapas
          </Button>
        </motion.div>
      </div>
    );
  }

  const inviteLink = `${window.location.origin}${window.location.pathname}#/room/${normalized}`;

  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 pb-8 sm:px-8">
      {/* ---------- room header ---------- */}
      <header className="flex flex-wrap items-center justify-between gap-4 py-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => navigate("/")}>
            <ArrowLeft size={15} aria-hidden="true" />
            Lobby
          </Button>
          <span className="hidden h-5 w-px bg-linesoft sm:block" aria-hidden="true" />
          <div className="flex items-center gap-2.5">
            <h1 className="font-mono text-xl font-bold tracking-[0.08em] text-ink sm:text-2xl">
              {normalized}
            </h1>
            <button
              onClick={async () => {
                const ok = await codeClip.copy(normalized);
                if (ok) push({ tone: "success", title: "Room code copied" });
              }}
              aria-label="Room code copy karo"
              className={cx(
                "flex h-8 w-8 items-center justify-center rounded-ctl border transition-all duration-150 active:scale-90",
                codeClip.copied
                  ? "border-lime/50 bg-lime/10 text-lime"
                  : "border-line bg-surface2 text-dim hover:border-accent/40 hover:text-accent",
              )}
            >
              {codeClip.copied ? <Check size={14} /> : <Copy size={14} />}
            </button>
          </div>
        </div>
        <Badge tone="warn">
          <StatusDot tone="warn" blink />
          Standby
        </Badge>
      </header>

      {/* ---------- shell ---------- */}
      <main className="grid flex-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-card border border-line bg-surface p-6 sm:p-8"
          aria-label="Room status"
        >
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-faint">
            Room shell // LiveKit connect pending
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Standby mode.
          </h2>

          {/* standby timer — bada display numeral */}
          <div className="mt-6 flex items-end gap-4">
            <span className="relative flex h-3 w-3">
              <span className="fx-ring absolute inset-0 rounded-full border-2 border-accent" aria-hidden="true" />
              <StatusDot tone="cyan" className="m-auto h-2 w-2" />
            </span>
            <p className="tnum font-display text-6xl font-bold leading-none tracking-tight text-ink sm:text-7xl">
              {timer.label}
            </p>
          </div>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.2em] text-faint">
            Standby elapsed · real LIVE timer connect ke baad (Step 7)
          </p>

          {/* you */}
          <div className="mt-7 flex items-center gap-3 rounded-panel border border-linesoft bg-surface2/60 p-4">
            <Avatar name={displayName} size={40} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-ink">{displayName}</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                Is room mein abhi akela participant
              </p>
            </div>
            <Badge tone={role === "mentor" ? "cyan" : "lime"}>{role}</Badge>
          </div>

          {/* wiring roadmap */}
          <div className="mt-7">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-faint">
              Is room mein wire hoga
            </p>
            <ul className="mt-2 divide-y divide-linesoft border-t border-linesoft">
              {ROADMAP.map((r) => (
                <li key={r.step} className="flex items-center justify-between py-2.5">
                  <span className="flex items-center gap-2.5 text-sm font-semibold text-ink">
                    <StatusDot tone={r.tone} blink={r.tone === "warn"} />
                    {r.label}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-faint">{r.step}</span>
                </li>
              ))}
            </ul>
          </div>
        </motion.section>

        {/* ---------- invite ---------- */}
        <motion.aside
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-card border border-line bg-surface p-6"
          aria-label="Invite"
        >
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-faint">Invite</p>
          <h3 className="mt-2 font-display text-xl font-bold text-ink">Dusra participant lao</h3>
          <p className="mt-2 text-[13px] leading-relaxed text-dim">
            Yeh link kisi bhi dusre browser tab ya device pe kholo. Real-time video + chat Step 7 mein
            wire hoga — tab tak dono tabs standby pe rahenge.
          </p>

          <Button
            variant="primary"
            size="lg"
            className="mt-5 w-full"
            onClick={async () => {
              const ok = await linkClip.copy(inviteLink);
              if (ok) push({ tone: "success", title: "Invite link copied", desc: "Dusre tab mein paste karo." });
            }}
          >
            {linkClip.copied ? (
              <>
                <Check size={17} aria-hidden="true" />
                Copied!
              </>
            ) : (
              <>
                <Link2 size={17} aria-hidden="true" />
                Copy invite link
              </>
            )}
          </Button>

          <p className="mt-3 truncate rounded-ctl border border-linesoft bg-surface2/60 px-3 py-2 font-mono text-[11px] text-faint">
            {inviteLink}
          </p>

          <div className="mt-5 rounded-panel border border-linesoft bg-surface2/60 p-4">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">
              End-to-end test — jab token server up ho
            </p>
            <ol className="mt-2.5 flex flex-col gap-1.5 font-mono text-[11px] leading-relaxed text-dim">
              <li>1. uvicorn token_server:app --port 8002</li>
              <li>2. .env → VITE_TOKEN_URL set karo</li>
              <li>3. Yeh link 2 tabs mein kholo</li>
            </ol>
          </div>
        </motion.aside>
      </main>

      <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-linesoft pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
        <span>Room {normalized} · localStorage mein saved</span>
        <span>Video + chat → Step 7</span>
      </footer>
    </div>
  );
}
