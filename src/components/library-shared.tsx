"use client";

// What the Serie and Film libraries have in common.
import { useEffect, useRef, useState } from "react";
import { cn } from "./ui";

/**
 * Server rows plus local edits. A server row replaces the local one only when it
 * changed, so the answer to an older refresh never undoes a newer check-in.
 */
export function useLiveRows<T extends { id: number }>(server: T[]) {
  const [state, setState] = useState({ server, rows: server });
  if (state.server !== server) {
    const before = new Map(state.server.map((r) => [r.id, JSON.stringify(r)]));
    const local = new Map(state.rows.map((r) => [r.id, r]));
    setState({ server, rows: server.map((r) => (before.get(r.id) === JSON.stringify(r) ? local.get(r.id)! : r)) });
  }
  const put = (row: T) => setState((cur) => ({ ...cur, rows: cur.rows.map((r) => (r.id === row.id ? row : r)) }));
  return [state.rows, put] as const;
}

export const chipClass = (on: boolean) =>
  cn(
    "inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5",
    on ? "border-ink bg-ink font-bold text-canvas" : "border-edge hover:bg-ink/10",
  );

/** One choice at a time, each with its count; scrolls sideways inside its own strip. */
export function Chips<K extends string>({
  label,
  items,
  value,
  onSelect,
  className,
}: {
  label: string;
  items: { key: K; label: string; count: number }[];
  value: K;
  onSelect: (key: K) => void;
  className?: string;
}) {
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chip = strip.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (chip) strip.current!.scrollTo({ left: chip.offsetLeft - (strip.current!.clientWidth - chip.offsetWidth) / 2 });
  }, [value]);

  return (
    <div
      ref={strip}
      role="group"
      aria-label={label}
      className={cn("relative flex gap-2 overflow-x-auto scroll-smooth py-1 [scrollbar-width:none]", className)}
    >
      {items.map((i) => (
        <button
          key={i.key}
          type="button"
          aria-pressed={i.key === value}
          onClick={() => onSelect(i.key)}
          className={chipClass(i.key === value)}
        >
          {i.label}
          <span className={i.key === value ? "text-canvas/75" : "text-muted"}>{i.count}</span>
        </button>
      ))}
    </div>
  );
}
