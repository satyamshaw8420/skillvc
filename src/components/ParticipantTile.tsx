import { useIsSpeaking, VideoTrack } from "@livekit/components-react";
import type { TrackReferenceOrPlaceholder } from "@livekit/components-core";
import { Hand, MicOff, MonitorUp } from "lucide-react";
import { Avatar, Badge, cx } from "./ui";
import { useRoomState } from "../context/RoomContext";

interface ParticipantTileProps {
  trackRef: TrackReferenceOrPlaceholder;
  big?: boolean;
  screen?: boolean;
}

export function ParticipantTile({ trackRef, big = false, screen = false }: ParticipantTileProps) {
  const { participant, publication } = trackRef;
  const isSpeaking = useIsSpeaking(participant);
  const { hands, peers } = useRoomState();
  const identity = participant.identity;
  const displayName = participant.name || identity;
  const isLocal = participant.isLocal;
  const handRaised = !!hands[identity];
  const role = peers[identity]?.role;
  const hasTrack = !!publication && !publication.isMuted;

  return (
    <div
      className={cx(
        "group relative overflow-hidden rounded-card border bg-[#05080f] transition-all duration-200",
        isSpeaking ? "border-accent shadow-[0_0_0_1.5px_var(--ss-accent),0_0_28px_-8px_rgba(53,224,230,0.5)]" : "border-line",
        big ? "min-h-0" : "aspect-video",
      )}
    >
      {/* video or fallback */}
      {hasTrack && !screen ? (
        <VideoTrack
          trackRef={trackRef}
          className={cx("absolute inset-0 h-full w-full object-cover", isLocal && "scale-x-[-1]")}
        />
      ) : screen && hasTrack ? (
        <VideoTrack trackRef={trackRef} className="absolute inset-0 h-full w-full object-contain" />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface">
          <div className="relative">
            <Avatar name={displayName} size={big ? 88 : 56} />
            {isSpeaking && (
              <span className="fx-ring absolute inset-0 rounded-full border-2 border-accent" aria-hidden="true" />
            )}
          </div>
          <p className={cx("font-display font-bold text-ink", big ? "text-lg" : "text-sm")}>{displayName}</p>
          <p className="font-mono text-[9px] uppercase tracking-[0.16em] text-faint">Camera off</p>
        </div>
      )}

      {/* speaking EQ bars overlay */}
      {isSpeaking && (
        <div className="absolute bottom-2.5 left-2.5 flex h-4 items-end gap-[3px]" aria-hidden="true">
          {[0.5, 0.9, 0.4, 1, 0.7].map((h, i) => (
            <span
              key={i}
              className="eq-bar w-[3px] rounded-sm bg-accent"
              style={{ height: `${h * 100}%`, animationDelay: `${i * 0.12}s` }}
            />
          ))}
        </div>
      )}

      {/* bottom chip: name + role + mute */}
      <div className="absolute bottom-2.5 left-2.5 flex max-w-[80%] items-center gap-1.5 rounded-ctl border border-line bg-bg/70 px-2 py-1 backdrop-blur-sm">
        {isSpeaking ? null : null}
        <span className={cx("truncate font-bold text-ink", big ? "text-xs" : "text-[11px]")}>
          {displayName}
          {isLocal && <span className="text-faint"> (you)</span>}
        </span>
        {role && !big && (
          <Badge tone={role === "mentor" ? "cyan" : "lime"} className="px-1.5 py-[1px] text-[8px]">
            {role}
          </Badge>
        )}
        {!participant.isMicrophoneEnabled && <MicOff size={12} className="shrink-0 text-danger" />}
      </div>

      {/* screen share label */}
      {screen && (
        <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5 rounded-ctl border border-line bg-bg/70 px-2 py-1 backdrop-blur-sm">
          <MonitorUp size={12} className="text-accent" />
          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-accent">Screen</span>
        </div>
      )}

      {/* hand raise badge */}
      {handRaised && (
        <div className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-ctl border border-warn/50 bg-warn/15 backdrop-blur-sm">
          <Hand size={14} className="text-warn" />
        </div>
      )}
    </div>
  );
}
