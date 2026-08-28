/**
 * chatService — LiveKit chat messages ka localStorage mirror.
 * Har room ka transcript save hota hai (cap 500 msgs/room),
 * end summary se .txt download hota hai.
 */

export interface TranscriptMessage {
  id: string;
  room: string;
  sender: string;
  role: "mentor" | "student" | "system";
  text: string;
  at: number;
}

const KEY = "ss.transcript.v1";
const MAX_PER_ROOM = 500;

type Store = Record<string, TranscriptMessage[]>;

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Store;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function save(store: Store): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* storage full — ignore */
  }
}

export const chatService = {
  append(message: TranscriptMessage): void {
    const store = load();
    const list = store[message.room] ?? [];
    if (list.some((m) => m.id === message.id)) return; // dedupe (multi-hook safety)
    list.push(message);
    if (list.length > MAX_PER_ROOM) list.splice(0, list.length - MAX_PER_ROOM);
    store[message.room] = list;
    save(store);
  },

  forRoom(room: string): TranscriptMessage[] {
    return load()[room] ?? [];
  },

  clear(room: string): void {
    const store = load();
    delete store[room];
    save(store);
  },

  /** Session transcript ko .txt Blob ke roop mein download karo. */
  downloadTranscript(room: string): void {
    const msgs = chatService.forRoom(room);
    const lines = msgs.map((m) => {
      const t = new Date(m.at).toLocaleTimeString("en-IN", { hour12: false });
      const roleTag = m.role === "system" ? "" : ` [${m.role}]`;
      return `[${t}] ${m.sender}${roleTag}: ${m.text}`;
    });
    const header = [
      "SkillSignal Sessions — transcript",
      `Room: ${room}`,
      `Exported: ${new Date().toLocaleString("en-IN")}`,
      `Messages: ${msgs.length}`,
      "".padEnd(48, "-"),
      "",
    ];
    const blob = new Blob([header.concat(lines).join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `skillsignal-${room.toLowerCase()}-transcript.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  },
};
