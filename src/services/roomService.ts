/**
 * roomService — room codes, recent rooms (localStorage), token fetch.
 * Token endpoint: FastAPI (Step 3) — URL configurable via VITE_TOKEN_URL.
 */

export type Role = "mentor" | "student";

export interface RecentRoom {
  code: string;
  role: Role;
  at: number;
}

export interface RoomCredentials {
  token: string;
  url: string;
}

/** Ambiguous chars (0/O/1/l/I) excluded — codes insaan padh sakein. */
const SAFE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const RECENT_KEY = "ss.recentRooms.v1";
const MAX_RECENT = 6;

function randomChunk(len: number): string {
  const buf = new Uint32Array(len);
  crypto.getRandomValues(buf);
  let out = "";
  for (let i = 0; i < len; i++) out += SAFE_CHARS[buf[i] % SAFE_CHARS.length];
  return out;
}

/** "SS-8K2M-Q4TZ" — 8 unambiguous chars, SS- prefix. */
export function generateRoomCode(): string {
  return `SS-${randomChunk(4)}-${randomChunk(4)}`;
}

/**
 * Normalize user input → canonical "SS-XXXX-XXXX".
 * Accepts: SS-XXXX-XXXX · SSXXXXXXXX · XXXX-XXXX · XXXXXXXX (case-insensitive).
 * Invalid → null.
 */
export function normalizeRoomCode(input: string): string | null {
  const raw = input.trim().toUpperCase().replace(/[\s_]/g, "");
  const body = raw.startsWith("SS-") ? raw.slice(3) : raw.startsWith("SS") ? raw.slice(2) : raw;
  const clean = body.replace(/-/g, "");
  if (clean.length !== 8) return null;
  for (const ch of clean) {
    if (!SAFE_CHARS.includes(ch)) return null;
  }
  return `SS-${clean.slice(0, 4)}-${clean.slice(4)}`;
}

export function isValidRoomCode(input: string): boolean {
  return normalizeRoomCode(input) !== null;
}

/* ---------------- recent rooms (localStorage) ---------------- */

export function getRecentRooms(): RecentRoom[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentRoom[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function addRecentRoom(room: RecentRoom): RecentRoom[] {
  const rest = getRecentRooms().filter((r) => r.code !== room.code);
  const next = [room, ...rest].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* storage full / private mode — ignore */
  }
  return next;
}

export function removeRecentRoom(code: string): RecentRoom[] {
  const next = getRecentRooms().filter((r) => r.code !== code);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export function clearRecentRooms(): void {
  try {
    localStorage.removeItem(RECENT_KEY);
  } catch {
    /* ignore */
  }
}

/* ---------------- token fetch (Step 3 endpoint) ---------------- */

const TOKEN_URL: string =
  (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.VITE_TOKEN_URL ??
  "http://localhost:8002";

/**
 * FastAPI `/token?room=&name=` se JWT + LiveKit URL leta hai.
 * Secret kabhi frontend mein nahi aata — sirf signed token.
 */
export async function getToken(room: string, name: string): Promise<RoomCredentials> {
  const params = new URLSearchParams({ room, name });
  let res: Response;
  try {
    res = await fetch(`${TOKEN_URL}/token?${params.toString()}`);
  } catch {
    throw new Error(
      `Token server (${TOKEN_URL}) reachable nahi hai. Terminal mein "node token-server.mjs" chalao. ` +
        `Agar app HTTPS preview pe khuli hai to http://localhost:3000 pe kholo (mixed-content block).`,
    );
  }
  if (!res.ok) {
    throw new Error(
      `Token endpoint ne ${res.status} diya — "curl ${TOKEN_URL}/health" check karo, .env.server mein secrets hain?`,
    );
  }
  const data = (await res.json()) as RoomCredentials;
  if (!data.token || !data.url) {
    throw new Error("Token response incomplete — {token, url} expected.");
  }
  return data;
}

/** Lobby "system status" strip ke liye live health ping. */
export function getTokenEndpointUrl(): string {
  return TOKEN_URL;
}

export async function pingTokenServer(timeoutMs = 4000): Promise<boolean> {
  try {
    const ctrl = new AbortController();
    const t = window.setTimeout(() => ctrl.abort(), timeoutMs);
    const res = await fetch(`${TOKEN_URL}/health`, { signal: ctrl.signal });
    window.clearTimeout(t);
    return res.ok;
  } catch {
    return false;
  }
}
