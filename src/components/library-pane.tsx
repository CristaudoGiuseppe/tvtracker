"use client";

// The library list. It is the whole page on /shows and a side column next to an
// open show from lg; it stays mounted between the two, so status, scroll and
// "Mostra altre" survive. The status lives in ?status=, sort and filters in settings.
import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { celebrate } from "./confetti";
import { CheckIcon, HeartIcon, SlidersIcon } from "./icons";
import { Chips, chipClass, useLiveRows } from "./library-shared";
import { ShowBar } from "./show-bar";
import { Sheet, SheetOption } from "./sheet";
import { dismissUndo, toast } from "./toast";
import { Button, CheckRing, EmptyState, OVER_ART, PageTitle, Poster, STATUS_LABELS, Thumb, buttonClass, cn } from "./ui";
import { hold, send } from "@/lib/client";
import { formatTimeLeft } from "@/lib/format";
import { countCells, type SeasonCells } from "@/lib/season-progress";
import type { LibraryGroup } from "@/lib/watch-next";

type NextEpisode = { tmdbId: number; seasonNumber: number; episodeNumber: number };

export type LibraryShow = {
  id: number;
  name: string;
  posterPath: string | null;
  group: LibraryGroup;
  favorite: boolean;
  seasons: SeasonCells[];
  minutesLeft: number;
  next: NextEpisode | null;
  genres: string[];
  providers: number[];
  lastWatchedAt: string | null;
};

export type Platform = { id: number; name: string; logoPath: string };

const PAGE_SIZE = 60;
/** Bottom padding of <Sheet>. */
const SHEET_PAD = "max(env(safe-area-inset-bottom, 0px), 1.5rem)";
const TMDB_LOGO = "https://image.tmdb.org/t/p/w92";
const STATUSES = Object.keys(STATUS_LABELS) as LibraryGroup[];
/** Fully seen shows: every bar would be full, so they are a poster wall. */
const WALL: LibraryGroup[] = ["up_to_date", "finished"];
/** The three faces of the stored status "watching": a check-in alone moves a show between them. */
const COMPUTED: LibraryGroup[] = ["watching", "to_start", "up_to_date"];

const count = (show: LibraryShow, cell: "s" | "m") => countCells(show.seasons, cell);

/* ------------------------------ Sort, filters ----------------------------- */

const SORT_LABELS = { activity: "Ultime viste", name: "Nome", progress: "Più avanti" };
type Sort = keyof typeof SORT_LABELS;
type View = { sort: Sort; platform: number | null; genre: string | null; favOnly: boolean };
const NO_FILTERS = { platform: null, genre: null, favOnly: false };

/** Accepts any stored shape. */
function restoreView(saved: string | null): View {
  let v: Partial<View> | null = null;
  try {
    v = JSON.parse(saved ?? "null");
  } catch {
    // unreadable setting: start from the defaults
  }
  return {
    sort: v?.sort && Object.hasOwn(SORT_LABELS, v.sort) ? v.sort : "activity",
    platform: v?.platform ?? null,
    genre: v?.genre ?? null,
    favOnly: v?.favOnly === true,
  };
}

/** What a show's position depends on. Frozen while the list is on screen, so a check-in never moves a row. */
type Place = Pick<LibraryShow, "group" | "lastWatchedAt"> & { progress: number };

function placeOf(show: LibraryShow): Place {
  const seen = count(show, "s");
  return { group: show.group, lastWatchedAt: show.lastWatchedAt, progress: seen / (seen + count(show, "m") || 1) };
}

type Placed = { show: LibraryShow; place: Place };

const byName = (a: Placed, b: Placed) => a.show.name.localeCompare(b.show.name, "it");
const COMPARE: Record<Sort, (a: Placed, b: Placed) => number> = {
  name: byName,
  activity: (a, b) => (b.place.lastWatchedAt ?? "").localeCompare(a.place.lastWatchedAt ?? "") || byName(a, b),
  progress: (a, b) => b.place.progress - a.place.progress || byName(a, b),
};

/* ----------------------------------- Pane ---------------------------------- */

export function LibraryPane({
  shows,
  platforms,
  savedView,
}: {
  shows: LibraryShow[];
  platforms: Platform[];
  savedView: string | null;
}) {
  const router = useRouter();
  const { id } = useParams<{ id?: string }>();
  const openId = id === undefined ? null : Number(id);
  const onList = openId === null;
  const param = useSearchParams().get("status");

  const [rows, put] = useLiveRows(shows);
  const genres = [...new Set(shows.flatMap((s) => s.genres))].sort((a, b) => a.localeCompare(b, "it"));
  const [chosen, setView] = useState(() => restoreView(savedView));
  // A platform or genre that has left the library no longer filters
  const platform = platforms.find((p) => p.id === chosen.platform) ?? null;
  const view: View = { ...chosen, platform: platform?.id ?? null, genre: genres.find((g) => g === chosen.genre) ?? null };
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [places, setPlaces] = useState(() => new Map(rows.map((r) => [r.id, placeOf(r)])));

  const placed = rows.map((show): Placed => {
    const now = placeOf(show);
    const frozen = places.get(show.id);
    const keep = frozen && COMPUTED.includes(frozen.group) && COMPUTED.includes(now.group);
    return { show, place: keep ? frozen : now };
  });
  const matching = placed.filter(
    ({ show }) =>
      (view.platform === null || show.providers.includes(view.platform)) &&
      (view.genre === null || show.genres.includes(view.genre)) &&
      (!view.favOnly || show.favorite),
  );

  // The URL decides on /shows; beside an open show the last status stays.
  const [shown, setShown] = useState<LibraryGroup>();
  const statuses = STATUSES.filter((s) => placed.some((p) => p.place.group === s));
  const status = statuses.find((s) => s === ((onList && param) || shown)) ?? statuses[0];
  if (status !== shown) {
    setShown(status);
    settle();
  }

  const list = matching.filter((p) => p.place.group === status).sort(COMPARE[view.sort]);
  const visible = list.slice(0, limit);
  const more = Math.min(PAGE_SIZE, list.length - visible.length);
  /** What the closed filter button says: the order, then every active filter. */
  const shownBy = [SORT_LABELS[view.sort], view.favOnly && "Preferite", platform?.name, view.genre].filter(Boolean).join(", ");

  /** A new list: rows take their up-to-date place and paging starts over. */
  function settle() {
    setPlaces(new Map(rows.map((r) => [r.id, placeOf(r)])));
    setLimit(PAGE_SIZE);
  }

  function select(next: LibraryGroup) {
    if (onList) {
      window.history.replaceState(null, "", `/shows?status=${next}`);
    } else {
      setShown(next);
      settle();
    }
  }

  function update(patch: Partial<View>) {
    const next = { ...view, ...patch };
    setView(next);
    settle();
    // keepalive: the choice is saved even when the next tap leaves the page.
    // The refresh drops cached pages, so Back does not bring old filters back.
    fetch("/api/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "view.myshows", value: JSON.stringify(next) }),
      keepalive: true,
    }).then(() => router.refresh(), () => {});
  }

  // On /shows the window scrolls, beside a show the column does.
  const pane = useRef<HTMLElement>(null);
  const listScroll = useRef(0);
  const cameFromShow = useRef(false);
  useLayoutEffect(() => {
    if (!onList) {
      cameFromShow.current = true;
      const row = pane.current?.querySelector("[aria-current]");
      if (row) pane.current!.scrollTop += row.getBoundingClientRect().top - pane.current!.clientHeight / 2;
      return;
    }
    if (cameFromShow.current) window.scrollTo(0, listScroll.current);
    const remember = () => {
      listScroll.current = window.scrollY;
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, [onList]);

  if (shows.length === 0) {
    if (!onList) return null;
    return (
      <div className="w-full shrink-0 px-6 pb-12 pt-8 lg:px-10 lg:pt-10">
        <PageTitle title="Serie" />
        <EmptyState
          title="La tua libreria è vuota"
          description="Cerca una serie da aggiungere, oppure importa la cronologia di TV Time."
          action={
            <div className="flex flex-wrap gap-3">
              <Link href="/explore" className={buttonClass("primary")}>
                Cerca una serie
              </Link>
              <Link href="/settings" scroll={false} aria-haspopup="dialog" className={buttonClass("secondary")}>
                Importa da TV Time
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <section
      ref={pane}
      aria-label="Le tue serie"
      className={cn(
        "shrink-0 bg-canvas px-6 pb-12",
        onList
          ? "w-full pt-8 lg:px-10 lg:pt-10"
          : "hidden lg:sticky lg:top-0 lg:block lg:h-svh lg:w-96 lg:overflow-y-auto lg:overscroll-contain lg:pt-5",
      )}
    >
      {onList && <PageTitle title="Serie" />}
      <Chips
        key={onList ? "page" : "column"} // a new width: bring the current chip into view again
        label="Stato"
        items={statuses.map((s) => ({
          key: s,
          label: STATUS_LABELS[s].many,
          count: matching.filter((p) => p.place.group === s).length,
        }))}
        value={status}
        onSelect={select}
        className={cn("-mx-6 px-6", onList && "mt-3 lg:-mx-10 lg:px-10")}
      />

      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Ordine e filtri: ${shownBy}`}
        onClick={() => setFiltersOpen(true)}
        className="my-1 flex min-h-11 max-w-full items-center gap-2 rounded-md text-sm text-muted hover:text-ink"
      >
        <SlidersIcon className="size-5 shrink-0" />
        <span className="truncate">{shownBy}</span>
      </button>

      {list.length === 0 ? (
        <EmptyState
          title="Nessuna serie con questi filtri"
          description={`In "${STATUS_LABELS[status].many}" non c'è niente che corrisponda.`}
          action={
            <Button variant="secondary" onClick={() => update(NO_FILTERS)}>
              Azzera i filtri
            </Button>
          }
        />
      ) : WALL.includes(status) ? (
        <ul
          key={status}
          className={cn(
            "grid animate-fade grid-cols-[repeat(auto-fill,minmax(76px,1fr))] gap-2",
            onList && "lg:grid-cols-[repeat(auto-fill,minmax(120px,1fr))] lg:gap-3",
          )}
        >
          {visible.map(({ show }) => (
            <li key={show.id}>
              <Link
                href={`/show/${show.id}`}
                aria-current={show.id === openId ? "page" : undefined}
                className="relative block rounded-md aria-[current]:ring-2 aria-[current]:ring-ink aria-[current]:ring-offset-2 aria-[current]:ring-offset-canvas"
              >
                <Poster path={show.posterPath} alt={show.name} />
                {show.favorite && (
                  <span className={cn("absolute right-1 top-1 grid size-6 place-items-center rounded-full", OVER_ART)}>
                    <Favorite />
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <ul key={status} className={cn("-mx-3 grid animate-fade", onList && "lg:grid-cols-2 lg:gap-x-8 2xl:grid-cols-3")}>
          {visible.map(({ show }) => (
            <Row key={show.id} show={show} platforms={platforms} open={show.id === openId} onChange={put} />
          ))}
        </ul>
      )}

      {more > 0 && (
        <Button variant="secondary" className="mt-6 w-full" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Mostra altre {more}
        </Button>
      )}

      <Sheet open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Ordine e filtri">
        <fieldset className="mb-4">
          <legend className="mb-2 font-bold">Ordina per</legend>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(SORT_LABELS) as Sort[]).map((sort) => (
              <button
                key={sort}
                type="button"
                aria-pressed={sort === view.sort}
                onClick={() => update({ sort })}
                className={chipClass(sort === view.sort)}
              >
                {SORT_LABELS[sort]}
              </button>
            ))}
          </div>
        </fieldset>
        <SheetOption selected={view.favOnly} onSelect={() => update({ favOnly: !view.favOnly })}>
          <HeartIcon className="size-5" fill={view.favOnly ? "currentColor" : "none"} />
          Solo preferite
        </SheetOption>
        {platforms.length > 0 && (
          <fieldset className="mt-4">
            <legend className="mb-2">
              <span className="font-bold">Piattaforma</span>
              {platform && `, ${platform.name}`}
            </legend>
            <div className="flex flex-wrap gap-2.5">
              {platforms.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-label={p.name}
                  title={p.name}
                  aria-pressed={p.id === view.platform}
                  onClick={() => update({ platform: p.id === view.platform ? null : p.id })}
                  className="rounded-md aria-pressed:ring-2 aria-pressed:ring-ink aria-pressed:ring-offset-2 aria-pressed:ring-offset-surface"
                >
                  <ProviderLogo path={p.logoPath} className="size-11 rounded-md" />
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {genres.length > 0 && (
          <fieldset className="mt-6">
            <legend className="mb-2 font-bold">Genere</legend>
            <div className="flex flex-wrap gap-2">
              {genres.map((g) => (
                <button
                  key={g}
                  type="button"
                  aria-pressed={g === view.genre}
                  onClick={() => update({ genre: g === view.genre ? null : g })}
                  className={chipClass(g === view.genre)}
                >
                  {g}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {/* Covers the sheet's own bottom padding, so nothing scrolls past under the buttons */}
        <div
          className="sticky mt-4 grid grid-cols-2 gap-3 bg-surface pt-3"
          style={{ bottom: `calc(-1 * ${SHEET_PAD})`, marginBottom: `calc(-1 * ${SHEET_PAD})`, paddingBottom: SHEET_PAD }}
        >
          <Button variant="secondary" onClick={() => update(NO_FILTERS)}>
            Azzera i filtri
          </Button>
          <Button onClick={() => setFiltersOpen(false)}>Mostra {list.length} serie</Button>
        </div>
      </Sheet>
    </section>
  );
}

function ProviderLogo({ path, alt = "", className }: { path: string; alt?: string; className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={`${TMDB_LOGO}${path}`} alt={alt} loading="lazy" decoding="async" className={className} />
  );
}

function Favorite() {
  return (
    <>
      <HeartIcon className="size-3.5 shrink-0" fill="currentColor" />
      <span className="sr-only">Preferita</span>
    </>
  );
}

/* ----------------------------------- Row ----------------------------------- */

const code = (e: NextEpisode) => `S${e.seasonNumber} E${e.episodeNumber}`;

function summary(show: LibraryShow): string {
  const left = count(show, "m");
  if (count(show, "s") === 0) {
    return left === 0 ? "Nessun episodio uscito" : left === 1 ? "1 episodio" : `${left} episodi`;
  }
  return show.next ? code(show.next) : "In pari";
}

function Row({
  show,
  platforms,
  open,
  onChange,
}: {
  show: LibraryShow;
  platforms: Platform[];
  open: boolean;
  onChange: (show: LibraryShow) => void;
}) {
  const router = useRouter();
  const [checked, setChecked] = useState(false);
  const busy = useRef(false);

  async function checkIn(episode: NextEpisode) {
    if (busy.current) return;
    busy.current = true;
    setChecked(true);
    dismissUndo();
    try {
      const { next, progress } = await hold(
        send<{ next: NextEpisode | null; progress: { seasons: SeasonCells[]; minutesLeft: number } }>("/api/checkin", "POST", {
          episodeId: episode.tmdbId,
        }),
      );
      onChange({ ...show, next, ...progress });
      if (!next) celebrate();
      toast(next ? `${show.name}, ${code(episode)} visto.` : `${show.name}: ora sei in pari.`, {
        action: { label: "Annulla", onClick: () => undo(episode) },
      });
      router.refresh();
    } catch {
      toast("Non sono riuscito a segnarlo. Riprova.", { variant: "error" });
    } finally {
      busy.current = false;
      setChecked(false);
    }
  }

  async function undo(episode: NextEpisode) {
    busy.current = true;
    try {
      await send("/api/checkin", "DELETE", { episodeId: episode.tmdbId });
      onChange(show);
      router.refresh();
    } catch {
      toast("Non sono riuscito ad annullare. Riprova.", { variant: "error" });
    } finally {
      busy.current = false;
    }
  }

  const logos = show.providers.slice(0, 3).flatMap((id) => platforms.find((p) => p.id === id) ?? []);

  return (
    <li className={cn("flex min-h-[4.5rem] min-w-0 items-center gap-1 rounded-md px-3", open && "bg-raised")}>
      <Link
        href={`/show/${show.id}`}
        aria-current={open ? "page" : undefined}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-md py-1"
      >
        <Thumb path={show.posterPath} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1.5">
            <span className="snug truncate font-bold leading-5">{show.name}</span>
            {show.favorite && <Favorite />}
          </span>
          <span className="flex items-center gap-2">
            <span className="shrink-0 text-sm text-muted">{summary(show)}</span>
            {/* Logos that do not fit wrap out of sight: the episode code always wins */}
            <span className="flex h-[18px] min-w-0 flex-1 flex-wrap justify-end gap-1 overflow-hidden">
              {logos.map((p) => (
                <ProviderLogo key={p.id} path={p.logoPath} alt={p.name} className="size-[18px] rounded-sm" />
              ))}
            </span>
          </span>
          <span className="flex items-center gap-3 text-sm leading-[18px] text-muted">
            {count(show, "s") > 0 && <ShowBar seasons={show.seasons} className="h-1 min-w-0 flex-1" />}
            {show.minutesLeft > 0 && (
              // One width for the longest time, so the bars end at the same point
              <span className={cn("shrink-0", count(show, "s") > 0 && "min-w-32 text-right")}>
                {count(show, "s") > 0 && "ancora "}
                <span className="font-bold text-ink">{formatTimeLeft(show.minutesLeft)}</span>
                {count(show, "s") === 0 && " in tutto"}
              </span>
            )}
          </span>
        </span>
      </Link>
      {COMPUTED.includes(show.group) &&
        (show.next ? (
          <CheckRing
            checked={checked}
            onToggle={() => checkIn(show.next!)}
            label={`Segna ${show.name} ${code(show.next)} come visto`}
          />
        ) : (
          count(show, "s") > 0 && (
            <span className="grid size-11 shrink-0 place-items-center text-muted">
              <CheckIcon className="size-5" strokeWidth={2.25} />
            </span>
          )
        ))}
    </li>
  );
}
