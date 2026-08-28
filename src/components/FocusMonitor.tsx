import { Eye } from "lucide-react";
import { Badge, ProgressBar } from "./ui";

/**
 * FocusMonitor — STEP 12 mein MediaPipe face-detection signals ke saath
 * live hoga (presence %, gaze stability, head movement). Privacy hard-rule:
 * video frames kabhi store/upload nahi honge. Abhi clean placeholder hai.
 */
export function FocusMonitor() {
  return (
    <div className="rounded-card border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-faint">
          <Eye size={13} />
          Focus monitor
        </span>
        <Badge tone="dim">Step 12</Badge>
      </div>

      <div className="mt-3 flex flex-col gap-3">
        {[
          { label: "Presence", value: 0 },
          { label: "Gaze stability", value: 0 },
          { label: "Head movement", value: 0 },
        ].map((m) => (
          <div key={m.label}>
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-dim">{m.label}</span>
              <span className="font-mono text-[9px] text-faint">—</span>
            </div>
            <ProgressBar value={m.value} tone="cyan" label={m.label} />
          </div>
        ))}
      </div>

      <p className="mt-3 text-[11px] leading-relaxed text-faint">
        Consent-based proctoring signals yahan dikhenge — browser-only, koi frame upload nahi hota.
      </p>
    </div>
  );
}
