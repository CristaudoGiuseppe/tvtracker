"use client";

// Statistiche and Impostazioni on a phone, from the top right corner. A native
// popover: Esc and a tap outside close it, focus returns to the button. The popover is
// a clear layer over the whole screen with the menu in it, so the tap that closes it
// cannot also press what is underneath, like "Segna come visto".
import { useId } from "react";
import Link from "next/link";
import { ProfileIcon } from "./icons";
import { PANELS } from "./nav";
import { IconButton, OVER_ART, cn } from "./ui";

export function ProfileMenu({ className }: { className?: string }) {
  const id = useId();

  return (
    <div className={cn("relative lg:hidden", className)}>
      <IconButton label="Profilo" popoverTarget={id} className={OVER_ART}>
        <ProfileIcon className="size-6" />
      </IconButton>
      {/* Absolute, not fixed: on a page scrolled a little it opens under the button. The
          extra height covers the screen there too. */}
      <div
        id={id}
        popover="auto"
        onClick={(e) => e.currentTarget.hidePopover()}
        className="menu-layer absolute inset-x-0 bottom-auto top-0 m-0 h-[calc(100lvh+5rem)] max-h-none w-full max-w-none touch-none overflow-visible bg-transparent"
      >
        <ul className="menu rim glass absolute right-4 top-19 w-60 rounded-lg p-1 text-ink">
          {PANELS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                scroll={false}
                aria-haspopup="dialog"
                className="flex min-h-12 items-center gap-3 rounded-md px-3 hover:bg-ink/10 focus-visible:-outline-offset-2"
              >
                <Icon className="size-6" />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
