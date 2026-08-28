import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { Role } from "../services/roomService";

export type Theme = "dark" | "light";

interface SessionState {
  name: string;
  setName: (n: string) => void;
  role: Role;
  setRole: (r: Role) => void;
  theme: Theme;
  toggleTheme: () => void;
}

const KEY = "ss.session.v1";

const SessionContext = createContext<SessionState | null>(null);

function load(): { name: string; role: Role; theme: Theme } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<{ name: string; role: Role; theme: Theme }>;
      return {
        name: typeof p.name === "string" ? p.name : "",
        role: p.role === "student" ? "student" : "mentor",
        theme: p.theme === "light" ? "light" : "dark",
      };
    }
  } catch {
    /* corrupt storage — defaults */
  }
  return { name: "", role: "mentor", theme: "dark" };
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(load);
  const [name, setName] = useState(initial.name);
  const [role, setRole] = useState<Role>(initial.role);
  const [theme, setTheme] = useState<Theme>(initial.theme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#070b14" : "#edf1f8");
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ name, role, theme }));
    } catch {
      /* ignore */
    }
  }, [name, role, theme]);

  const toggleTheme = useCallback(() => {
    setTheme((t) => (t === "dark" ? "light" : "dark"));
  }, []);

  const value = useMemo(
    () => ({ name, setName, role, setRole, theme, toggleTheme }),
    [name, role, theme, toggleTheme],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionState {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error("useSession must be used inside <SessionProvider>");
  return ctx;
}
