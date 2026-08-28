import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LiveKitRoom, RoomAudioRenderer, useDataChannel, useRoomContext } from "@livekit/components-react";
import { RoomEvent, type Participant } from "livekit-client";
import { ArrowLeft, Loader2 } from "lucide-react";
import { useSession } from "../context/SessionContext";
import { RoomProvider, useRoomState, type EndData } from "../context/RoomContext";
import { useRoomConfig } from "../hooks/useRoomConfig";
import { normalizeRoomCode } from "../services/roomService";
import { chatService } from "../services/chatService";
import { navigate } from "../lib/router";
import { DevicePreview } from "../components/DevicePreview";
import { TopBar } from "../components/TopBar";
import { VideoGrid } from "../components/VideoGrid";
import { ControlBar } from "../components/ControlBar";
import { ChatDrawer } from "../components/ChatDrawer";
import { ParticipantList } from "../components/ParticipantList";
import { FocusMonitor } from "../components/FocusMonitor";
import { EndSummary } from "../components/EndSummary";
import { Badge, Button, cx } from "../components/ui";

/* ---------------- Invalid code screen ---------------- */
function InvalidCode({ code }: { code: string }) {
  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-2xl items-center px-5">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full rounded-card border border-danger/30 bg-surface p-8 text-center"
      >
        <Badge tone="danger">Invalid code</Badge>
        <h1 className="mt-4 font-display text-3xl font-bold text-ink">Yeh room code valid nahi hai</h1>
        <p className="mt-2 text-sm text-dim">
          <span className="font-mono text-[13px] text-danger">{code}</span> — expected format{" "}
          <span className="font-mono text-[13px] text-accent">SS-XXXX-XXXX</span> (8 chars, no 0/O/1/l).
        </p>
        <Button variant="soft" className="mt-6" onClick={() => navigate("/")}>
          <ArrowLeft size={15} />
          Lobby pe wapas
        </Button>
      </motion.div>
    </div>
  );
}

/* ---------------- In-room view (inside LiveKitRoom) ---------------- */
function RoomView() {
  const room = useRoomContext();
  const { code, name, railOpen, setHand, markSeen, endSession, msgCount, participantsSeen, startedAt } =
    useRoomState();
  const seenRef = useRef<string[]>([name]);

  // receive hand-raise data messages
  useDataChannel("ss-hands", (msg) => {
    try {
      const data = JSON.parse(new TextDecoder().decode(msg.payload)) as { identity: string; raised: boolean };
      if (data.identity && typeof data.raised === "boolean") setHand(data.identity, data.raised);
    } catch {
      /* ignore malformed */
    }
  });

  // track participants joining/leaving for summary
  useEffect(() => {
    markSeen([room.localParticipant.identity]);
    const onJoin = (p: Participant) => {
      seenRef.current = [...new Set([...seenRef.current, p.identity])];
      markSeen([p.identity]);
    };
    room.on(RoomEvent.ParticipantConnected, onJoin);
    return () => {
      room.off(RoomEvent.ParticipantConnected, onJoin);
    };
  }, [room, markSeen]);

  const handleEnd = () => {
    const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
    const data: EndData = {
      endedAt: Date.now(),
      durationSec,
      messageCount: chatService.forRoom(code).length,
      participantsSeen: [...new Set([...participantsSeen, ...seenRef.current])],
    };
    endSession();
    void room.disconnect();
    void data; // endSession uses context counts; data kept for future
  };

  // END button in ControlBar calls room.disconnect(); we sync phase via Disconnected event
  useEffect(() => {
    const onDisc = () => {
      const durationSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      endSession();
      void durationSec;
    };
    room.on(RoomEvent.Disconnected, onDisc);
    return () => {
      room.off(RoomEvent.Disconnected, onDisc);
    };
  }, [room, endSession, startedAt]);

  void handleEnd;
  void msgCount;

  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-3 sm:px-5">
      <RoomAudioRenderer />
      <TopBar />
      <div className="flex min-h-0 flex-1 gap-4 pb-2">
        {/* main video area */}
        <main className="min-h-0 min-w-0 flex-1">
          <VideoGrid />
        </main>

        {/* right rail */}
        <AnimatePresence>
          {railOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 260, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="hidden shrink-0 overflow-hidden md:block"
              aria-label="Participants aur focus panel"
            >
              <div className="flex h-full w-[260px] flex-col gap-4 overflow-y-auto py-1">
                <ParticipantList />
                <FocusMonitor />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      <ChatDrawer />
      <ControlBar />
    </div>
  );
}

/* ---------------- Room inner (phase switch) ---------------- */
function RoomInner({ code }: { code: string }) {
  const { name, role } = useSession();
  const { phase, startLive, endData, resetForRejoin } = useRoomState();
  const displayName = name.trim() || "Guest";
  const cfg = useRoomConfig(code, displayName);
  const [sessionKey, setSessionKey] = useState(0);

  if (phase === "ended" && endData) {
    return (
      <div className="relative z-10 flex min-h-dvh items-center px-5 py-10">
        <div className="mx-auto w-full">
          <EndSummary
            code={code}
            data={endData}
            onRejoin={() => {
              resetForRejoin();
              setSessionKey((k) => k + 1);
            }}
          />
        </div>
      </div>
    );
  }

  if (phase === "prejoin") {
    return (
      <div className="relative z-10 flex min-h-dvh flex-col px-5 py-10">
        <div className="mx-auto mb-6 w-full max-w-3xl">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-faint transition-colors hover:text-accent"
          >
            <ArrowLeft size={13} />
            Lobby
          </button>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Pre-flight check
          </h1>
          <p className="mt-1.5 text-sm text-dim">
            Room <span className="font-mono text-[13px] text-accent">{code}</span> join karne se pehle devices
            verify karo.
          </p>
        </div>
        <DevicePreview
          name={displayName}
          role={role}
          onEnter={startLive}
          tokenLoading={cfg.loading}
          tokenError={cfg.error}
          onRetryToken={cfg.retry}
        />
      </div>
    );
  }

  // phase === "live"
  if (!cfg.config) {
    return (
      <div className="relative z-10 flex min-h-dvh items-center justify-center px-5">
        <div className="flex flex-col items-center gap-3">
          <Loader2 size={30} className="animate-spin text-accent" />
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-faint">Connecting to LiveKit…</p>
        </div>
      </div>
    );
  }

  return (
    <LiveKitRoom
      key={sessionKey}
      serverUrl={cfg.config.url}
      token={cfg.config.token}
      connect
      video
      audio
      className="contents"
    >
      <RoomView />
    </LiveKitRoom>
  );
}

export default function Room({ code }: { code: string }) {
  const { name, role } = useSession();
  const normalized = normalizeRoomCode(code);

  if (!normalized) return <InvalidCode code={code} />;

  return (
    <RoomProvider code={normalized} role={role} name={name.trim() || "Guest"}>
      <RoomInner code={normalized} />
    </RoomProvider>
  );
}
