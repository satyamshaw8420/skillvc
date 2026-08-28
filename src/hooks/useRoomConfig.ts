import { useCallback, useEffect, useState } from "react";
import { getToken, type RoomCredentials } from "../services/roomService";

/**
 * useRoomConfig — FastAPI token endpoint se JWT + LiveKit URL fetch karta hai.
 * Error/retry states expose karta hai (Step 14 error card ke liye).
 */
export interface RoomConfigState {
  config: RoomCredentials | null;
  loading: boolean;
  error: string | null;
  retry: () => void;
}

export function useRoomConfig(room: string, name: string): RoomConfigState {
  const [config, setConfig] = useState<RoomCredentials | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const retry = useCallback(() => {
    setConfig(null);
    setTick((t) => t + 1);
  }, []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError(null);
    getToken(room, name)
      .then((c) => {
        if (live) setConfig(c);
      })
      .catch((e: unknown) => {
        if (live) setError(e instanceof Error ? e.message : "Token fetch fail ho gaya.");
      })
      .finally(() => {
        if (live) setLoading(false);
      });
    return () => {
      live = false;
    };
  }, [room, name, tick]);

  return { config, loading, error, retry };
}
