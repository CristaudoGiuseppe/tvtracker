"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "./ui";
import { CalendarIcon, ChartIcon, FilmIcon, PlayIcon, SearchIcon, SlidersIcon, TvIcon } from "./icons";

const TABS = [
  { href: "/", label: "Guarda", icon: PlayIcon, match: ["/"] },
  { href: "/upcoming", label: "Uscite", icon: CalendarIcon, match: ["/upcoming"] },
  { href: "/shows", label: "Serie", icon: TvIcon, match: ["/shows", "/show/"] },
  { href: "/movies", label: "Film", icon: FilmIcon, match: ["/movies", "/movie/"] },
  { href: "/explore", label: "Cerca", icon: SearchIcon, match: ["/explore"] },
];

// Reachable from the end of Guarda on a phone, always visible in the desktop rail.
const EXTRA = [
  { href: "/stats", label: "Statistiche", icon: ChartIcon, match: ["/stats"] },
  { href: "/settings", label: "Impostazioni", icon: SlidersIcon, match: ["/settings"] },
];

function isActive(pathname: string, match: string[]) {
  return match.some((m) => (m === "/" ? pathname === "/" : pathname.startsWith(m)));
}

export function Nav() {
  const pathname = usePathname();

  return (
    <>
      <nav
        aria-label="Navigazione principale"
        className="nav-bar fixed inset-x-0 bottom-0 z-40 px-2 pb-[max(env(safe-area-inset-bottom,0px),0.5rem)] pt-1 lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg">
          {TABS.map(({ href, label, icon: Icon, match }) => {
            const active = isActive(pathname, match);
            return (
              <li key={href} className="flex-1">
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex h-14 flex-col items-center justify-center gap-0.5 rounded-md text-nav",
                    active ? "font-bold text-ink" : "text-muted",
                  )}
                >
                  <Icon className="size-6" strokeWidth={active ? 2.25 : 1.5} />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav
        aria-label="Navigazione principale"
        className="nav-bar fixed inset-y-0 left-0 z-40 hidden w-48 flex-col px-3 py-6 lg:flex"
      >
        <Link href="/" className="mb-4 flex h-11 items-center rounded-md px-3 text-lg font-bold">
          Visto
        </Link>
        <ul className="flex flex-1 flex-col gap-1">
          {[...TABS, ...EXTRA].map(({ href, label, icon: Icon, match }) => {
            const active = isActive(pathname, match);
            return (
              <li key={href} className={href === EXTRA[0].href ? "mt-auto" : undefined}>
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
        </ul>
      </nav>
    </>
  );
}
