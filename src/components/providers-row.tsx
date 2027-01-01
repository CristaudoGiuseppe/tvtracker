"use client";

// What closes a title's page: the plot, the genres and where to watch it.
// Each piece renders nothing when TMDB has no data for it.
import { useEffect, useRef, useState } from "react";
import type { ProviderEntry, ProvidersJson } from "@/lib/tmdb";
import { cn } from "./ui";

const TMDB_LOGO = "https://image.tmdb.org/t/p/w92";

export function Overview({ text, facts }: { text: string | null; facts: string[] }) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [clamped, setClamped] = useState(false);

  // Only offer "Leggi tutto" when four lines are not enough at this width
  useEffect(() => {
    const p = ref.current;
    if (!p || open) return;
    const observer = new ResizeObserver(() => setClamped(p.scrollHeight > p.clientHeight + 1));
    observer.observe(p);
    return () => observer.disconnect();
  }, [open]);

  if (!text && facts.length === 0) return null;
  return (
    <section aria-label="Trama" className="max-w-prose">
      {text && (
        <p ref={ref} className={cn("text-muted", !open && "line-clamp-4")}>
          {text}
        </p>
      )}
      {clamped && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className="min-h-11 rounded-sm font-bold underline underline-offset-4"
        >
          {open ? "Mostra meno" : "Leggi tutto"}
        </button>
      )}
      {facts.length > 0 && (
        <p className={cn("text-sm text-muted", text && !clamped && "mt-2")}>{facts.join(", ")}</p>
      )}
    </section>
  );
}

function parse(json: string | null): ProvidersJson | null {
  if (!json) return null;
  try {
    return JSON.parse(json) as ProvidersJson;
  } catch {
    return null;
  }
}

function Logos({ providers }: { providers: ProviderEntry[] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-3">
      {providers.map((p) => (
        <li key={p.id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={`${TMDB_LOGO}${p.logoPath}`}
            alt={p.name}
            title={p.name}
            loading="lazy"
            decoding="async"
            className="size-12 rounded-md bg-raised object-cover"
          />
        </li>
      ))}
    </ul>
  );
}

export function ProvidersRow({ title, json }: { title: string; json: string | null }) {
  const providers = parse(json);
  const flatrate = providers?.flatrate ?? [];
  // Rent and buy mostly overlap: one list, each provider once
  const paid = [...(providers?.rent ?? []), ...(providers?.buy ?? [])].filter(
    (p, i, all) => all.findIndex((q) => q.id === p.id) === i,
  );
  if (flatrate.length + paid.length === 0) return null;

  return (
    <section>
      <h2 className="text-lg font-bold">{title}</h2>
      {flatrate.length > 0 && (
        <>
          <p className="mt-2 text-sm text-muted">In abbonamento</p>
          <Logos providers={flatrate} />
        </>
      )}
      {paid.length > 0 && (
        <details className="mt-2">
          <summary className="flex min-h-11 w-fit items-center rounded-sm font-bold underline underline-offset-4 [&::-webkit-details-marker]:hidden">
            Noleggio e acquisto
          </summary>
          <Logos providers={paid} />
        </details>
      )}
      <p className="mt-4 text-sm text-muted">Dati di disponibilità forniti da JustWatch.</p>
    </section>
  );
}
