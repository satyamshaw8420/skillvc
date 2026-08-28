/**
 * Layered ambient background — subtle grid + soft radial glows + noise.
 * Aurora blobs nahi; structured control-room feel. Pure CSS, pointer-inert.
 */
export function AmbientBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* base grid, top-left biased mask */}
      <div className="fx-grid fx-grid-mask absolute inset-0 opacity-70" />

      {/* soft radial glows — slow drift, reduced-motion mein static */}
      <div
        className="fx-drift absolute -left-[14%] -top-[20%] h-[60vh] w-[60vh] rounded-full"
        style={{ background: "radial-gradient(closest-side, rgba(53,224,230,0.14), transparent 70%)" }}
      />
      <div
        className="fx-drift absolute -bottom-[24%] -right-[16%] h-[66vh] w-[66vh] rounded-full"
        style={{
          background: "radial-gradient(closest-side, rgba(184,240,79,0.10), transparent 70%)",
          animationDelay: "-12s",
        }}
      />

      {/* film grain */}
      <div className="fx-noise absolute inset-0" />

      {/* vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(125% 105% at 50% 0%, transparent 52%, color-mix(in srgb, var(--ss-bg) 66%, transparent) 100%)",
        }}
      />
    </div>
  );
}
