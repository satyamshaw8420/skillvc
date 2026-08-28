import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { useLocalParticipant, useRoomContext, useTrackToggle } from "@livekit/components-react";
import { Track } from "livekit-client";
import {
  Hand,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  PhoneOff,
  Users,
  Video,
  VideoOff,
} from "lucide-react";
import { useRoomState } from "../context/RoomContext";
import { useToast } from "./Toast";
import { Kbd, Modal, Tooltip, cx } from "./ui";

interface CtrlButtonProps {
  label: string;
  tip: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  badge?: number;
}

function CtrlButton({ label, tip, active, danger, onClick, children, badge }: CtrlButtonProps) {
  return (
    <Tooltip label={tip}>
      <motion.button
        whileTap={{ scale: 0.92 }}
        onClick={onClick}
        aria-label={label}
        aria-pressed={active}
        className={cx(
          "relative flex h-11 w-11 items-center justify-center rounded-ctl border transition-all duration-150",
          danger
            ? "border-danger/50 bg-danger/15 text-danger hover:bg-danger hover:text-white"
            : active
              ? "border-accent/50 bg-accent/15 text-accent hover:bg-accent/25"
              : "border-line bg-surface2 text-ink hover:-translate-y-0.5 hover:border-line hover:bg-surface3",
        )}
      >
        {children}
        {badge !== undefined && badge > 0 && (
          <motion.span
            key={badge}
            initial={{ scale: 0.4 }}
            animate={{ scale: 1 }}
            className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 font-mono text-[9px] font-bold text-accentink"
          >
            {badge > 9 ? "9+" : badge}
          </motion.span>
        )}
      </motion.button>
    </Tooltip>
  );
}

export function ControlBar() {
  const room = useRoomContext();
  const { localParticipant, isScreenShareEnabled } = useLocalParticipant();
  const mic = useTrackToggle({ source: Track.Source.Microphone });
  const cam = useTrackToggle({ source: Track.Source.Camera });
  const { chatOpen, setChatOpen, unread, railOpen, setRailOpen, setHand, name } = useRoomState();
  const { push } = useToast();
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [handUp, setHandUp] = useState(false);
  const [screenPending, setScreenPending] = useState(false);
  const sendRef = useRef<(payload: Uint8Array<ArrayBuffer>) => void>(() => undefined);

  // publish hand-raise over data channel
  useEffect(() => {
    sendRef.current = (payload: Uint8Array<ArrayBuffer>) => {
      void localParticipant.publishData(payload, { reliable: true, topic: "ss-hands" });
    };
  }, [localParticipant]);

  const toggleScreen = async () => {
    if (screenPending) return;
    setScreenPending(true);
    try {
      await localParticipant.setScreenShareEnabled(!isScreenShareEnabled);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Screen share fail ho gaya";
      if (!/cancel|denied|NotAllowed/i.test(msg)) push({ tone: "danger", title: "Screen share error", desc: msg });
    } finally {
      setScreenPending(false);
    }
  };

  const toggleHand = () => {
    const next = !handUp;
    setHandUp(next);
    setHand(localParticipant.identity, next);
    const payload = new TextEncoder().encode(JSON.stringify({ identity: localParticipant.identity, raised: next }));
    sendRef.current(payload);
    if (next) push({ tone: "info", title: `${name} ne hand raise kiya`, desc: "Mentor ko signal bheja gaya." });
  };

  // keyboard shortcuts: M mic, C camera, R raise, / chat
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toLowerCase();
      if (k === "m") void mic.toggle();
      else if (k === "c") void cam.toggle();
      else if (k === "r") toggleHand();
      else if (k === "/") {
        e.preventDefault();
        setChatOpen(!chatOpen);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatOpen, handUp, isScreenShareEnabled]);

  return (
    <div className="flex items-center justify-center px-4 pb-4">
      <div className="flex items-center gap-2 rounded-card border border-line bg-surface/90 px-3 py-2.5 shadow-[0_16px_44px_-14px_rgba(0,0,0,0.6)] backdrop-blur-md">
        {/* mic */}
        <CtrlButton
          label="Microphone toggle"
          tip={`Mic (M) — ${mic.enabled ? "on" : "off"}`}
          active={!mic.enabled}
          onClick={() => void mic.toggle()}
        >
          <span className="relative">
            {mic.enabled ? <Mic size={18} /> : <MicOff size={18} />}
            {!mic.enabled && (
              <span className="fx-ring absolute -inset-1 rounded-full border border-danger/60" aria-hidden="true" />
            )}
          </span>
        </CtrlButton>

        {/* camera */}
        <CtrlButton
          label="Camera toggle"
          tip={`Camera (C) — ${cam.enabled ? "on" : "off"}`}
          active={!cam.enabled}
          onClick={() => void cam.toggle()}
        >
          {cam.enabled ? <Video size={18} /> : <VideoOff size={18} />}
        </CtrlButton>

        {/* screen share */}
        <CtrlButton
          label="Screen share toggle"
          tip={`Screen share — ${isScreenShareEnabled ? "stop" : "start"}`}
          active={isScreenShareEnabled}
          onClick={() => void toggleScreen()}
        >
          <MonitorUp size={18} />
        </CtrlButton>

        {/* hand raise */}
        <CtrlButton label="Hand raise" tip="Hand raise (R)" active={handUp} onClick={toggleHand}>
          <motion.span animate={handUp ? { y: [0, -4, 0] } : { y: 0 }} transition={{ repeat: handUp ? Infinity : 0, duration: 0.7 }}>
            <Hand size={18} />
          </motion.span>
        </CtrlButton>

        <span className="mx-1 h-6 w-px bg-linesoft" aria-hidden="true" />

        {/* participants panel */}
        <CtrlButton label="Participants panel" tip="Participants" active={railOpen} onClick={() => setRailOpen(!railOpen)}>
          <Users size={18} />
        </CtrlButton>

        {/* chat */}
        <CtrlButton
          label="Chat drawer"
          tip={`Chat (/) — ${chatOpen ? "band" : "kholo"}`}
          active={chatOpen}
          onClick={() => setChatOpen(!chatOpen)}
          badge={unread}
        >
          <MessageSquare size={18} />
        </CtrlButton>

        <span className="mx-1 h-6 w-px bg-linesoft" aria-hidden="true" />

        {/* end call */}
        <CtrlButton label="End call" tip="Session end karo" danger onClick={() => setConfirmEnd(true)}>
          <PhoneOff size={18} />
        </CtrlButton>
      </div>

      {/* keyboard hints (desktop) */}
      <div className="ml-4 hidden items-center gap-3 lg:flex" aria-hidden="true">
        <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-faint">
          <Kbd>M</Kbd> mic
        </span>
        <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-faint">
          <Kbd>C</Kbd> cam
        </span>
        <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-faint">
          <Kbd>R</Kbd> raise
        </span>
        <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-faint">
          <Kbd>/</Kbd> chat
        </span>
      </div>

      <Modal
        open={confirmEnd}
        onClose={() => setConfirmEnd(false)}
        kicker="Confirm"
        title="Session end karein?"
        footer={
          <>
            <button
              onClick={() => setConfirmEnd(false)}
              className="rounded-ctl border border-line bg-surface2 px-4 py-2 text-sm font-semibold text-dim transition-colors hover:text-ink"
            >
              Cancel
            </button>
            <button
              onClick={() => {
                setConfirmEnd(false);
                void room.disconnect();
              }}
              className="rounded-ctl bg-danger px-4 py-2 text-sm font-bold text-white transition-all hover:brightness-110 active:scale-95"
            >
              End session
            </button>
          </>
        }
      >
        Video aur chat disconnect ho jayega. Summary aur transcript end screen pe milega.
      </Modal>
    </div>
  );
}
