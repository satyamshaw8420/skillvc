import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  Camera,
  ChevronRight,
  GraduationCap,
  Mic,
  Moon,
  Sun,
  Trash2,
  UserRound,
  Video,
} from "lucide-react";
import { useSession } from "../context/SessionContext";
import { useToast } from "../components/Toast";
import { navigate } from "../lib/router";
import {
  addRecentRoom,
  clearRecentRooms,
  generateRoomCode,
  getRecentRooms,
  normalizeRoomCode,
  pingTokenServer,
  removeRecentRoom,
  type RecentRoom,
  type Role,
} from "../services/roomService";
import { timeAgo, useClock } from "../hooks/useTimer";
import {
  Avatar,
  Badge,
  Button,
  Kbd,
  Modal,
  ProgressBar,
  StatusDot,
  Tooltip,
  cx,
  inputCls,
} from "../components/ui";

/* ---------------- device permission mini-strip ---------------- */

type PermState = PermissionState | "unknown";

function useMediaPermissions() {
  const [mic, setMic] = useState<PermState>("unknown");
  const [cam, setCam] = useState<PermState>("unknown");

  useEffect(() => {
    let live = true;
    const statuses: PermissionStatus[] = [];

    const watch = async (name: "microphone" | "camera", set: (s: PermState) => void) => {
      try {
        const st = await navigator.permissions.query({ name: name as PermissionName });
        if (!live) return;
        set(st.state);
        statuses.push(st);
        st.onchange = () => {
          if (live) set(st.state);
        };
      } catch {
        if (live) set("unknown");
      }
    };

    void watch("microphone", setMic);
    void watch("camera", setCam);
    return () => {
      live = false;
      statuses.forEach((s) => {
        s.onchange = null;
      });
    };
  }, []);

  return { mic, cam };
}

const PERM_META: Record<PermState, { label: string; tone: "lime" | "warn" | "danger" | "dim" }> = {
  granted: { label: "Ready", tone: "lime" },
  prompt: { label: "Permission due", tone: "warn" },
  denied: { label: "Denied", tone: "danger" },
  unknown: { label: "Join pe check", tone: "dim" },
};

/* ---------------- sample board data (realistic, no lorem) ---------------- */

const SAMPLE_SESSIONS = [
  {
    time: "16:30",
    live: true,
    title: "Spring Boot Code Review",
    mentor: "Dr. Kavita Nair",
    track: "Backend Track",
    occupancy: 66,
    seats: "4/6 live",
  },
  {
    time: "17:30",
    live: false,
    title: "System Design Mock: URL Shortener",
    mentor: "Arjun Mehta",
    track: "Backend Track",
    occupancy: 50,
    seats: "3 seats left",
  },
  {
    time: "19:00",
    live: false,
    title: "React Performance Clinic",
    mentor: "Sana Qureshi",
    track: "Frontend Track",
    occupancy: 17,
    seats: "5 seats left",
  },
];

/* ---------------- small living element: idle EQ bars ---------------- */

function EqBars() {
  const heights = [0.55, 0.9, 0.4, 1, 0.7];
  return (
    <span className="flex h-4 items-end gap-[3px]" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className="eq-bar w-[3px] rounded-sm bg-accent"
          style={{ height: `${h * 100}%`, animationDelay: `${i * 0.13}s` }}
        />
      ))}
    </span>
  );
}

function LogoMark() {
  return (
    <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="var(--ss-surface-2)" stroke="var(--ss-line)" />
      <circle cx="16" cy="16" r="2.4" fill="var(--ss-accent)" />
      <path
        d="M11 21a7 7 0 0 1 0-10M21 11a7 7 0 0 1 0 10"
        stroke="var(--ss-accent)"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M7.8 24.2a11.5 11.5 0 0 1 0-16.4M24.2 7.8a11.5 11.5 0 0 1 0 16.4"
        stroke="var(--ss-lime)"
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
        opacity="0.85"
      />
    </svg>
  );
}

/* ============================================================
   Lobby — broadcast control-room board
   ============================================================ */

export default function Lobby() {
  const { name, setName, role, setRole, theme, toggleTheme } = useSession();
  const { push } = useToast();
  const { mic, cam } = useMediaPermissions();
  const now = useClock(1000);

  const [codeInput, setCodeInput] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);
  const [recents, setRecents] = useState<RecentRoom[]>(() => getRecentRooms());
  const [confirmClear, setConfirmClear] = useState(false);
  const [tokenPing, setTokenPing] = useState<"checking" | "up" | "down">("checking");

  useEffect(() => {
    let live = true;
    const ping = async () => {
      const ok = await pingTokenServer();
      if (live) setTokenPing(ok ? "up" : "down");
    };
    void ping();
    const id = window.setInterval(ping, 8000);
    return () => {
      live = false;
      window.clearInterval(id);
    };
  }, []);

  const displayName = name.trim() || "Guest";

  function handleCreate() {
    const code = generateRoomCode();
    setRecents(addRecentRoom({ code, role, at: Date.now() }));
    push({
      tone: "success",
      title: `Room ${code} ready`,
      desc: "LiveKit video connect Step 7 mein wire hoga.",
    });
    navigate(`/room/${code}`);
  }

  function handleJoin(e: FormEvent) {
    e.preventDefault();
    const normalized = normalizeRoomCode(codeInput);
    if (!normalized) {
      setCodeError("Format: SS-XXXX-XXXX — 8 chars, 0/O/1/l allowed nahi.");
      setShaking(true);
      window.setTimeout(() => setShaking(false), 450);
      return;
    }
    setCodeError(null);
    setRecents(addRecentRoom({ code: normalized, role, at: Date.now() }));
    push({ tone: "info", title: `${normalized} join ho raha hai`, desc: "Placeholder shell — real connect Step 7 mein." });
    navigate(`/room/${normalized}`);
  }

  function openRecent(code: string) {
    navigate(`/room/${code}`);
  }

  function dropRecent(code: string) {
    setRecents(removeRecentRoom(code));
  }

  const timeStr = now.toLocaleTimeString("en-IN", { hour12: false });
  const dateStr = now
    .toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short" })
    .toUpperCase();

  return (
    <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-5 pb-8 sm:px-8">
      {/* ---------- top bar ---------- */}
      <header className="flex items-center justify-between py-6">
        <div className="flex items-center gap-3">
          <LogoMark />
          <div className="leading-tight">
            <p className="font-display text-[17px] font-bold tracking-tight text-ink">SkillSignal</p>
            <p className="font-mono text-[9px] font-medium uppercase tracking-[0.3em] text-faint">Sessions</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden font-mono text-[10px] uppercase tracking-[0.18em] text-faint sm:block">
            demo build 0.1.0
          </span>
          <Tooltip label={theme === "dark" ? "Light theme" : "Dark theme"}>
            <button
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Light theme on karo" : "Dark theme on karo"}
              className="flex h-10 w-10 items-center justify-center rounded-ctl border border-line bg-surface2 text-dim transition-all duration-150 hover:border-line hover:bg-surface3 hover:text-ink active:scale-95"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={theme}
                  initial={{ rotate: -70, opacity: 0 }}
                  animate={{ rotate: 0, opacity: 1 }}
                  exit={{ rotate: 70, opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="flex"
                >
                  {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
                </motion.span>
              </AnimatePresence>
            </button>
          </Tooltip>
        </div>
      </header>

      {/* ---------- board ---------- */}
      <main className="grid flex-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_396px]">
        {/* ===== left: session console ===== */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-card border border-line bg-surface p-6 sm:p-8"
          aria-label="Session console"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <Badge tone="cyan">Live console</Badge>
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
              Skillsignal // verified mentorship
            </span>
          </div>

          <h1 className="mt-4 font-display text-4xl font-bold leading-[1.04] tracking-tight text-ink sm:text-[52px]">
            Session floor
            <br />
            is <span className="text-accent">on air.</span>
          </h1>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-dim">
            Mentorship aur practical-verification rooms — LiveKit Cloud pe real video, real-time chat,
            end-to-end. Room banao, code share karo, signal verify karo.
          </p>

          {/* identity */}
          <div className="mt-8 grid gap-4 sm:grid-cols-[minmax(0,1fr)_240px]">
            <div>
              <label
                htmlFor="ss-name"
                className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint"
              >
                Your name
              </label>
              <input
                id="ss-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={32}
                placeholder="e.g. Rahul Sharma"
                autoComplete="name"
                className={inputCls}
              />
            </div>
            <div>
              <span className="mb-1.5 block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">
                Role
              </span>
              <div
                role="radiogroup"
                aria-label="Role chuno"
                className="flex rounded-ctl border border-line bg-surface2 p-1"
              >
                {(["mentor", "student"] as Role[]).map((r) => (
                  <button
                    key={r}
                    role="radio"
                    aria-checked={role === r}
                    onClick={() => setRole(r)}
                    className={cx(
                      "relative flex h-8 flex-1 items-center justify-center gap-1.5 rounded-[6px] text-[13px] font-semibold transition-colors",
                      role === r ? "text-ink" : "text-faint hover:text-dim",
                    )}
                  >
                    {role === r ? (
                      <motion.span
                        layoutId="role-thumb"
                        className="absolute inset-0 rounded-[6px] border border-accent/40 bg-surface3"
                        transition={{ type: "spring", stiffness: 520, damping: 38 }}
                      />
                    ) : null}
                    <span className="relative z-10 flex items-center gap-1.5">
                      {r === "mentor" ? (
                        <GraduationCap size={15} className={role === r ? "text-accent" : undefined} />
                      ) : (
                        <UserRound size={15} className={role === r ? "text-accent" : undefined} />
                      )}
                      {r === "mentor" ? "Mentor" : "Student"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* create */}
          <div className="mt-6">
            <Button variant="primary" size="lg" className="w-full sm:w-auto sm:min-w-[280px]" onClick={handleCreate}>
              <Video size={18} aria-hidden="true" />
              Create Session
              <ArrowRight size={16} aria-hidden="true" className="opacity-70" />
            </Button>
            <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
              8-char unambiguous code generate hoga · SS-XXXX-XXXX
            </p>
          </div>

          {/* divider */}
          <div className="my-6 flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-linesoft" />
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-faint">ya code se join karo</span>
            <span className="h-px flex-1 bg-linesoft" />
          </div>

          {/* join */}
          <form onSubmit={handleJoin} noValidate>
            <div className={cx("flex flex-col gap-2.5 sm:flex-row", shaking && "fx-shake")}>
              <div className="flex-1">
                <label htmlFor="ss-code" className="sr-only">
                  Room code
                </label>
                <input
                  id="ss-code"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value.toUpperCase());
                    if (codeError) setCodeError(null);
                  }}
                  placeholder="SS-8K2M-Q4TZ"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={codeError ? true : undefined}
                  aria-describedby={codeError ? "ss-code-error" : undefined}
                  className={cx(
                    inputCls,
                    "h-12 font-mono text-[15px] font-medium tracking-[0.14em] placeholder:tracking-[0.14em]",
                    codeError && "border-danger/60 focus:border-danger focus:ring-danger/20",
                  )}
                />
              </div>
              <Button type="submit" variant="lime" size="lg" className="sm:w-[132px]">
                Join
                <ArrowRight size={16} aria-hidden="true" />
              </Button>
            </div>
            <div className="mt-2 min-h-[18px]" aria-live="polite">
              {codeError ? (
                <p id="ss-code-error" className="flex items-center gap-1.5 text-xs font-semibold text-danger">
                  <AlertCircle size={13} aria-hidden="true" />
                  {codeError}
                </p>
              ) : null}
            </div>
          </form>

          {/* device strip */}
          <div className="mt-4 rounded-panel border border-linesoft bg-surface2/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">
                Device check
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                full preview → Step 6
              </span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-x-7 gap-y-2.5">
              {(
                [
                  { icon: <Mic size={14} aria-hidden="true" />, label: "Mic", state: mic },
                  { icon: <Camera size={14} aria-hidden="true" />, label: "Camera", state: cam },
                ] as const
              ).map((d) => {
                const meta = PERM_META[d.state];
                return (
                  <span key={d.label} className="flex items-center gap-2 text-[13px] font-semibold text-ink">
                    <span className="text-dim">{d.icon}</span>
                    {d.label}
                    <StatusDot tone={meta.tone} />
                    <span className="text-xs font-medium text-dim">{meta.label}</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* keyboard hints */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-faint">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em]">Room keys</span>
            <span className="flex items-center gap-1.5">
              <Kbd>M</Kbd> mic
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>C</Kbd> camera
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>R</Kbd> raise
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>/</Kbd> chat
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em]">wiring → Step 8</span>
          </div>
        </motion.section>

        {/* ===== right: live board ===== */}
        <aside className="flex flex-col gap-5" aria-label="Live board">
          {/* status / clock */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-card border border-line bg-surface p-6"
            aria-label="System status"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-faint">
                Live board
              </span>
              <span className="flex items-center gap-1.5">
                <StatusDot tone="lime" blink />
                <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-lime">
                  On air
                </span>
              </span>
            </div>

            <p className="tnum mt-4 font-display text-[56px] font-bold leading-none tracking-tight text-ink">
              {timeStr}
            </p>
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.22em] text-faint">{dateStr} · IST</p>

            <dl className="mt-5 divide-y divide-linesoft border-t border-linesoft">
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">LiveKit Cloud</dt>
                <dd className="flex items-center gap-2">
                  <Badge tone={tokenPing === "up" ? "lime" : "warn"}>
                    {tokenPing === "up" ? "Configured" : "Standby"}
                  </Badge>
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">Token endpoint</dt>
                <dd className="flex items-center gap-2">
                  <StatusDot
                    tone={tokenPing === "up" ? "lime" : tokenPing === "down" ? "danger" : "dim"}
                    blink={tokenPing === "checking"}
                  />
                  <span
                    className={cx(
                      "font-mono text-[11px]",
                      tokenPing === "up" ? "text-lime" : tokenPing === "down" ? "text-danger" : "text-faint",
                    )}
                  >
                    {tokenPing === "up" ? "Operational" : tokenPing === "down" ? "Down — server start karo" : "Pinging…"}
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">Signal</dt>
                <dd className="flex items-center gap-2.5">
                  <EqBars />
                  <span className="font-mono text-[11px] text-faint">idle</span>
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-dim">Identity</dt>
                <dd className="flex items-center gap-2">
                  <Avatar name={displayName} size={22} />
                  <span className="max-w-[120px] truncate text-xs font-bold text-ink">{displayName}</span>
                  <Badge tone={role === "mentor" ? "cyan" : "lime"}>{role}</Badge>
                </dd>
              </div>
            </dl>
          </motion.section>

          {/* recent rooms */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-card border border-line bg-surface p-6"
            aria-label="Recent rooms"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-faint">
                Recent rooms
              </span>
              {recents.length > 0 ? (
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-faint">{recents.length}/6</span>
                  <Tooltip label="Sab clear karo">
                    <button
                      onClick={() => setConfirmClear(true)}
                      aria-label="Recent rooms clear karo"
                      className="rounded-md p-1.5 text-faint transition-colors hover:bg-surface2 hover:text-danger"
                    >
                      <Trash2 size={14} />
                    </button>
                  </Tooltip>
                </div>
              ) : null}
            </div>

            {recents.length === 0 ? (
              <div className="mt-4 rounded-panel border border-dashed border-line px-4 py-6 text-center">
                <p className="text-sm font-semibold text-dim">Abhi koi room nahi</p>
                <p className="mt-1 text-xs text-faint">Create ya join karo — rooms yahan save hongi.</p>
              </div>
            ) : (
              <ul className="mt-3 flex flex-col gap-2">
                <AnimatePresence initial={false}>
                  {recents.map((r) => (
                    <motion.li
                      key={r.code}
                      layout
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: 24 }}
                      transition={{ duration: 0.22 }}
                      className="group relative"
                    >
                      <button
                        onClick={() => openRecent(r.code)}
                        className="flex w-full items-center gap-3 rounded-panel border border-linesoft bg-surface2/60 px-3.5 py-2.5 text-left transition-all duration-150 hover:border-accent/40 hover:bg-surface3"
                      >
                        <span className="font-mono text-[13px] font-bold tracking-[0.08em] text-accent">
                          {r.code}
                        </span>
                        <Badge tone={r.role === "mentor" ? "cyan" : "lime"}>{r.role}</Badge>
                        <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.1em] text-faint">
                          {timeAgo(r.at)}
                        </span>
                        <ChevronRight
                          size={15}
                          aria-hidden="true"
                          className="text-faint transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-accent"
                        />
                      </button>
                      <button
                        onClick={() => dropRecent(r.code)}
                        aria-label={`${r.code} list se hatao`}
                        className="absolute -right-1.5 -top-1.5 hidden h-5 w-5 items-center justify-center rounded-full border border-line bg-surface3 text-[10px] font-bold text-dim shadow-sm transition-colors hover:border-danger/50 hover:text-danger group-hover:flex"
                      >
                        ×
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </motion.section>

          {/* sample sessions board */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="rounded-card border border-line bg-surface p-6"
            aria-label="Aaj ke sample sessions"
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-faint">
                Aaj ke sessions
              </span>
              <Badge tone="dim">Sample board</Badge>
            </div>

            <ul className="mt-3 flex flex-col">
              {SAMPLE_SESSIONS.map((s) => (
                <li
                  key={s.title}
                  className="group flex items-center gap-4 border-b border-linesoft py-3.5 transition-colors last:border-b-0 hover:bg-surface2/50"
                >
                  <div className="w-[52px] shrink-0">
                    {s.live ? (
                      <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-lime">
                        <StatusDot tone="lime" blink />
                        LIVE
                      </span>
                    ) : (
                      <span className="tnum font-display text-lg font-bold text-ink">{s.time}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-ink">{s.title}</p>
                    <p className="mt-0.5 truncate font-mono text-[10px] uppercase tracking-[0.12em] text-faint">
                      {s.mentor} · {s.track}
                    </p>
                    <ProgressBar
                      value={s.occupancy}
                      tone={s.live ? "lime" : "cyan"}
                      label={`${s.title} occupancy`}
                      className="mt-2 h-1"
                    />
                  </div>
                  <span className="shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-dim">
                    {s.seats}
                  </span>
                </li>
              ))}
            </ul>
          </motion.section>
        </aside>
      </main>

      {/* ---------- footer ---------- */}
      <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-linesoft pt-5 font-mono text-[10px] uppercase tracking-[0.16em] text-faint">
        <span>SkillSignal Sessions — verified student career platform</span>
        <span>LiveKit Cloud · React 18 · token endpoint → Step 3</span>
      </footer>

      {/* clear-recents confirm */}
      <Modal
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        kicker="Confirm"
        title="Recent rooms clear karein?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmClear(false)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                clearRecentRooms();
                setRecents([]);
                setConfirmClear(false);
                push({ tone: "success", title: "Recent rooms clear ho gaye" });
              }}
            >
              Clear all
            </Button>
          </>
        }
      >
        Saved rooms sirf is browser ke localStorage se hatenge — running sessions pe koi asar nahi.
      </Modal>
    </div>
  );
}
