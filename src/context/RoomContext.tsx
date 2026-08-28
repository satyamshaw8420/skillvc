import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Role } from "../services/roomService";

export type RoomPhase = "prejoin" | "live" | "ended";

export interface PeerMeta {
  role: Role;
  name: string;
}

export interface EndData {
  endedAt: number;
  durationSec: number;
  messageCount: number;
  participantsSeen: string[];
}

interface RoomState {
  code: string;
  role: Role;
  name: string;
  phase: RoomPhase;
  startedAt: number;
  railOpen: boolean;
  chatOpen: boolean;
  unread: number;
  msgCount: number;
  hands: Record<string, boolean>;
  peers: Record<string, PeerMeta>;
  participantsSeen: string[];
  endData: EndData | null;
  setPhase: (p: RoomPhase) => void;
  startLive: () => void;
  setRailOpen: (v: boolean) => void;
  setChatOpen: (v: boolean) => void;
  bumpUnread: () => void;
  bumpMsgCount: (by?: number) => void;
  setHand: (identity: string, raised: boolean) => void;
  registerPeer: (identity: string, meta: PeerMeta) => void;
  markSeen: (identities: string[]) => void;
  endSession: () => void;
  resetForRejoin: () => void;
}

const RoomContext = createContext<RoomState | null>(null);

export function RoomProvider({
  code,
  role,
  name,
  children,
}: {
  code: string;
  role: Role;
  name: string;
  children: ReactNode;
}) {
  const [phase, setPhase] = useState<RoomPhase>("prejoin");
  const [railOpen, setRailOpen] = useState(true);
  const [chatOpen, setChatOpenState] = useState(false);
  const [unread, setUnread] = useState(0);
  const [msgCount, setMsgCount] = useState(0);
  const [hands, setHands] = useState<Record<string, boolean>>({});
  const [peers, setPeers] = useState<Record<string, PeerMeta>>({});
  const [participantsSeen, setParticipantsSeen] = useState<string[]>([name]);
  const [endData, setEndData] = useState<EndData | null>(null);
  const [startedAt, setStartedAt] = useState(() => Date.now());

  const chatOpenRef = useRef(chatOpen);
  chatOpenRef.current = chatOpen;

  const setChatOpen = useCallback((v: boolean) => {
    setChatOpenState(v);
    if (v) setUnread(0);
  }, []);

  const bumpUnread = useCallback(() => {
    if (!chatOpenRef.current) setUnread((u) => Math.min(99, u + 1));
  }, []);

  const bumpMsgCount = useCallback((by = 1) => {
    setMsgCount((m) => m + by);
  }, []);

  const setHand = useCallback((identity: string, raised: boolean) => {
    setHands((h) => ({ ...h, [identity]: raised }));
  }, []);

  const registerPeer = useCallback((identity: string, meta: PeerMeta) => {
    setPeers((p) => ({ ...p, [identity]: meta }));
  }, []);

  const markSeen = useCallback((identities: string[]) => {
    setParticipantsSeen((prev) => {
      let changed = false;
      const next = [...prev];
      for (const id of identities) {
        if (!next.includes(id)) {
          next.push(id);
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const endSession = useCallback(() => {
    setEndData({
      endedAt: Date.now(),
      durationSec: Math.max(1, Math.round((Date.now() - startedAt) / 1000)),
      messageCount: msgCount,
      participantsSeen,
    });
    setPhase("ended");
  }, [msgCount, participantsSeen, startedAt]);

  const resetForRejoin = useCallback(() => {
    setPhase("prejoin");
    setStartedAt(Date.now());
    setUnread(0);
    setMsgCount(0);
    setHands({});
    setEndData(null);
    setChatOpenState(false);
    setParticipantsSeen([name]);
  }, [name]);

  const startLive = useCallback(() => {
    setStartedAt(Date.now());
    setPhase("live");
  }, []);

  const value = useMemo<RoomState>(
    () => ({
      code,
      role,
      name,
      phase,
      startedAt,
      railOpen,
      chatOpen,
      unread,
      msgCount,
      hands,
      peers,
      participantsSeen,
      endData,
      setPhase,
      startLive,
      setRailOpen,
      setChatOpen,
      bumpUnread,
      bumpMsgCount,
      setHand,
      registerPeer,
      markSeen,
      endSession,
      resetForRejoin,
    }),
    [
      code,
      role,
      name,
      phase,
      startedAt,
      railOpen,
      chatOpen,
      unread,
      msgCount,
      hands,
      peers,
      participantsSeen,
      endData,
      setChatOpen,
      bumpUnread,
      bumpMsgCount,
      setHand,
      registerPeer,
      markSeen,
      endSession,
      resetForRejoin,
    ],
  );

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
}

export function useRoomState(): RoomState {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error("useRoomState must be used inside <RoomProvider>");
  return ctx;
}
