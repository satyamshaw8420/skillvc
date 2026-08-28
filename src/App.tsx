import { MotionConfig } from "framer-motion";
import { SessionProvider } from "./context/SessionContext";
import { ToastProvider } from "./components/Toast";
import { AmbientBackground } from "./components/AmbientBackground";
import { useRoute } from "./lib/router";
import Lobby from "./pages/Lobby";
import Room from "./pages/Room";

function Shell() {
  const route = useRoute();
  if (route.page === "room") return <Room key={route.code} code={route.code} />;
  return <Lobby />;
}

export default function App() {
  return (
    <SessionProvider>
      <ToastProvider>
        {/* reducedMotion="user" — prefers-reduced-motion respect, states intact */}
        <MotionConfig reducedMotion="user">
          <AmbientBackground />
          <Shell />
        </MotionConfig>
      </ToastProvider>
    </SessionProvider>
  );
}
