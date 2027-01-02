"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { TabLens, tabFill } from "./tab-lens";
import { cn } from "./ui";
import { CalendarIcon, ChartIcon, FilmIcon, PlayIcon, SearchIcon, SlidersIcon, TvIcon } from "./icons";

const TABS = [
  { href: "/", label: "Guarda", icon: PlayIcon, match: ["/"] },
  { href: "/upcoming", label: "Prossimamente", icon: CalendarIcon, match: ["/upcoming"] },
  { href: "/shows", label: "Serie", icon: TvIcon, match: ["/shows", "/show/"] },
  { href: "/movies", label: "Film", icon: FilmIcon, match: ["/movies", "/movie/"] },
  { href: "/explore", label: "Cerca", icon: SearchIcon, match: ["/explore"] },
];
/** On a phone Cerca leaves the bar and becomes its own button. */
const BAR = TABS.slice(0, -1);
const SEARCH = TABS[BAR.length];

// Panels over the current page. In the profile menu on a phone, always visible in
// the desktop rail.
export const PANELS = [
  { href: "/stats", label: "Statistiche", icon: ChartIcon },
  { href: "/settings", label: "Impostazioni", icon: SlidersIcon },
];

function isActive(pathname: string, match: string[]) {
  return match.some((m) => (m === "/" ? pathname === "/" : pathname.startsWith(m)));
}

/** The page on screen: an open panel changes the address, not the page under it. */
function usePage() {
  const pathname = usePathname();
  const inPanel = PANELS.some((p) => p.href === pathname);
  const [page, setPage] = useState(inPanel ? "/" : pathname);
  // A tapped tab is selected at once, without waiting for its page to load
  const [tapped, setTapped] = useState<number | null>(null);
  if (!inPanel && page !== pathname) {
    setPage(pathname);
    setTapped(null);
  }
  return [tapped ?? TABS.findIndex((t) => isActive(page, t.match)), setTapped] as const;
}

function TabFace({ tab, active }: { tab: (typeof TABS)[number]; active: boolean }) {
  return (
    <>
      <tab.icon className="size-6" strokeWidth={active ? 2.25 : 1.5} />
      {/* The hidden bold copy keeps the tab as wide when it is selected */}
      <span
        data-label={tab.label}
        className="after:invisible after:block after:h-0 after:overflow-hidden after:font-bold after:content-[attr(data-label)]"
      >
        {tab.label}
      </span>
    </>
  );
}

// Each tab is as wide as its label needs, plus an equal share of what is left
const TAB = "snug flex h-full min-w-11 flex-auto flex-col items-center justify-center rounded-full text-nav";

export function Nav() {
  const [activeIndex, setTapped] = usePage();
  const row = useRef<HTMLUListElement>(null);

  return (
    <>
      <nav
        aria-label="Navigazione principale"
        className="fixed inset-x-4 bottom-[var(--nav-gap)] z-40 mx-auto flex h-16 max-w-md gap-2 lg:hidden"
      >
        <div className="relative flex-1 p-1">
          <div className="glass rim absolute inset-0 rounded-full" />
          <div className="relative h-full">
            <ul ref={row} className="flex h-full">
              {BAR.map((tab, i) => (
                <li key={tab.href} className={cn("flex flex-auto", tabFill(i === activeIndex))}>
                  <Link
                    href={tab.href}
                    aria-current={i === activeIndex ? "page" : undefined}
                    onNavigate={() => setTapped(i)}
                    className={cn(TAB, "focus-visible:-outline-offset-2", i === activeIndex && "font-bold")}
                  >
                    <TabFace tab={tab} active={i === activeIndex} />
                  </Link>
                </li>
              ))}
            </ul>
            <TabLens row={row} index={activeIndex < BAR.length ? activeIndex : -1}>
              {BAR.map((tab) => (
                // Nested like the real one, so both rows share out the width alike
                <span key={tab.href} className="flex flex-auto">
                  <span className={cn(TAB, "font-bold")}>
                    <TabFace tab={tab} active />
                  </span>
                </span>
              ))}
            </TabLens>
          </div>
        </div>
        <Link
          href={SEARCH.href}
          aria-label={SEARCH.label}
          aria-current={activeIndex === BAR.length ? "page" : undefined}
          onNavigate={() => setTapped(BAR.length)}
          className="glass rim relative size-16 shrink-0 rounded-full p-1 transition-transform duration-300 ease-spring active:scale-110"
        >
          <span className={cn("grid h-full place-items-center", tabFill(activeIndex === BAR.length))}>
            <SEARCH.icon className="size-6" strokeWidth={activeIndex === BAR.length ? 2.25 : 1.5} />
          </span>
        </Link>
      </nav>

      <nav
        aria-label="Navigazione principale"
        className="nav-bar fixed inset-y-0 left-0 z-40 hidden w-48 flex-col px-3 py-6 lg:flex"
      >
        <Link href="/" className="mb-4 flex h-11 items-center rounded-md px-3 text-lg font-bold">
          Visto
        </Link>
        <ul className="flex flex-1 flex-col gap-1">
          {TABS.map(({ href, label, icon: Icon }, i) => {
            const active = i === activeIndex;
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-11 items-center gap-3 rounded-md px-3",
                    active ? "bg-ink/10 font-bold text-ink" : "text-muted hover:text-ink",
                  )}
                >
                  <Icon className="size-5" />
                  {label}
                </Link>
              </li>
            );
          })}
          {PANELS.map(({ href, label, icon: Icon }, i) => (
            <li key={href} className={i === 0 ? "mt-auto" : undefined}>
              <Link
                href={href}
                scroll={false}
                aria-haspopup="dialog"
                className="flex h-11 items-center gap-3 rounded-md px-3 text-muted hover:text-ink"
              >
                <Icon className="size-5" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
