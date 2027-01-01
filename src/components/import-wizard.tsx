"use client";

// TV Time import wizard. Five phases:
//   idle → uploading → preview → importing → report
// The picked File object is kept in state across every failure and re-analysis
// so the user never has to re-pick it. "Ri-analizza" re-POSTs the same File so
// manual match overrides (saved via /api/import/match) are honored.
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, cn } from "./ui";
import { CheckIcon, SearchIcon } from "./icons";
import { toast } from "./toast";

/* --------------------------------- types --------------------------------- */

type UnmatchedShow = { tvdbSeriesId: number; seriesName: string };
type UnmatchedMovie = { movieName: string; releaseYear: number | null };

type Preview = {
  shows: number;
  episodesOfMatchedShows: number;
  movies: number;
  watchlist: number;
  follows: number;
  unmatchedShows: string[];
  unmatchedMovies: string[];
  unmatchedShowItems?: UnmatchedShow[];
  unmatchedMovieItems?: UnmatchedMovie[];
};

type Report = {
  imported: { shows: number; episodes: number; movies: number; watchlist: number; follows: number };
  skippedDuplicates: number;
  errors: string[];
  episodeMismatches: { show: string; season: number; episode: number; count: number }[];
};

type SearchResult = {
  id: number;
  kind: "tv" | "movie";
  name: string;
  first_air_date?: string;
  release_date?: string;
};

type Phase =
  | { name: "idle" }
  | { name: "uploading" }
  | { name: "preview"; preview: Preview; warnings: string[] }
  | { name: "importing" }
  | { name: "report"; report: Report };

/* -------------------------------- helpers -------------------------------- */

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function yearOf(r: SearchResult): string | null {
  const d = r.kind === "tv" ? r.first_air_date : r.release_date;
  return d ? d.slice(0, 4) : null;
}

function formatCount(n: number): string {
  return n.toLocaleString("it-IT", { useGrouping: true });
}

async function errorOf(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (typeof body?.error === "string") return body.error;
  } catch {
    /* non-JSON body */
  }
  return `Errore ${res.status}`;
}

/* --------------------------- IndeterminateBar ----------------------------- */

function IndeterminateBar() {
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full bg-raised">
      <div className="h-full w-1/3 animate-indeterminate rounded-full bg-ink" />
    </div>
  );
}

/* --------------------------------- Counts --------------------------------- */

function Counts({ rows }: { rows: { label: string; value: number }[] }) {
  return (
    <dl className="max-w-md space-y-3">
      {rows.map(({ label, value }) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted">{label}</dt>
          <dd className="font-bold">{formatCount(value)}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ------------------------------ MatchSearch ------------------------------ */
// Inline search-and-match for one unmatched title. Debounced /api/search
// filtered by kind; picking a result persists the override via
// /api/import/match and flips the row to "Abbinato".

const DEBOUNCE_MS = 300;

function MatchSearch({
  kind,
  initialQuery,
  onPick,
}: {
  kind: "tv" | "movie";
  initialQuery: string;
  onPick: (tmdbId: number) => Promise<void>;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState<number | null>(null);
  const reqId = useRef(0);

  const trimmed = query.trim();

  useEffect(() => {
    if (trimmed === "") {
      setResults(null);
      setLoading(false);
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { results: SearchResult[] };
        if (id === reqId.current) setResults(data.results.filter((r) => r.kind === kind));
      } catch {
        if (id === reqId.current) {
          setResults([]);
          toast("Ricerca non riuscita. Riprova.", { variant: "error" });
        }
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [trimmed, kind]);

  async function pick(tmdbId: number) {
    if (saving !== null) return;
    setSaving(tmdbId);
    try {
      await onPick(tmdbId);
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="pb-4 pt-2">
      <label className="relative block">
        <span className="sr-only">
          {kind === "tv" ? "Cerca la serie su TMDB" : "Cerca il film su TMDB"}
        </span>
        <SearchIcon className="pointer-events-none absolute left-3 top-3 size-6 text-muted" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={kind === "tv" ? "Cerca la serie su TMDB" : "Cerca il film su TMDB"}
          className="h-12 w-full rounded-lg border border-edge bg-transparent pl-12 pr-4 text-base placeholder:text-muted"
        />
      </label>
      {trimmed !== "" && (
        <ul className="mt-2" aria-busy={loading}>
          {loading && results === null ? (
            <li className="py-2 text-muted">Cerco…</li>
          ) : results && results.length > 0 ? (
            results.slice(0, 6).map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => pick(r.id)}
                  disabled={saving !== null}
                  className="flex min-h-11 w-full items-center justify-between gap-3 rounded-md px-3 text-left hover:bg-raised disabled:pointer-events-none disabled:opacity-50"
                >
                  <span className="min-w-0 py-2 leading-5">
                    {saving === r.id ? "Abbino…" : r.name}
                  </span>
                  {yearOf(r) && <span className="shrink-0 text-sm text-muted">{yearOf(r)}</span>}
                </button>
              </li>
            ))
          ) : (
            <li className="py-2 text-muted">Nessun risultato.</li>
          )}
        </ul>
      )}
    </div>
  );
}

/* ----------------------------- UnmatchedList ----------------------------- */

function UnmatchedList({
  title,
  kind,
  items,
  matchedKeys,
}: {
  title: string;
  kind: "tv" | "movie";
  items: { key: string; label: string; query: string; save: (tmdbId: number) => Promise<void> }[];
  matchedKeys: Set<string>;
}) {
  const [open, setOpen] = useState<string | null>(null);

  if (items.length === 0) return null;

  return (
    <div>
      <h3 className="font-bold">
        {title}, {formatCount(items.length)}
      </h3>
      <ul className="mt-2">
        {items.map((item) => {
          const matched = matchedKeys.has(item.key);
          const isOpen = open === item.key && !matched;
          return (
            <li key={item.key}>
              <div className="flex min-h-14 items-center justify-between gap-3 py-1.5">
                <span className={cn("min-w-0 break-words", matched && "text-muted")}>{item.label}</span>
                {matched ? (
                  <span className="flex shrink-0 items-center gap-1.5 text-sm">
                    <CheckIcon className="size-5" strokeWidth={2} />
                    Abbinato
                  </span>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() => setOpen(isOpen ? null : item.key)}
                    className="shrink-0"
                    aria-expanded={isOpen}
                  >
                    {isOpen ? "Chiudi" : "Abbina"}
                  </Button>
                )}
              </div>
              {isOpen && (
                <MatchSearch kind={kind} initialQuery={item.query} onPick={item.save} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ------------------------------ ImportWizard ------------------------------ */

const COUNT_LABELS: { key: keyof Pick<Preview, "shows" | "episodesOfMatchedShows" | "movies" | "watchlist" | "follows">; label: string }[] = [
  { key: "shows", label: "Serie" },
  { key: "episodesOfMatchedShows", label: "Episodi di serie riconosciute" },
  { key: "movies", label: "Film" },
  { key: "watchlist", label: "Film da vedere" },
  { key: "follows", label: "Serie seguite" },
];

export function ImportWizard() {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [matchedKeys, setMatchedKeys] = useState<Set<string>>(new Set());
  const [reanalyzing, setReanalyzing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  /* ------------------------------ actions ------------------------------- */

  async function upload(f: File, opts: { reanalyze?: boolean } = {}) {
    setError(null);
    if (opts.reanalyze) setReanalyzing(true);
    else setPhase({ name: "uploading" });
    try {
      const form = new FormData();
      form.append("file", f);
      const res = await fetch("/api/import", { method: "POST", body: form });
      if (!res.ok) throw new Error(await errorOf(res));
      const data = await res.json();
      setMatchedKeys(new Set());
      setPhase({ name: "preview", preview: data.preview as Preview, warnings: (data.warnings as string[]) ?? [] });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      if (!opts.reanalyze) setPhase({ name: "idle" });
    } finally {
      setReanalyzing(false);
    }
  }

  function selectFile(f: File | undefined | null) {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".zip")) {
      setError("Il file deve essere un archivio .zip (l'export GDPR di TV Time).");
      return;
    }
    setFile(f);
    void upload(f);
  }

  async function confirmImport() {
    // Only called from the preview panel, so the preview data is always
    // available here — captured before switching to "importing" so a failed
    // PUT can restore it without forcing a re-analysis of the whole export.
    if (phase.name !== "preview") return;
    const { preview, warnings } = phase;
    setError(null);
    setPhase({ name: "importing" });
    try {
      const res = await fetch("/api/import", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: "import-session", confirm: true }),
      });
      if (!res.ok) {
        const message = await errorOf(res);
        if (res.status === 400) {
          // The server only 400s here when the session is actually gone
          // (e.g. never uploaded, or already consumed) — a re-upload is the
          // only way forward.
          setError(message);
          setPhase({ name: "idle" });
          return;
        }
        // Transient failure (network blip, 5xx): the server only deletes the
        // session on a *successful* import, so it's still there. Go back to
        // the preview with the data we already have and let the user retry
        // "Importa" directly instead of re-running the multi-minute analysis.
        setError(`${message} La sessione è ancora valida: puoi riprovare a importare senza rianalizzare il file.`);
        setPhase({ name: "preview", preview, warnings });
        return;
      }
      const report = (await res.json()) as Report;
      setPhase({ name: "report", report });
      router.refresh();
    } catch (err) {
      // fetch itself rejected (e.g. offline) — same reasoning: the server
      // session is untouched, so keep the preview for a direct retry.
      const message = err instanceof Error ? err.message : String(err);
      setError(`${message} La sessione è ancora valida: puoi riprovare a importare senza rianalizzare il file.`);
      setPhase({ name: "preview", preview, warnings });
    }
  }

  function reset() {
    setPhase({ name: "idle" });
    setFile(null);
    setError(null);
    setMatchedKeys(new Set());
  }

  async function saveMatch(key: string, body: Record<string, unknown>) {
    try {
      const res = await fetch("/api/import/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(await errorOf(res));
      setMatchedKeys((prev) => new Set(prev).add(key));
    } catch {
      toast("Impossibile salvare l'abbinamento. Riprova.", { variant: "error" });
    }
  }

  /* ------------------------------- render ------------------------------- */

  return (
    <div>
      {error && (
        <div role="alert" className="mb-6 space-y-3 rounded-lg bg-surface p-4">
          <p className="break-words">
            <strong className="text-danger">Errore.</strong> {error}
          </p>
          {file && phase.name === "idle" && (
            <Button variant="secondary" onClick={() => void upload(file)} className="max-w-full">
              <span className="min-w-0 break-words py-2">Riprova con {file.name}</span>
            </Button>
          )}
          {phase.name === "preview" && (
            <Button variant="secondary" onClick={() => void confirmImport()}>
              Riprova a importare
            </Button>
          )}
        </div>
      )}

      {phase.name === "idle" && (
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            selectFile(e.dataTransfer.files?.[0]);
          }}
          className={cn(
            // The focused element is the hidden input, so the label draws its focus ring
            "relative flex cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed px-6 py-10 text-center",
            "outline-2 outline-offset-2 outline-transparent has-[:focus-visible]:outline-ink",
            dragging ? "border-ink bg-raised" : "border-edge hover:border-ink",
          )}
        >
          <input
            ref={inputRef}
            type="file"
            accept=".zip,application/zip"
            className="sr-only"
            onChange={(e) => {
              selectFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <span className="font-bold">Trascina qui lo ZIP di TV Time</span>
          <span className="text-muted">
            oppure <span className="text-ink underline underline-offset-4">scegli un file</span>, solo .zip
          </span>
          {file && <FileName file={file} />}
        </label>
      )}

      {phase.name === "uploading" && (
        <div className="space-y-3">
          {file && <FileName file={file} />}
          <IndeterminateBar />
          <p role="status" className="text-muted">
            Analizzo l&apos;archivio e cerco le corrispondenze su TMDB… Con molte serie può
            volerci qualche minuto.
          </p>
        </div>
      )}

      {phase.name === "preview" && (
        <PreviewPanel
          preview={phase.preview}
          warnings={phase.warnings}
          file={file}
          matchedKeys={matchedKeys}
          reanalyzing={reanalyzing}
          onReanalyze={() => file && void upload(file, { reanalyze: true })}
          onConfirm={() => void confirmImport()}
          onSaveMatch={saveMatch}
        />
      )}

      {phase.name === "importing" && (
        <div className="space-y-3">
          <IndeterminateBar />
          <p role="status" className="text-muted">
            Importo la tua cronologia: serie, episodi, film e film da vedere. Con migliaia di
            episodi possono servire diversi minuti: non chiudere questa pagina.
          </p>
        </div>
      )}

      {phase.name === "report" && <ReportPanel report={phase.report} onDone={reset} />}
    </div>
  );
}

function FileName({ file }: { file: File }) {
  return (
    <p className="max-w-full break-words text-sm text-muted">
      {file.name}, {formatBytes(file.size)}
    </p>
  );
}

/* ------------------------------ PreviewPanel ------------------------------ */

function PreviewPanel({
  preview,
  warnings,
  file,
  matchedKeys,
  reanalyzing,
  onReanalyze,
  onConfirm,
  onSaveMatch,
}: {
  preview: Preview;
  warnings: string[];
  file: File | null;
  matchedKeys: Set<string>;
  reanalyzing: boolean;
  onReanalyze: () => void;
  onConfirm: () => void;
  onSaveMatch: (key: string, body: Record<string, unknown>) => Promise<void>;
}) {
  // The server always sends unmatchedShowItems; render nothing extra if it's
  // ever absent rather than synthesizing a fake tvdbSeriesId (NaN) that would
  // be unusable for saving an override.
  const showItems = (preview.unmatchedShowItems ?? []).map((s) => ({
    key: `show-${s.tvdbSeriesId}-${s.seriesName}`,
    label: s.seriesName,
    query: s.seriesName,
    save: (tmdbId: number) =>
      onSaveMatch(`show-${s.tvdbSeriesId}-${s.seriesName}`, {
        kind: "show",
        tvdbSeriesId: s.tvdbSeriesId,
        tmdbId,
      }),
  }));

  const movieItems = (
    preview.unmatchedMovieItems ??
    preview.unmatchedMovies.map((name) => ({ movieName: name, releaseYear: null }))
  ).map((m) => ({
    key: `movie-${m.movieName}-${m.releaseYear ?? ""}`,
    label: m.releaseYear ? `${m.movieName} (${m.releaseYear})` : m.movieName,
    query: m.movieName,
    save: (tmdbId: number) =>
      onSaveMatch(`movie-${m.movieName}-${m.releaseYear ?? ""}`, {
        kind: "movie",
        movieName: m.movieName,
        releaseYear: m.releaseYear,
        tmdbId,
      }),
  }));

  const unmatchedCount = showItems.length + movieItems.length;
  const matchedCount = [...showItems, ...movieItems].filter((i) => matchedKeys.has(i.key)).length;

  return (
    <div className="space-y-6" aria-busy={reanalyzing}>
      {file && <FileName file={file} />}

      <Counts rows={COUNT_LABELS.map(({ key, label }) => ({ label, value: preview[key] }))} />

      {warnings.length > 0 && (
        <details>
          <summary className="min-h-11 py-2.5 font-bold">
            {warnings.length === 1 ? "1 avviso" : `${formatCount(warnings.length)} avvisi`} durante l&apos;analisi
          </summary>
          <ul className="list-outside list-disc space-y-1 break-words pl-5 text-sm text-muted">
            {warnings.slice(0, 20).map((w, i) => (
              <li key={i}>{w}</li>
            ))}
            {warnings.length > 20 && <li>… e altri {formatCount(warnings.length - 20)}</li>}
          </ul>
        </details>
      )}

      {unmatchedCount > 0 && (
        <div className="space-y-6">
          <p className="text-muted">
            <strong className="text-ink">
              {unmatchedCount === 1
                ? "1 titolo non riconosciuto"
                : `${formatCount(unmatchedCount)} titoli non riconosciuti`}
            </strong>{" "}
            su TMDB. Puoi abbinarli a mano, poi premere{" "}
            <span className="text-ink">Ri-analizza</span>; oppure importare subito e sistemarli in
            seguito ripetendo l&apos;import.
          </p>
          <UnmatchedList title="Serie non riconosciute" kind="tv" items={showItems} matchedKeys={matchedKeys} />
          <UnmatchedList title="Film non riconosciuti" kind="movie" items={movieItems} matchedKeys={matchedKeys} />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={onConfirm} disabled={reanalyzing} className="disabled:opacity-50">
          Importa
        </Button>
        {unmatchedCount > 0 && file && (
          <Button
            variant="secondary"
            onClick={onReanalyze}
            disabled={reanalyzing || matchedCount === 0}
            className="disabled:opacity-50"
          >
            {reanalyzing ? "Ri-analizzo…" : "Ri-analizza"}
          </Button>
        )}
        {reanalyzing && (
          <span role="status" className="text-sm text-muted">
            Riapplico gli abbinamenti manuali…
          </span>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ ReportPanel ------------------------------- */

const REPORT_LABELS: { key: keyof Report["imported"]; label: string }[] = [
  { key: "shows", label: "Serie" },
  { key: "episodes", label: "Episodi" },
  { key: "movies", label: "Film" },
  { key: "watchlist", label: "Film da vedere" },
  { key: "follows", label: "Serie seguite" },
];

function ReportPanel({ report, onDone }: { report: Report; onDone: () => void }) {
  return (
    <div className="space-y-6">
      <h3 className="flex items-center gap-2 font-bold">
        <CheckIcon className="size-6" strokeWidth={2} />
        Importazione completata
      </h3>

      <Counts rows={REPORT_LABELS.map(({ key, label }) => ({ label, value: report.imported[key] }))} />

      <p className="text-muted">
        <span className="font-bold text-ink">{formatCount(report.skippedDuplicates)}</span> visioni
        saltate perché già presenti.
      </p>

      {report.episodeMismatches.length > 0 && (
        <div>
          <h3 className="font-bold">
            Episodi non trovati su TMDB, {formatCount(report.episodeMismatches.length)}
          </h3>
          <p className="mt-1 text-sm text-muted">
            La numerazione di TV Time non corrisponde a quella di TMDB per questi episodi.
          </p>
          <table className="mt-3 w-full max-w-xl text-left">
            <thead className="text-sm text-muted">
              <tr>
                <th className="py-2 pr-3 font-medium">Serie</th>
                <th className="py-2 pr-3 font-medium">Episodio</th>
                <th className="py-2 text-right font-medium">Visioni</th>
              </tr>
            </thead>
            <tbody>
              {report.episodeMismatches.map((m, i) => (
                <tr key={i} className="align-top">
                  <td className="py-2 pr-3 [overflow-wrap:anywhere]">{m.show}</td>
                  <td className="whitespace-nowrap py-2 pr-3 text-muted">
                    S{m.season} E{m.episode}
                  </td>
                  <td className="py-2 text-right text-muted">{formatCount(m.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {report.errors.length > 0 && (
        <div>
          <h3 className="font-bold text-danger">Errori, {formatCount(report.errors.length)}</h3>
          <ul className="mt-2 list-outside list-disc space-y-1 pl-5 text-sm [overflow-wrap:anywhere]">
            {report.errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <Button onClick={onDone}>Fatto</Button>
    </div>
  );
}

/* ---------------------------- LanguageControl ---------------------------- */
// Segmented it-IT / en-US control for the TMDB metadata language.

const LANGUAGES = [
  { value: "it-IT", label: "Italiano" },
  { value: "en-US", label: "English" },
] as const;

type Language = (typeof LANGUAGES)[number]["value"];

export function LanguageControl({ initial }: { initial: Language }) {
  const [value, setValue] = useState<Language>(initial);
  const [pending, setPending] = useState(false);

  async function select(next: Language) {
    if (next === value || pending) return;
    const prev = value;
    setValue(next); // optimistic
    setPending(true);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: next }),
      });
      if (!res.ok) throw new Error(String(res.status));
      toast("Lingua dei metadati aggiornata.");
    } catch {
      setValue(prev);
      toast("Impossibile salvare la lingua. Riprova.", { variant: "error" });
    } finally {
      setPending(false);
    }
  }

  return (
    <div role="group" aria-label="Lingua dei metadati" className="inline-flex rounded-lg border border-edge">
      {LANGUAGES.map((l) => (
        <button
          key={l.value}
          type="button"
          aria-pressed={value === l.value}
          onClick={() => void select(l.value)}
          className={cn(
            "min-h-11 rounded-[11px] px-5",
            value === l.value ? "bg-ink font-bold text-canvas" : "text-muted hover:text-ink",
          )}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
