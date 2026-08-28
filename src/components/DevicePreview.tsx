import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  LogIn,
  Mic,
  MicOff,
  RefreshCw,
  XCircle,
} from "lucide-react";
import { Avatar, Badge, Button, StatusDot, cx } from "./ui";
import { useClipboard } from "../hooks/useClipboard";

function CmdLine({ label, cmd }: { label: string; cmd: string }) {
  const { copied, copy } = useClipboard();
  return (
    <div>
      <p className="font-mono text-[9px] font-medium uppercase tracking-[0.16em] text-faint">{label}</p>
      <div className="mt-1 flex items-center gap-1.5 rounded-ctl border border-linesoft bg-bg/60 pl-2.5 pr-1 py-1">
        <code className="flex-1 overflow-x-auto whitespace-nowrap font-mono text-[11px] text-accent">{cmd}</code>
        <button
          onClick={() => void copy(cmd)}
          aria-label={`${label} command copy karo`}
          className={cx(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition-all active:scale-90",
            copied ? "text-lime" : "text-dim hover:bg-surface3 hover:text-ink",
          )}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
        </button>
      </div>
    </div>
  );
}

type DeviceStatus = "idle" | "checking" | "granted" | "denied" | "unavailable";

interface DevicePreviewProps {
  name: string;
  role: "mentor" | "student";
  onEnter: () => void;
  tokenLoading: boolean;
  tokenError: string | null;
  onRetryToken: () => void;
}

function StatusLine({
  icon,
  label,
  status,
  onRetry,
}: {
  icon: React.ReactNode;
  label: string;
  status: DeviceStatus;
  onRetry: () => void;
}) {
  const meta: Record<DeviceStatus, { text: string; dot: "lime" | "warn" | "danger" | "dim" }> = {
    idle: { text: "Waiting", dot: "dim" },
    checking: { text: "Checking…", dot: "warn" },
    granted: { text: "Ready", dot: "lime" },
    denied: { text: "Permission denied", dot: "danger" },
    unavailable: { text: "No device found", dot: "danger" },
  };
  const m = meta[status];
  return (
    <div className="flex items-center justify-between rounded-ctl border border-linesoft bg-surface2/50 px-3 py-2">
      <span className="flex items-center gap-2.5 text-[13px] font-semibold text-ink">
        <span className={cx("transition-colors", status === "granted" ? "text-lime" : "text-dim")}>{icon}</span>
        {label}
      </span>
      <span className="flex items-center gap-2">
        <StatusDot tone={m.dot} blink={status === "checking"} />
        <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-dim">{m.text}</span>
        {(status === "denied" || status === "unavailable") && (
          <button
            onClick={onRetry}
            aria-label={`${label} retry karo`}
            className="rounded-md p-1 text-dim transition-colors hover:bg-surface3 hover:text-accent"
          >
            <RefreshCw size={13} />
          </button>
        )}
      </span>
    </div>
  );
}

export function DevicePreview({
  name,
  role,
  onEnter,
  tokenLoading,
  tokenError,
  onRetryToken,
}: DevicePreviewProps) {
  const [camStatus, setCamStatus] = useState<DeviceStatus>("idle");
  const [micStatus, setMicStatus] = useState<DeviceStatus>("idle");
  const [level, setLevel] = useState(0);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  const stopAll = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  const startMicMeter = useCallback((stream: MediaStream) => {
    try {
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      analyserRef.current = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        setLevel(Math.min(1, sum / data.length / 90));
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      /* audio meter optional */
    }
  }, []);

  const acquire = useCallback(async () => {
    stopAll();
    setCamStatus("checking");
    setMicStatus("checking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCamStatus(stream.getVideoTracks().length ? "granted" : "unavailable");
      setMicStatus(stream.getAudioTracks().length ? "granted" : "unavailable");
      startMicMeter(stream);
    } catch (e) {
      const err = e as DOMException;
      const denied = err.name === "NotAllowedError" || err.name === "PermissionDeniedError";
      setCamStatus(denied ? "denied" : "unavailable");
      setMicStatus(denied ? "denied" : "unavailable");
    }
  }, [stopAll, startMicMeter]);

  useEffect(() => {
    void acquire();
    return stopAll;
  }, [acquire, stopAll]);

  const ready = camStatus === "granted" && micStatus === "granted" && !tokenLoading && !tokenError;

  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6 lg:grid-cols-[1.4fr_1fr]">
      {/* camera preview tile */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-card border border-line bg-surface"
      >
        <div className="relative aspect-video w-full bg-[#05080f]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="absolute inset-0 h-full w-full object-cover"
            style={{ transform: "scaleX(-1)" }}
          />
          {camStatus !== "granted" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#05080f]">
              {camStatus === "checking" ? (
                <Loader2 size={28} className="animate-spin text-accent" />
              ) : camStatus === "denied" ? (
                <CameraOff size={28} className="text-danger" />
              ) : (
                <Camera size={28} className="text-dim" />
              )}
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
                {camStatus === "checking" ? "Camera starting…" : "Camera preview"}
              </p>
            </div>
          )}
          {/* name chip */}
          <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-ctl border border-line bg-bg/70 px-2.5 py-1.5 backdrop-blur-sm">
            <Avatar name={name} size={22} />
            <span className="text-xs font-bold text-ink">{name}</span>
            <Badge tone={role === "mentor" ? "cyan" : "lime"}>{role}</Badge>
          </div>
        </div>

        {/* mic level meter */}
        <div className="flex items-center gap-3 border-t border-line bg-surface px-4 py-3">
          {micStatus === "granted" ? <Mic size={16} className="text-lime" /> : <MicOff size={16} className="text-dim" />}
          <div className="flex h-3 flex-1 items-end gap-[3px]" aria-hidden="true">
            {Array.from({ length: 18 }).map((_, i) => {
              const active = level * 18 > i;
              const color = i > 13 ? "var(--ss-danger)" : i > 9 ? "var(--ss-warn)" : "var(--ss-lime)";
              return (
                <span
                  key={i}
                  className="h-full w-full rounded-[1px] transition-all duration-75"
                  style={{ backgroundColor: active ? color : "var(--ss-surface-3)", opacity: active ? 1 : 0.5 }}
                />
              );
            })}
          </div>
          <span className="w-14 text-right font-mono text-[10px] uppercase tracking-[0.1em] text-faint">
            {micStatus === "granted" ? `${Math.round(level * 100)}%` : "—"}
          </span>
        </div>
      </motion.div>

      {/* permission checklist + enter */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.08 }}
        className="flex flex-col gap-4"
      >
        <div>
          <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-faint">
            Permission checklist
          </p>
          <div className="flex flex-col gap-2">
            <StatusLine
              icon={<Camera size={15} />}
              label="Camera"
              status={camStatus}
              onRetry={() => void acquire()}
            />
            <StatusLine icon={<Mic size={15} />} label="Microphone" status={micStatus} onRetry={() => void acquire()} />
          </div>
        </div>

        <AnimatePresence>
          {(camStatus === "denied" || micStatus === "denied") && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden"
            >
              <div className="rounded-panel border border-danger/30 bg-danger/10 p-4">
                <p className="flex items-center gap-2 text-sm font-bold text-danger">
                  <AlertTriangle size={15} /> Permission chahiye
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-dim">
                  Browser ke address bar mein camera/mic icon pe click karke <strong className="text-ink">Allow</strong>{" "}
                  karo, phir retry dabao. Video call ke liye dono zaroori hain.
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {tokenError && (
          <div className="rounded-panel border border-danger/30 bg-danger/10 p-4">
            <p className="flex items-center gap-2 text-sm font-bold text-danger">
              <XCircle size={15} /> Token endpoint down hai
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-dim">{tokenError}</p>

            <div className="mt-3 flex flex-col gap-3 rounded-ctl border border-linesoft bg-surface/70 p-3">
              <p className="font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-dim">
                Fix — naya terminal kholo:
              </p>
              <CmdLine label="1 · Server start (Node, zero deps)" cmd="node token-server.mjs" />
              <CmdLine label="2 · Verify (naya tab mein)" cmd="curl http://localhost:8002/health" />
              <p className="text-[11px] leading-relaxed text-faint">
                Python prefer karo? <code className="font-mono text-accent">uvicorn token_server:app --port 8002</code>{" "}
                bhi same port pe chalega. <span className="text-warn">Important:</span> agar yeh app HTTPS preview URL pe
                khuli hai to browser <code className="font-mono">localhost:8002</code> block kar dega — app ko{" "}
                <code className="font-mono text-accent">http://localhost:3000</code> (npm run dev) pe kholo.
              </p>
            </div>

            <Button variant="dangerSoft" size="sm" className="mt-3" onClick={onRetryToken}>
              <RefreshCw size={13} /> Retry token
            </Button>
          </div>
        )}

        <div className="mt-auto flex flex-col gap-2">
          <Button variant="primary" size="lg" disabled={!ready} onClick={onEnter}>
            <LogIn size={17} />
            Enter Room
          </Button>
          <p className="text-center font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
            {tokenLoading ? "Token fetch ho raha hai…" : tokenError ? "Token error fix karo" : "Ready to join"}
          </p>
        </div>

        {/* checklist states */}
        <div className="rounded-panel border border-linesoft bg-surface2/40 p-4">
          <p className="mb-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">Checklist</p>
          <ul className="flex flex-col gap-1.5 text-xs text-dim">
            <li className="flex items-center gap-2">
              {camStatus === "granted" ? (
                <CheckCircle2 size={14} className="text-lime" />
              ) : (
                <span className="h-3.5 w-3.5 rounded-full border border-line" />
              )}
              Camera on hai
            </li>
            <li className="flex items-center gap-2">
              {micStatus === "granted" ? (
                <CheckCircle2 size={14} className="text-lime" />
              ) : (
                <span className="h-3.5 w-3.5 rounded-full border border-line" />
              )}
              Mic level detect ho raha hai
            </li>
            <li className="flex items-center gap-2">
              {!tokenLoading && !tokenError ? (
                <CheckCircle2 size={14} className="text-lime" />
              ) : (
                <span className="h-3.5 w-3.5 rounded-full border border-line" />
              )}
              LiveKit token ready
            </li>
          </ul>
        </div>
      </motion.div>
    </div>
  );
}
