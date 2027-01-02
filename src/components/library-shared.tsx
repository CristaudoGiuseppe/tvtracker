"use client";

// What the Serie and Film libraries have in common.
import { useEffect, useRef, useState } from "react";
import { TabLens, tabFill } from "./tab-lens";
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

const CHIP = "flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4";

/** One choice at a time, each with its count. Moves like the menu; scrolls sideways when it does not fit. */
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
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const chip = strip.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!chip) return;
    const middle = chip.getBoundingClientRect().left + chip.offsetWidth / 2 - strip.current!.getBoundingClientRect().left;
    strip.current!.scrollBy({ left: middle - strip.current!.clientWidth / 2 });
  }, [value]);

  return (
    // Padded above and below, or the strip would clip the lens when it swells
    <div ref={strip} className={cn("-my-2 overflow-x-auto scroll-smooth py-3 [scrollbar-width:none]", className)}>
      <div className="w-fit rounded-full bg-surface p-1">
        <div className="relative">
          <div ref={row} role="group" aria-label={label} className="flex">
            {items.map((i) => (
              <button
                key={i.key}
                type="button"
                aria-pressed={i.key === value}
                onClick={() => onSelect(i.key)}
                className={cn(
                  CHIP,
                  "focus-visible:-outline-offset-2",
                  tabFill(i.key === value),
                  i.key !== value && "text-muted hover:text-ink",
                )}
              >
                {i.label}
                <span className="text-muted">{i.count}</span>
              </button>
            ))}
          </div>
          <TabLens row={row} index={items.findIndex((i) => i.key === value)}>
            {items.map((i) => (
              <span key={i.key} className={CHIP}>
                {i.label}
                <span className="text-muted">{i.count}</span>
              </span>
            ))}
          </TabLens>
        </div>
      </div>
    </div>
  );
}
