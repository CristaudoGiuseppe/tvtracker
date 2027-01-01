"use client";

import { useState } from "react";

const TMDB_IMG = "https://image.tmdb.org/t/p";

function initials(name: string) {
  return (
    name
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase() || "?"
  );
}

/** 2:3 poster; falls back to the title's initials when TMDB has no image. */
export function Poster({
  path,
  alt,
  size = "w342",
  className = "",
  priority = false,
}: {
  path: string | null | undefined;
  alt: string;
  size?: "w342" | "w185";
  className?: string;
  priority?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const shell = "block aspect-[2/3] w-full overflow-hidden rounded-md bg-raised";

  if (!path || failed) {
    return (
      <span className={`${shell} grid place-items-center p-2 text-center ${className}`}>
        <span aria-hidden="true" className="text-lg font-bold text-muted">
          {initials(alt)}
        </span>
        <span className="sr-only">{alt}</span>
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${TMDB_IMG}/${size}${path}`}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFailed(true)}
      className={`${shell} object-cover ${className}`}
    />
  );
}
