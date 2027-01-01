"use client";

// Shared by the show and movie pages: the back link, the optimistic save, the
// fact cells under the main button, and the 1 to 10 rating.
import { startTransition, useOptimistic, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { send } from "@/lib/client";
import { ChevronDownIcon, ChevronRightIcon } from "./icons";
import { Sheet } from "./sheet";
import { toast } from "./toast";
import { Button, OVER_ART, cn } from "./ui";

export function BackLink({ href, label, scroll }: { href: string; label: string; scroll?: boolean }) {
  return (
    <Link
      href={href}
      scroll={scroll}
      aria-label={label}
      title={label}
      className={cn("absolute left-4 top-4 grid size-11 place-items-center rounded-full lg:left-8 lg:top-6", OVER_ART)}
    >
      <ChevronRightIcon className="size-6 rotate-180" />
    </Link>
  );
}

/**
 * Shows `next` at once and keeps it until the refreshed server data arrives.
 * A failed request falls back to the server value by itself.
 */
export function useOptimisticSave<T>(value: T) {
  const router = useRouter();
  const [view, setView] = useOptimistic(value);

  function save(next: (current: T) => T, request: () => Promise<unknown>, failure: string): Promise<boolean> {
    return new Promise((resolve) =>
      startTransition(async () => {
        setView(next);
        try {
          await request();
          resolve(true);
          // After an await React needs a new transition to keep the two in step
          startTransition(() => router.refresh());
        } catch {
          toast(failure, { variant: "error" });
          resolve(false);
        }
      }),
    );
  }
  return [view, save] as const;
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-h-11">
      <span className="block text-sm text-muted">{label}</span>
      <span className="block font-bold">{children}</span>
    </div>
  );
}

/** A fact you can change: opens a sheet. */
export function FactButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-haspopup="dialog" onClick={onClick} className="min-h-11 min-w-11 rounded-sm text-left">
      <span className="block text-sm text-muted">{label}</span>
      <span className="flex items-center gap-1.5 font-bold">
        {children}
        <ChevronDownIcon className="size-4 shrink-0 text-muted" />
      </span>
    </button>
  );
}

export function RatingFact({
  kind,
  targetId,
  rating,
}: {
  kind: "show" | "movie";
  targetId: number;
  rating: number | null;
}) {
  const [open, setOpen] = useState(false);
  const [current, save] = useOptimisticSave(rating);

  function choose(value: number | null) {
    setOpen(false);
    if (value === current) return;
    save(
      () => value,
      () =>
        value === null
          ? send("/api/rate", "DELETE", { kind, targetId })
          : send("/api/rate", "POST", { kind, targetId, rating: value }),
      "Non sono riuscito a salvare il voto. Riprova.",
    );
  }

  return (
    <>
      <FactButton label="Voto" onClick={() => setOpen(true)}>
        {current === null ? "Vota" : `${current} su 10`}
      </FactButton>
      <Sheet open={open} onClose={() => setOpen(false)} title="Il tuo voto">
        <div className="grid grid-cols-5 gap-2 pt-2">
          {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
            <button
              key={n}
              type="button"
              aria-pressed={n === current}
              aria-label={`${n} su 10`}
              onClick={() => choose(n)}
              className={cn(
                "min-h-12 rounded-lg border font-bold",
                n === current ? "border-ink bg-ink text-canvas" : "border-edge hover:bg-ink/10",
              )}
            >
              {n}
            </button>
          ))}
        </div>
        {current !== null && (
          <Button variant="ghost" className="mt-4 w-full" onClick={() => choose(null)}>
            Togli il voto
          </Button>
        )}
      </Sheet>
    </>
  );
}
