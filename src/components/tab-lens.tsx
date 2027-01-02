"use client";

// The selected tab of the floating menu. At rest a flat capsule; on the way to
// another tab a clear lens that magnifies the icons it passes over.
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AT_REST, FPS, lensMotion, lensShape, type LensFrame } from "@/lib/lens-motion";
import { cn } from "./ui";

/** Magnification of the icons under a fully lifted lens. */
const ZOOM = 0.22;

export function TabLens({ index, count, children }: { index: number; count: number; children: ReactNode }) {
  const lens = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLDivElement>(null);
  const flat = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const shown = useRef(index);
  const running = useRef<{ animation: Animation; frames: LensFrame[] } | null>(null);

  // With no tab selected the lens fades out where it was
  const [place, setPlace] = useState(Math.max(index, 0));
  if (index >= 0 && index !== place) setPlace(index);

  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = index;
    if (index === before || index < 0 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const width = lens.current!.offsetWidth;
    const height = lens.current!.offsetHeight;
    const to = index * width;
    // A tap during the flight bends it: same place, same speed, new target
    const last = running.current;
    const flying = last?.animation.playState === "running";
    const from = flying
      ? last!.frames[Math.min(last!.frames.length - 1, Math.round((Number(last!.animation.currentTime) / 1000) * FPS))]
      : { ...AT_REST, x: (before < 0 ? index : before) * width };

    const frames = lensMotion(from, to);
    const timing = { duration: ((frames.length - 1) / FPS) * 1000 };
    const play = (el: HTMLElement, frame: (f: LensFrame) => Keyframe) => {
      el.getAnimations().forEach((a) => a.cancel());
      return el.animate(frames.map(frame), timing);
    };
    const clear = (f: LensFrame) => Math.min(1, Math.max(0, f.lift * 1.8));

    const animation = play(lens.current!, (f) => {
      const { sx, sy } = lensShape(f);
      return { transform: `translateX(${f.x}px) scale(${sx}, ${sy})` };
    });
    play(glass.current!, (f) => ({ opacity: clear(f) }));
    play(flat.current!, (f) => ({ opacity: 1 - clear(f) }));
    // Undoes the lens's own movement and stretch, then zooms around its centre
    play(copy.current!, (f) => {
      const { sx, sy } = lensShape(f);
      const zoom = 1 + ZOOM * Math.max(0, f.lift);
      const ax = zoom / sx;
      const ay = zoom / sy;
      const middle = width / 2;
      return {
        transform: `translate(${middle - (f.x + middle) * ax}px, ${(height / 2) * (1 - ay)}px) scale(${ax}, ${ay})`,
      };
    });
    running.current = { animation, frames };
  }, [index]);

  return (
    <div
      ref={lens}
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-y-0 left-0 transition-opacity duration-200",
        index < 0 && "opacity-0",
      )}
      style={{ width: `${100 / count}%`, transform: `translateX(${place * 100}%)` }}
    >
      <div ref={flat} className="absolute inset-0 rounded-full bg-ink/14" />
      <div ref={glass} className="lens rim absolute inset-0 overflow-hidden rounded-full opacity-0">
        <div ref={copy} className="absolute inset-y-0 left-0 flex origin-top-left" style={{ width: `${count * 100}%` }}>
          {children}
        </div>
      </div>
    </div>
  );
}
