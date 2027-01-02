"use client";

// The reward for catching up with a show. celebrate() picks the numbers; the
// flight is all CSS (see .confetti in globals.css). It fans out from the bottom
// centre, behind the floating menu. People who asked for less motion only get the toast.
import { useEffect, useState, type CSSProperties } from "react";
import { cn } from "./ui";

const EVENT = "visto-celebrate";
const PIECES = 150;
/** Longest wait plus longest flight. */
const LASTS = 4400;

const COLORS = ["bg-ink", "bg-ink", "bg-accent", "bg-accent", "bg-danger", "bg-muted"];
const SHAPES = ["h-4 w-2.5 rounded-[1.5px]", "h-4 w-2.5 rounded-[1.5px]", "h-5 w-1.5 rounded-[1px]", "size-2.5 rounded-full"];

type Piece = { className: string; style: CSSProperties };

const between = (min: number, max: number) => min + Math.random() * (max - min);

function piece(_: unknown, i: number): Piece {
  const { innerWidth, innerHeight } = window;
  // A triangle standing on its tip at the bottom centre. The square root fills
  // its area evenly; the sides stop just past the edges of the screen.
  const rise = innerHeight * (0.22 + 0.78 * Math.sqrt(Math.random()));
  const reach = Math.min(innerWidth * 0.54, rise * 1.3);
  return {
    className: cn(COLORS[i % COLORS.length], SHAPES[Math.floor(Math.random() * SHAPES.length)]),
    style: {
      "--drift": `${between(-reach, reach)}px`,
      "--rise": `${-rise}px`,
      "--sway": `${between(-36, 36)}px`,
      "--time": `${between(2.8, 4)}s`,
      "--wait": `${between(0, 0.4)}s`,
      "--spin": `${between(0.7, 1.7)}s`,
      "--tilt": `${between(0, 360)}deg`,
      "--axis": `${between(0.3, 1)}, ${between(-1, 1)}, ${between(-0.4, 0.4)}`,
    } as CSSProperties,
  };
}

export function celebrate() {
  window.dispatchEvent(new Event(EVENT));
}

export function Confetti() {
  const [burst, setBurst] = useState<{ id: number; pieces: Piece[] } | null>(null);

  useEffect(() => {
    const onCelebrate = () => setBurst({ id: Date.now(), pieces: Array.from({ length: PIECES }, piece) });
    window.addEventListener(EVENT, onCelebrate);
    return () => window.removeEventListener(EVENT, onCelebrate);
  }, []);

  useEffect(() => {
    if (!burst) return;
    const timer = window.setTimeout(() => setBurst(null), LASTS);
    return () => window.clearTimeout(timer);
  }, [burst]);

  if (!burst) return null;
  return (
    <div
      key={burst.id}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-30 overflow-hidden motion-reduce:hidden"
    >
      {burst.pieces.map((p, i) => (
        <span key={i} className="confetti" style={p.style}>
          <span>
            <span className={p.className} />
          </span>
        </span>
      ))}
    </div>
  );
}
