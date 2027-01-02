"use client";

// The glass lens that carries the selection from one tab to the next, magnifying
// what it passes over. Only there during the move: at rest the selected tab wears
// its own flat capsule (`tabFill`). Used by the phone menu and by Chips.
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { FPS, atRest, lensMotion, lensShape, type LensFrame } from "@/lib/lens-motion";

/** Magnification under a fully lifted lens. */
const ZOOM = 0.22;
const FILL = "bg-ink/14";

export const tabFill = (selected: boolean) => `rounded-full ${selected ? FILL : ""}`;

/** `row` holds one child per tab; `children` draws the same row again, seen through the lens. */
export function TabLens({ row, index, children }: { row: RefObject<HTMLElement | null>; index: number; children: ReactNode }) {
  const lens = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const shown = useRef(index);
  const flight = useRef<{ animations: Animation[]; frames: LensFrame[] } | null>(null);

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = index;
    if (index === before) return;

    // A tap during the flight bends it: same place, same speed, new target
    const last = flight.current;
    const elapsed = last?.animations[0].playState === "running" ? Number(last.animations[0].currentTime) : null;
    last?.animations.forEach((a) => a.cancel());
    flight.current = null;
    if (index < 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const tabs = [...row.current!.children] as HTMLElement[];
    const slot = (i: number) => ({ x: tabs[i].offsetLeft + tabs[i].offsetWidth / 2, w: tabs[i].offsetWidth });
    const to = slot(index);
    const from =
      last && elapsed !== null
        ? last.frames[Math.min(last.frames.length - 1, Math.round((elapsed / 1000) * FPS))]
        : atRest(slot(before < 0 ? index : before));

    const frames = lensMotion(from, to);
    const timing = { duration: ((frames.length - 1) / FPS) * 1000 };
    const play = (el: HTMLElement, frame: (f: LensFrame) => Keyframe) => el.animate(frames.map(frame), timing);
    const clear = (f: LensFrame) => Math.min(1, Math.max(0, f.lift * 1.8));
    const scale = (f: LensFrame) => {
      const { sx, sy } = lensShape(f);
      return { sx: (sx * f.w) / to.w, sy };
    };
    const middle = to.w / 2;
    const height = row.current!.offsetHeight;
    lens.current!.style.width = `${to.w}px`;
    copy.current!.style.width = `${row.current!.offsetWidth}px`;

    const animations = [
      play(lens.current!, (f) => {
        const { sx, sy } = scale(f);
        return { visibility: "visible", transform: `translateX(${f.x - middle}px) scale(${sx}, ${sy})` };
      }),
      play(glass.current!, (f) => ({ opacity: clear(f) })),
      play(flat.current!, (f) => ({ opacity: 1 - clear(f) })),
      // Undoes the lens's own movement and stretch, then zooms around its centre
      play(copy.current!, (f) => {
        const { sx, sy } = scale(f);
        const zoom = 1 + ZOOM * Math.max(0, f.lift);
        const ax = zoom / sx;
        const ay = zoom / sy;
        return { transform: `translate(${middle - f.x * ax}px, ${(height / 2) * (1 - ay)}px) scale(${ax}, ${ay})` };
      }),
      // The tab puts its own capsule on when the lens has landed
      tabs[index].animate({ backgroundColor: ["transparent", "transparent"] }, timing),
    ];
    flight.current = { animations, frames };
  }, [index, row]);

  return (
    <div ref={lens} aria-hidden="true" className="pointer-events-none invisible absolute inset-y-0 left-0">
      <div ref={flat} className={`absolute inset-0 rounded-full ${FILL}`} />
      <div ref={glass} className="lens rim absolute inset-0 overflow-hidden rounded-full opacity-0">
        <div ref={copy} className="absolute inset-y-0 left-0 flex origin-top-left">
          {children}
        </div>
      </div>
    </div>
  );
}
