import { useEffect, useState } from "react";

/**
 * Minimal hash router — production app mein merge karte waqt
 * react-router se replace karna easy hai (same route shape).
 * Routes: #/  → Lobby · #/room/SS-XXXX-XXXX → Room
 */

export type Route = { page: "lobby" } | { page: "room"; code: string };

export function parseHash(): Route {
  const h = window.location.hash.replace(/^#\/?/, "");
  if (h.startsWith("room/")) {
    const code = decodeURIComponent(h.slice(5)).trim();
    if (code) return { page: "room", code };
  }
  return { page: "lobby" };
}

export function navigate(path: string): void {
  window.location.hash = path;
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(parseHash);
  useEffect(() => {
    const onChange = () => setRoute(parseHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return route;
}
