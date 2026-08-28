import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, type HTMLMotionProps } from "framer-motion";
import { X } from "lucide-react";

/* ---------------- cx ---------------- */

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}

/* ---------------- Button ---------------- */

type ButtonVariant = "primary" | "lime" | "soft" | "ghost" | "danger" | "dangerSoft";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends HTMLMotionProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-accentink font-bold hover:brightness-110 shadow-[0_0_0_1px_rgba(53,224,230,0.35),0_10px_28px_-10px_rgba(53,224,230,0.55)]",
  lime: "bg-lime text-limeink font-bold hover:brightness-105 shadow-[0_10px_28px_-12px_rgba(184,240,79,0.5)]",
  soft: "bg-surface2 text-ink border border-line hover:bg-surface3 hover:border-line",
  ghost: "text-dim hover:text-ink hover:bg-surface2",
  danger: "bg-danger text-white font-bold hover:brightness-110 shadow-[0_10px_28px_-12px_rgba(255,98,98,0.55)]",
  dangerSoft: "bg-danger/10 text-danger border border-danger/30 hover:bg-danger/20",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-10 px-4 text-sm gap-2",
  lg: "h-12 px-5 text-[15px] gap-2.5",
};

export function Button({
  variant = "soft",
  size = "md",
  className,
  children,
  type,
  ...rest
}: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.96 }}
      transition={{ duration: 0.12 }}
      type={type ?? "button"}
      className={cx(
        "inline-flex select-none items-center justify-center whitespace-nowrap rounded-ctl font-semibold transition-all duration-150 disabled:pointer-events-none disabled:opacity-45",
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </motion.button>
  );
}

/* ---------------- Badge ---------------- */

type BadgeTone = "cyan" | "lime" | "dim" | "danger" | "warn";

const BADGE_TONES: Record<BadgeTone, string> = {
  cyan: "border-accent/35 bg-accent/10 text-accent",
  lime: "border-lime/35 bg-lime/10 text-lime",
  dim: "border-line bg-surface2 text-dim",
  danger: "border-danger/35 bg-danger/10 text-danger",
  warn: "border-warn/35 bg-warn/10 text-warn",
};

export function Badge({
  tone = "dim",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-[3px] font-mono text-[10px] font-medium uppercase tracking-[0.14em]",
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ---------------- StatusDot ---------------- */

export function StatusDot({
  tone,
  blink,
  className,
}: {
  tone: "lime" | "warn" | "danger" | "cyan" | "dim";
  blink?: boolean;
  className?: string;
}) {
  const map = {
    lime: "bg-lime",
    warn: "bg-warn",
    danger: "bg-danger",
    cyan: "bg-accent",
    dim: "bg-faint",
  } as const;
  return (
    <span
      aria-hidden="true"
      className={cx("inline-block h-2 w-2 shrink-0 rounded-full", map[tone], blink && "fx-blink", className)}
    />
  );
}

/* ---------------- Modal ---------------- */

export function Modal({
  open,
  onClose,
  title,
  kicker,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  kicker?: string;
  children?: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open ? (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end justify-center p-4 sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-black/65" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="relative w-full max-w-md rounded-card border border-line bg-surface p-5 shadow-[0_28px_70px_-18px_rgba(0,0,0,0.7)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                {kicker ? (
                  <p className="mb-1 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">
                    {kicker}
                  </p>
                ) : null}
                <h2 className="font-display text-lg font-bold text-ink">{title}</h2>
              </div>
              <button
                onClick={onClose}
                className="rounded-ctl p-1.5 text-faint transition-colors hover:bg-surface2 hover:text-ink"
                aria-label="Dialog band karo"
              >
                <X size={16} />
              </button>
            </div>
            {children ? <div className="mt-3 text-sm leading-relaxed text-dim">{children}</div> : null}
            {footer ? <div className="mt-5 flex justify-end gap-2.5">{footer}</div> : null}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

/* ---------------- Avatar (initials, deterministic) ---------------- */

const AVATAR_PALETTE: Array<[string, string]> = [
  ["#35e0e6", "#0a3a40"],
  ["#b8f04f", "#324509"],
  ["#7fd0ff", "#123a56"],
  ["#ffd166", "#4a3608"],
  ["#ff9e7a", "#4a2415"],
];

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function Avatar({
  name,
  size = 40,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() ?? "")
      .join("") || "?";
  const [fg, bg] = AVATAR_PALETTE[hashString(name || "?") % AVATAR_PALETTE.length];
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold ring-1 ring-line",
        className,
      )}
      style={{ width: size, height: size, backgroundColor: bg, color: fg, fontSize: Math.round(size * 0.36) }}
    >
      {initials}
    </span>
  );
}

/* ---------------- Kbd ---------------- */

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="inline-flex min-w-[20px] items-center justify-center rounded-md border border-line bg-surface2 px-1.5 py-0.5 font-mono text-[10px] font-medium text-dim shadow-[inset_0_-1.5px_0_var(--ss-line)]">
      {children}
    </kbd>
  );
}

/* ---------------- Tooltip (CSS, hover + focus-within) ---------------- */

export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span className="tip" data-tip={label}>
      {children}
    </span>
  );
}

/* ---------------- ProgressBar ---------------- */

const BAR_TONES = {
  cyan: "bg-accent",
  lime: "bg-lime",
  warn: "bg-warn",
  danger: "bg-danger",
} as const;

export function ProgressBar({
  value,
  tone = "cyan",
  label,
  className,
}: {
  value: number;
  tone?: keyof typeof BAR_TONES;
  label?: string;
  className?: string;
}) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Progress"}
      className={cx("h-1.5 w-full overflow-hidden rounded-full bg-surface3", className)}
    >
      <div
        className={cx("h-full rounded-full transition-[width] duration-500 ease-out", BAR_TONES[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

/* ---------------- shared input class ---------------- */

export const inputCls =
  "h-10 w-full rounded-ctl border border-line bg-surface2 px-3 text-sm text-ink placeholder:text-faint transition-colors focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25";
