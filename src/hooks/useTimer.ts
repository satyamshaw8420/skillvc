import { useCallback, useEffect, useState } from "react";

/** "mm:ss" ya "hh:mm:ss" — zero-padded, tabular-friendly. */
export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** Live elapsed timer — LIVE badge / session duration ke liye.
 *  `autoStart` boolean ho toh abhi se, number ho toh us timestamp se start. */
export function useTimer(autoStart: boolean | number = true) {
  const [startedAt, setStartedAt] = useState<number | null>(
    typeof autoStart === "number" ? autoStart : autoStart ? Date.now() : null,
  );
  const [now, setNow] = useState<number>(Date.now());

  useEffect(() => {
    if (startedAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [startedAt]);

  const start = useCallback(() => {
    setStartedAt(Date.now());
    setNow(Date.now());
  }, []);

  const reset = useCallback(() => {
    setStartedAt(Date.now());
    setNow(Date.now());
  }, []);

  const elapsed = startedAt === null ? 0 : Math.max(0, now - startedAt);

  return {
    elapsed,
    label: formatDuration(elapsed),
    running: startedAt !== null,
    start,
    reset,
  };
}

/** Live wall clock — lobby board ke bade display numerals ke liye. */
export function useClock(intervalMs = 1000): Date {
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** "abhi" · "4m pehle" · "2h pehle" · "kal" — recent rooms ke liye. */
export function timeAgo(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 45_000) return "abhi";
  const m = Math.floor(diff / 60_000);
  if (m < 60) return `${m}m pehle`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h pehle`;
  const d = Math.floor(h / 24);
  return d === 1 ? "kal" : `${d}d pehle`;
}
