import { useParticipants, useIsSpeaking } from "@livekit/components-react";
import { Hand, MicOff, VideoOff } from "lucide-react";
import { useRoomState } from "../context/RoomContext";
import { Avatar, Badge, StatusDot, cx } from "./ui";

function ParticipantRow({ identity, name, isLocal }: { identity: string; name: string; isLocal: boolean }) {
  const { hands, peers } = useRoomState();
  const role = peers[identity]?.role;
  const raised = !!hands[identity];
  return (
    <div className="flex items-center gap-2.5 rounded-panel border border-linesoft bg-surface2/40 px-2.5 py-2">
      <Avatar name={name} size={30} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[13px] font-bold text-ink">
          {name}
          {isLocal && <span className="text-faint"> (you)</span>}
        </p>
        <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-faint">{identity}</p>
      </div>
      {role && (
        <Badge tone={role === "mentor" ? "cyan" : "lime"} className="px-1.5 py-[1px] text-[8px]">
          {role}
        </Badge>
      )}
      {raised && <Hand size={14} className="shrink-0 text-warn" />}
    </div>
  );
}

export function ParticipantList() {
  const participants = useParticipants();
  const { name } = useRoomState();
  const local = participants.find((p) => p.isLocal);
  const remotes = participants.filter((p) => !p.isLocal);

  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">
        Participants · {participants.length}
      </p>
      {local && <ParticipantRow identity={local.identity} name={name} isLocal />}
      {remotes.map((p) => (
        <ParticipantRow key={p.identity} identity={p.identity} name={p.name || p.identity} isLocal={false} />
      ))}
      {participants.length === 1 && (
        <p className="px-1 text-center font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
          Sirf tum ho abhi
        </p>
      )}
    </div>
  );
}
