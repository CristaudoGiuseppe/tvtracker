import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { watches } from "@/db/schema";
import { getStats, type Stats } from "@/lib/stats";
import { BigFact, EmptyState, Page, PageTitle, Thumb, buttonClass, cn } from "@/components/ui";
import { ArrowLeftIcon } from "@/components/icons";
import { ActivityChart, formatCount, GenreBars } from "@/components/stats-charts";

export const metadata: Metadata = { title: "Statistiche" };
export const dynamic = "force-dynamic";

const LIST_SIZE = 10;

const UNITS = [
  { minutes: 525_600, one: "anno", many: "anni" },
  { minutes: 43_200, one: "mese", many: "mesi" },
  { minutes: 1_440, one: "giorno", many: "gg" },
  { minutes: 60, one: "h", many: "h" },
  { minutes: 1, one: "min", many: "min" },
];

/** The two largest units of a minute total: 10 mesi 24 gg. */
function watchTimeParts(totalMinutes: number): { value: number; unit: string }[] {
  let rest = totalMinutes;
  const parts: { value: number; unit: string }[] = [];
  for (const u of UNITS) {
    const value = Math.floor(rest / u.minutes);
    if (value === 0) continue;
    parts.push({ value, unit: value === 1 ? u.one : u.many });
    rest -= value * u.minutes;
  }
  return parts.length ? parts.slice(0, 2) : [{ value: 0, unit: "min" }];
}

const LONG_DATE = new Intl.DateTimeFormat("it-IT", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Poster spines as wide as the time spent. They are narrower than a fingertip,
 * so the list right below holds the same links; assistive tech only gets those.
 */
function Shelf({ shows }: { shows: Stats["topShows"] }) {
  return (
    <div
      aria-hidden="true"
      className="flex flex-wrap gap-[3px] [--per-minute:0.0022px] lg:[--per-minute:0.0043px]"
    >
      {shows.map(({ show, minutes }) => (
        <Link
          key={show.tmdbId}
          href={`/show/${show.tmdbId}`}
          tabIndex={-1}
          title={show.name}
          className="h-[100px] overflow-hidden rounded-sm bg-raised"
          style={
            {
              flexGrow: minutes,
              flexBasis: `max(12px, calc(${minutes} * var(--per-minute)))`,
            } as CSSProperties
          }
        >
          {show.posterPath && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`https://image.tmdb.org/t/p/w185${show.posterPath}`}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-[50%_30%]"
            />
          )}
        </Link>
      ))}
      {/* Takes the free space of the last row, so its spines keep their width */}
      <span className="h-0 basis-0" style={{ flexGrow: 1e9 }} />
    </div>
  );
}

function ShowList({ shows, start }: { shows: Stats["topShows"]; start?: number }) {
  return (
    <ol start={start} className="lg:columns-2 lg:gap-x-12">
      {shows.map(({ show, minutes, episodes }) => (
        <li key={show.tmdbId} className="break-inside-avoid">
          <Link href={`/show/${show.tmdbId}`} className="flex min-h-16 items-center gap-3 rounded-md">
            <Thumb path={show.posterPath} />
            <span className="min-w-0 flex-1">
              <span className="snug block truncate font-bold">{show.name}</span>
              <span className="block text-sm text-muted">
                {minutes < 60 ? `${minutes} min` : `${formatCount(Math.round(minutes / 60))} h`},{" "}
                {formatCount(episodes)} {episodes === 1 ? "episodio" : "episodi"}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ol>
  );
}

export default function StatsPage() {
  const stats = getStats();
  const title = (
    <div className="flex items-center gap-2">
      <Link
        href="/"
        aria-label="Torna a Guarda"
        className="-ml-3 grid size-11 shrink-0 place-items-center rounded-full lg:hidden"
      >
        <ArrowLeftIcon className="size-6" />
      </Link>
      <PageTitle title="Statistiche" />
    </div>
  );

  if (!stats.firstWatchAt) {
    return (
      <Page>
        {title}
        <EmptyState
          title="Ancora nessuna statistica"
          description="Segna come visto un episodio o un film: qui trovi il tempo totale, le serie più viste e i generi preferiti."
          action={
            <Link href="/explore" className={buttonClass("primary")}>
              Cerca una serie o un film
            </Link>
          }
        />
      </Page>
    );
  }

  // getStats stops at the most watched shows; the shelf says how many are left out.
  const watchedShows = getDb()
    .selectDistinct({ id: watches.showId })
    .from(watches)
    .where(eq(watches.kind, "episode"))
    .all().length;
  const others = watchedShows - stats.topShows.length;

  const totals = [
    { label: "Episodi", value: stats.episodesWatched },
    { label: "Film", value: stats.moviesWatched },
    { label: "Giorni di fila, il tuo record", value: stats.streakDays },
  ];

  return (
    <Page>
      {title}

      <BigFact className="mt-6" parts={watchTimeParts(stats.totalMinutes)} />
      <p className="mt-2">
        davanti allo schermo, dal {LONG_DATE.format(new Date(stats.firstWatchAt.slice(0, 10)))}
      </p>

      {stats.topShows.length > 0 && (
        <>
          <Section title="Lo scaffale">
            <p className="-mt-3 mb-4 text-sm text-muted">Più largo il dorso, più ore.</p>
            <Shelf shows={stats.topShows} />
            {others > 0 && (
              <p className="mt-3 text-sm text-muted">
                {others === 1 ? "E un'altra serie" : `E altre ${formatCount(others)} serie`} con meno ore.
              </p>
            )}
          </Section>

          <Section title="Le più viste">
            <ShowList shows={stats.topShows.slice(0, LIST_SIZE)} />
            {stats.topShows.length > LIST_SIZE && (
              <details className="group">
                <summary className={cn(buttonClass("secondary"), "mt-4 group-open:hidden")}>
                  Mostra tutte e {stats.topShows.length}
                </summary>
                <ShowList shows={stats.topShows.slice(LIST_SIZE)} start={LIST_SIZE + 1} />
              </details>
            )}
          </Section>
        </>
      )}

      <Section title="Ultimi 24 mesi">
        <ActivityChart data={stats.byMonth} />
      </Section>

      <div className="lg:grid lg:grid-cols-2 lg:gap-x-12">
        {stats.topGenres.length > 0 && (
          <Section title="Generi preferiti">
            <GenreBars genres={stats.topGenres} />
          </Section>
        )}
        <Section title="In totale">
          <dl className="space-y-3">
            {totals.map(({ label, value }) => (
              <div key={label} className="flex justify-between gap-4">
                <dt className="text-muted">{label}</dt>
                <dd className="font-bold">{formatCount(value)}</dd>
              </div>
            ))}
          </dl>
        </Section>
      </div>
    </Page>
  );
}
