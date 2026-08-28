/**
 * chatService — STEP 9 mein implement hoga.
 * LiveKit Chat messages ko localStorage mein mirror karega
 * (transcript download ke liye, Step 11). Interface abhi se locked
 * hai taaki ChatDrawer seedha plug ho sake.
 */

export interface TranscriptMessage {
  id: string;
  room: string;
  sender: string;
  role: "mentor" | "student" | "system";
  text: string;
  at: number;
}

export interface ChatMirror {
  /** Naya message transcript mein append karo. */
  append(message: TranscriptMessage): void;
  /** Ek room ka poora transcript (time-ordered). */
  forRoom(room: string): TranscriptMessage[];
  /** Room ka transcript saaf karo. */
  clear(room: string): void;
}

export const chatService: ChatMirror = {
  append() {
    /* Step 9 — localStorage mirror */
  },
  forRoom() {
    return [];
  },
  clear() {
    /* Step 9 */
  },
};
