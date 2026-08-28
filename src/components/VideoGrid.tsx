import { useEffect, useMemo, useState } from "react";
import { useRoomContext, useTracks } from "@livekit/components-react";
import { RoomEvent, Track, type Participant } from "livekit-client";
import { ParticipantTile } from "./ParticipantTile";
import { InviteCard } from "./InviteCard";
import { useRoomState } from "../context/RoomContext";

export function VideoGrid() {
  const room = useRoomContext();
  const { code } = useRoomState();
  const [activeIdentity, setActiveIdentity] = useState<string | null>(null);

  // Camera tracks for ALL participants (with placeholders for camera-off)
  const camTracks = useTracks([{ source: Track.Source.Camera, withPlaceholder: true }]);
  // Only subscribed screen shares
  const screenTracks = useTracks([Track.Source.ScreenShare], { onlySubscribed: true });

  // Track active speakers via room event
  useEffect(() => {
    if (!room) return;
    const onActive = (speakers: Participant[]) => {
      if (speakers.length > 0) setActiveIdentity(speakers[0].identity);
    };
    room.on(RoomEvent.ActiveSpeakersChanged, onActive);
    return () => {
      room.off(RoomEvent.ActiveSpeakersChanged, onActive);
    };
  }, [room]);

  const { mainTrack, thumbs } = useMemo(() => {
    if (camTracks.length === 0) return { mainTrack: null, thumbs: [] };
    const active = camTracks.find((t) => t.participant.identity === activeIdentity);
    const main = active ?? camTracks.find((t) => t.participant.isLocal) ?? camTracks[0];
    const rest = camTracks.filter((t) => t !== main);
    return { mainTrack: main, thumbs: rest };
  }, [camTracks, activeIdentity]);

  const isSolo = camTracks.length <= 1;

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      {/* screen share pinned tile */}
      {screenTracks.length > 0 && (
        <div className="h-[38%] min-h-0 shrink-0">
          <ParticipantTile trackRef={screenTracks[0]} big screen />
        </div>
      )}

      {/* main active-speaker tile */}
      {mainTrack ? (
        <div className="min-h-0 flex-1">
          <ParticipantTile trackRef={mainTrack} big />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-card border border-dashed border-line bg-surface/40">
          <p className="font-mono text-xs uppercase tracking-[0.16em] text-faint">Connecting video…</p>
        </div>
      )}

      {/* thumbnails */}
      {thumbs.length > 0 && (
        <div
          className={
            "grid shrink-0 gap-2.5 " +
            (thumbs.length === 1 ? "grid-cols-1" : thumbs.length === 2 ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-3")
          }
        >
          {thumbs.map((t) => (
            <ParticipantTile key={t.participant.identity} trackRef={t} />
          ))}
        </div>
      )}

      {/* solo waiting state */}
      {isSolo && (
        <div className="grid shrink-0 gap-2.5 sm:grid-cols-2">
          <div className="flex items-center justify-center rounded-card border border-dashed border-line bg-surface/40 p-4">
            <div className="text-center">
              <p className="font-display text-base font-bold text-ink">Waiting for others…</p>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
                Invite someone to join
              </p>
            </div>
          </div>
          <InviteCard code={code} compact />
        </div>
      )}
    </div>
  );
}
