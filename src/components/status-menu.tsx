"use client";

// The show's one status. It displays the derived word ("In pari", "Da iniziare")
// while the sheet offers the five statuses that are actually stored.
import { useState } from "react";
import type { LibraryGroup } from "@/lib/watch-next";
import { FactButton } from "./rating";
import { Sheet, SheetOption } from "./sheet";
import { STATUS_LABELS, StatusGlyph } from "./ui";

export type StoredStatus = "watching" | "paused" | "for_later" | "finished" | "stopped";

const STORED: StoredStatus[] = ["watching", "paused", "for_later", "finished", "stopped"];

export function StatusMenu({
  stored,
  displayed,
  onChange,
}: {
  stored: StoredStatus;
  displayed: LibraryGroup;
  onChange: (status: StoredStatus) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <FactButton label="Stato" onClick={() => setOpen(true)}>
        <StatusGlyph status={displayed} />
        {STATUS_LABELS[displayed].one}
      </FactButton>
      <Sheet open={open} onClose={() => setOpen(false)} title="Stato della serie">
        {STORED.map((status) => (
          <SheetOption
            key={status}
            selected={status === stored}
            onSelect={() => {
              setOpen(false);
              if (status !== stored) onChange(status);
            }}
          >
            <StatusGlyph status={status} />
            {STATUS_LABELS[status].one}
          </SheetOption>
        ))}
      </Sheet>
    </>
  );
}
