import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useChat, useLocalParticipant } from "@livekit/components-react";
import { Send, X } from "lucide-react";
import { useRoomState } from "../context/RoomContext";
import { chatService } from "../services/chatService";
import { Avatar, cx } from "./ui";

function fmtTime(d: Date): string {
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });
}

export function ChatDrawer() {
  const { chatMessages, send, isSending } = useChat();
  const { localParticipant } = useLocalParticipant();
  const { code, chatOpen, setChatOpen, bumpMsgCount, bumpUnread, peers, name } = useRoomState();
  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const mirroredCountRef = useRef(0);

  // mirror incoming messages to localStorage transcript + unread badge
  useEffect(() => {
    if (chatMessages.length <= mirroredCountRef.current) return;
    const fresh = chatMessages.slice(mirroredCountRef.current);
    mirroredCountRef.current = chatMessages.length;
    for (const m of fresh) {
      const sender = m.from?.identity ?? "System";
      const role = sender === localParticipant.identity ? undefined : peers[sender]?.role;
      chatService.append({
        id: m.id,
        room: code,
        sender: m.from?.name || sender,
        role: role ?? "student",
        text: m.message,
        at: m.timestamp,
      });
      bumpMsgCount();
      if (m.from && m.from.identity !== localParticipant.identity) bumpUnread();
    }
  }, [chatMessages, code, localParticipant.identity, peers, bumpMsgCount, bumpUnread]);

  // auto-scroll to bottom on new message
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [chatMessages.length, chatOpen]);

  const submit = () => {
    const text = draft.trim();
    if (!text || isSending) return;
    void send(text);
    setDraft("");
  };

  return (
    <AnimatePresence>
      {chatOpen && (
        <motion.aside
          initial={{ x: 340, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 340, opacity: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 34 }}
          className="fixed inset-y-0 right-0 z-40 flex w-[320px] max-w-[92vw] flex-col border-l border-line bg-surface sm:static sm:z-auto sm:w-[300px] sm:rounded-none sm:border sm:border-line"
          role="complementary"
          aria-label="Session chat"
        >
          {/* header */}
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="font-mono text-[9px] font-medium uppercase tracking-[0.18em] text-faint">
                Live chat · data channel
              </p>
              <p className="font-display text-sm font-bold text-ink">Session chat</p>
            </div>
            <button
              onClick={() => setChatOpen(false)}
              aria-label="Chat band karo"
              className="rounded-ctl p-1.5 text-faint transition-colors hover:bg-surface2 hover:text-ink"
            >
              <X size={16} />
            </button>
          </div>

          {/* messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-3">
            {chatMessages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <span aria-hidden="true" className="text-2xl">
                  👋
                </span>
                <p className="text-sm font-semibold text-dim">Say hi!</p>
                <p className="max-w-[200px] text-xs leading-relaxed text-faint">
                  Messages stay in this session — end pe transcript download hota hai.
                </p>
              </div>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {chatMessages.map((m) => {
                  const isMe = m.from?.identity === localParticipant.identity;
                  const senderName = isMe ? name : m.from?.name || m.from?.identity || "Guest";
                  const role = isMe ? undefined : peers[m.from?.identity ?? ""]?.role;
                  return (
                    <motion.li
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={cx("flex items-start gap-2", isMe && "flex-row-reverse")}
                    >
                      <Avatar name={senderName} size={26} />
                      <div
                        className={cx(
                          "max-w-[75%] rounded-panel border px-2.5 py-1.5",
                          isMe ? "border-accent/30 bg-accent/10" : "border-linesoft bg-surface2/60",
                        )}
                      >
                        <div className="flex items-baseline gap-1.5">
                          <span className={cx("text-[11px] font-bold", isMe ? "text-accent" : role === "mentor" ? "text-accent" : "text-lime")}>
                            {isMe ? "You" : senderName}
                          </span>
                          {!isMe && role && (
                            <span className="font-mono text-[8px] uppercase tracking-[0.1em] text-faint">{role}</span>
                          )}
                          <span className="ml-auto font-mono text-[8px] text-faint">{fmtTime(new Date(m.timestamp))}</span>
                        </div>
                        <p className="mt-0.5 break-words text-[12.5px] leading-snug text-ink">{m.message}</p>
                      </div>
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* composer */}
          <div className="border-t border-line p-3">
            <div className="flex items-center gap-2">
              <input
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder="Message bhejo…"
                aria-label="Chat message"
                className="h-9 flex-1 rounded-ctl border border-line bg-surface2 px-2.5 text-[13px] text-ink placeholder:text-faint focus:border-accent focus:outline-none"
              />
              <button
                onClick={submit}
                disabled={!draft.trim() || isSending}
                aria-label="Message bhejo"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-ctl bg-accent text-accentink transition-all hover:brightness-110 active:scale-95 disabled:opacity-40"
              >
                <Send size={15} />
              </button>
            </div>
            <p className="mt-1.5 font-mono text-[8px] uppercase tracking-[0.12em] text-faint">
              Enter to send · {chatMessages.length} messages
            </p>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
