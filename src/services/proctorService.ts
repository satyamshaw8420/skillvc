/**
 * proctorService — STEP 12 mein implement hoga (MediaPipe tasks-vision).
 * Privacy hard-rule: video frames KABHI store ya upload nahi honge —
 * sirf browser mein compute kiye gaye numeric signals bahar aayenge.
 * Interface abhi se locked hai taaki FocusMonitor panel seedha plug ho.
 */

export interface FocusSignals {
  /** Frame mein face present hai ya nahi — rolling %. */
  presence: number;
  /** Gaze kitna stable hai (0–100). */
  gazeStability: number;
  /** Head movement intensity (0–100, kam = shaant). */
  headMovement: number;
}

export interface ProctorEngine {
  /** Camera video element pe detection loop shuru karo. */
  start(video: HTMLVideoElement, onSignals: (s: FocusSignals) => void): Promise<void>;
  /** Detection loop roko, resources release karo. */
  stop(): void;
}

export function createProctorEngine(): ProctorEngine {
  throw new Error("Proctor engine Step 12 mein implement hoga (@mediapipe/tasks-vision).");
}
