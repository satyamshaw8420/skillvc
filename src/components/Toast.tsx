import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type ToastTone = "info" | "success" | "danger";

export interface ToastInput {
  title: string;
  desc?: string;
  tone?: ToastTone;
}

interface ToastItem extends ToastInput {
  id: number;
  tone: ToastTone;
}

interface ToastContextValue {
  push: (t: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TONE_META: Record<ToastTone, { icon: typeof Info; bar: string; text: string }> = {
  info: { icon: Info, bar: "bg-accent", text: "text-accent" },
  success: { icon: CheckCircle2, bar: "bg-lime", text: "text-lime" },
  danger: { icon: AlertTriangle, bar: "bg-danger", text: "text-danger" },
};

function ToastCard({ toast, onDone }: { toast: ToastItem; onDone: (id: number) => void }) {
  const meta = TONE_META[toast.tone];
  const Icon = meta.icon;

  // Auto-dismiss — per-card timer, unmount-safe
  useEffect(() => {
    const id = window.setTimeout(() => onDone(toast.id), 3800);
    return () => window.clearTimeout(id);
  }, [toast.id, onDone]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 8, scale: 0.96 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="pointer-events-auto relative flex w-[320px] items-start gap-3 overflow-hidden rounded-panel border border-line bg-surface p-3.5 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.55)]"
      role="status"
    >
      <span className={`absolute inset-y-0 left-0 w-[3px] ${meta.bar}`} aria-hidden="true" />
      <Icon size={17} className={`mt-0.5 shrink-0 ${meta.text}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-bold leading-snug text-ink">{toast.title}</p>
        {toast.desc ? <p className="mt-0.5 text-xs leading-snug text-dim">{toast.desc}</p> : null}
      </div>
      <button
        onClick={() => onDone(toast.id)}
        className="shrink-0 rounded-md p-1 text-faint transition-colors hover:bg-surface2 hover:text-ink"
        aria-label="Notification band karo"
      >
        <X size={14} />
      </button>
    </motion.div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(1);

  const push = useCallback((t: ToastInput) => {
    const id = idRef.current++;
    setItems((prev) => [...prev.slice(-3), { tone: "info", ...t, id }]);
  }, []);

  const dismiss = useCallback((id: number) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-label="Notifications"
        className="pointer-events-none fixed bottom-5 right-5 z-[70] flex flex-col items-end gap-2.5"
      >
        <AnimatePresence mode="popLayout">
          {items.map((t) => (
            <ToastCard key={t.id} toast={t} onDone={dismiss} />
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
