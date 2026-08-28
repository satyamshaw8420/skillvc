/**
 * useRoomConfig — STEP 4 mein implement hoga.
 * getToken(room, name) fetch karega, LiveKit room connect options
 * banayega, aur participant/token events expose karega.
 * Signature abhi se locked hai taaki Room page seedha plug ho.
 */

export interface RoomConfig {
  token: string;
  url: string;
  room: string;
  name: string;
}

export interface RoomConfigState {
  config: RoomConfig | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

export function useRoomConfig(_room: string, _name: string): RoomConfigState {
  return {
    config: null,
    loading: false,
    error: "Token endpoint Step 4 mein wire hoga (roomService.getToken ready hai).",
    retry: () => undefined,
  };
}
