// How the glass lens moves between tabs, after the iOS tab bar: it swells, springs
// across stretching with its speed, overshoots a little and sinks back.
// Solved ahead as frames, so the browser can play it without running any script
// while the next page renders.

export const FPS = 60;
const STEPS = 4;
const MAX_FRAMES = 72;

const TRAVEL = { stiffness: 380, damping: 26 };
const SWELL = { stiffness: 420, damping: 29 };
/** How long the lens stays lifted before it starts to sink. */
const LIFTED = 0.2;

/** A tab, or the lens over it: centre and width in px. */
export type Slot = { x: number; w: number };
/** `v`, `dw`: speed of the centre and of the width. `lift`, `dLift`: 0 flat capsule, 1 clear lens. */
export type LensFrame = Slot & { v: number; dw: number; lift: number; dLift: number };

export const atRest = (slot: Slot): LensFrame => ({ ...slot, v: 0, dw: 0, lift: 0, dLift: 0 });

const pull = (s: typeof TRAVEL, offset: number, speed: number) => -s.stiffness * offset - s.damping * speed;

/** Every frame from one state to rest at `to`. */
export function lensMotion(from: LensFrame, to: Slot): LensFrame[] {
  const frames = [from];
  let { x, v, w, dw, lift, dLift } = from;
  const dt = 1 / (FPS * STEPS);
  while (frames.length < MAX_FRAMES) {
    const lifted = frames.length / FPS < LIFTED ? 1 : 0;
    for (let i = 0; i < STEPS; i++) {
      v += pull(TRAVEL, x - to.x, v) * dt;
      x += v * dt;
      dw += pull(TRAVEL, w - to.w, dw) * dt;
      w += dw * dt;
      dLift += pull(SWELL, lift - lifted, dLift) * dt;
      lift += dLift * dt;
    }
    const arrived = Math.abs(x - to.x) < 0.2 && Math.abs(v) < 8 && Math.abs(w - to.w) < 0.2;
    if (!lifted && arrived && Math.abs(lift) < 0.01 && Math.abs(dLift) < 0.2) break;
    frames.push({ x, v, w, dw, lift, dLift });
  }
  frames.push(atRest(to));
  return frames;
}

/** Longer and thinner with speed, larger with lift. */
export function lensShape({ v, lift }: LensFrame): { sx: number; sy: number } {
  const speed = Math.abs(v);
  const size = 1 + 0.24 * lift;
  return { sx: size * (1 + Math.min(0.45, speed / 2200)), sy: size * (1 - Math.min(0.14, speed / 7000)) };
}
