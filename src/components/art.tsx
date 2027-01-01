// A page lit by its own artwork: sharp at the top, then a blurred copy of the
// same image under a neutral veil. Text always sits on the veil.
import type { ReactNode } from "react";
import { cn } from "./ui";

const TMDB_IMG = "https://image.tmdb.org/t/p";

export function ArtPage({
  backdropPath,
  posterPath,
  children,
}: {
  backdropPath: string | null;
  posterPath: string | null;
  children: ReactNode;
}) {
  const art = backdropPath ?? posterPath;
  if (!art) return <div className="relative pt-20">{children}</div>;

  return (
    <div data-art className="relative isolate min-h-svh">
      <div aria-hidden="true" className="absolute inset-0 -z-10">
        {/* Sticky and one screen tall: the blur never has to cover a long page.
            A 92px source is already soft, so a small radius is enough. */}
        <div className="sticky top-0 h-svh overflow-hidden bg-veil">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={art}
            src={`${TMDB_IMG}/w92${art}`}
            alt=""
            className="absolute -inset-16 h-[calc(100%+8rem)] w-[calc(100%+8rem)] max-w-none animate-fade object-cover opacity-24 blur-[40px] saturate-140"
          />
        </div>
      </div>
      <div aria-hidden="true" className="art-fade absolute inset-x-0 top-0 h-80 lg:h-[26rem]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={art}
          src={`${TMDB_IMG}/w1280${art}`}
          alt=""
          fetchPriority="high"
          className={cn("h-full w-full animate-fade object-cover", !backdropPath && "object-top")}
        />
      </div>
      {/* Low enough that a title stays readable on the palest picture */}
      <div className="relative pt-72 lg:pt-80">{children}</div>
    </div>
  );
}
