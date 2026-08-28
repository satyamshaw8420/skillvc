import { useState } from "react";
import { motion } from "framer-motion";
import { Star, CheckCircle2 } from "lucide-react";
import { useToast } from "./Toast";
import { Button, cx, inputCls } from "./ui";

const FEEDBACK_KEY = "ss.feedback.v1";

interface FeedbackEntry {
  room: string;
  rating: number;
  note: string;
  attachToPassport: boolean;
  at: number;
}

function saveFeedback(entry: FeedbackEntry): void {
  try {
    const raw = localStorage.getItem(FEEDBACK_KEY);
    const list: FeedbackEntry[] = raw ? JSON.parse(raw) : [];
    list.push(entry);
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify(list));
  } catch {
    /* ignore */
  }
}

export function FeedbackForm({ room }: { room: string }) {
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [note, setNote] = useState("");
  const [attach, setAttach] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { push } = useToast();

  const submit = () => {
    if (rating === 0) {
      push({ tone: "danger", title: "Rating select karo", desc: "Kam se kam 1 star chuno." });
      return;
    }
    saveFeedback({ room, rating, note: note.trim(), attachToPassport: attach, at: Date.now() });
    setSubmitted(true);
    push({
      tone: "success",
      title: "Feedback save ho gaya",
      desc: attach ? "Skill Passport se attach hoga (demo)" : "Sirf is browser mein saved",
    });
  };

  if (submitted) {
    return (
      <div className="flex items-center gap-3 rounded-card border border-lime/30 bg-lime/10 p-4">
        <CheckCircle2 size={22} className="shrink-0 text-lime" />
        <div>
          <p className="text-sm font-bold text-ink">Shukriya! Feedback record ho gaya.</p>
          <p className="text-xs text-dim">
            {rating} star · {attach ? "Skill Passport se attach" : "local only"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-card border border-line bg-surface p-5">
      <p className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-faint">Session feedback</p>

      <div className="mt-3 flex items-center gap-1" role="radiogroup" aria-label="Star rating">
        {[1, 2, 3, 4, 5].map((s) => {
          const filled = s <= (hover || rating);
          return (
            <motion.button
              key={s}
              whileTap={{ scale: 0.85 }}
              onClick={() => setRating(s)}
              onMouseEnter={() => setHover(s)}
              onMouseLeave={() => setHover(0)}
              role="radio"
              aria-checked={rating === s}
              aria-label={`${s} star`}
              className="p-1"
            >
              <Star
                size={26}
                className={cx("transition-colors", filled ? "fill-warn text-warn" : "text-line")}
              />
            </motion.button>
          );
        })}
        {rating > 0 && (
          <span className="ml-2 font-mono text-xs font-bold text-warn">{rating}/5</span>
        )}
      </div>

      <textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        maxLength={300}
        rows={3}
        placeholder="Session kaisa raha? (optional)"
        className={cx(inputCls, "mt-3 h-auto resize-none py-2.5")}
      />

      <label className="mt-3 flex cursor-pointer items-center gap-2.5 text-sm text-dim">
        <input
          type="checkbox"
          checked={attach}
          onChange={(e) => setAttach(e.target.checked)}
          className="h-4 w-4 accent-[var(--ss-accent)]"
        />
        Skill Passport se attach karo
      </label>

      <Button variant="primary" className="mt-4 w-full" onClick={submit}>
        Submit feedback
      </Button>
    </div>
  );
}
