"use client";

// Adding a show asks one question: start it now, or keep it for later.
// Used by the search results (variant "card") and the show page (variant "hero").
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/client";
import { CheckIcon, PlusIcon } from "./icons";
import { Sheet } from "./sheet";
import { toast } from "./toast";
import { Button } from "./ui";

export function AddShowIntent({
  tmdbId,
  variant = "card",
  onAdded,
}: {
  tmdbId: number;
  variant?: "card" | "hero";
  onAdded?: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<"idle" | "adding" | "added">("idle");
  const busy = useRef(false);

  async function add(status: "watching" | "for_later") {
    setOpen(false);
    if (busy.current) return;
    busy.current = true;
    setState("adding");
    try {
      await send("/api/library/shows", "POST", { tmdbId, status });
      setState("added");
      onAdded?.();
      router.refresh();
    } catch {
      setState("idle");
      toast("Non sono riuscito ad aggiungere la serie. Riprova.", { variant: "error" });
    } finally {
      busy.current = false;
    }
  }

  if (state === "added") {
    return (
      <p className="flex min-h-11 items-center justify-center gap-2 text-sm text-muted">
        <CheckIcon className="size-5" />
        In libreria
      </p>
    );
  }

  const hero = variant === "hero";
  return (
    <>
      <Button
        variant={hero ? "primary" : "secondary"}
        size={hero ? "lg" : "md"}
        className="w-full"
        aria-haspopup="dialog"
        aria-busy={state === "adding"}
        onClick={() => state === "idle" && setOpen(true)}
      >
        <PlusIcon className="size-5" />
        {state === "adding" ? "Aggiungo…" : hero ? "Aggiungi alle serie" : "Aggiungi"}
      </Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Quando la guardi?">
        <div className="grid gap-3 pt-2">
          <Button onClick={() => add("watching")}>Inizio a guardarla</Button>
          <Button variant="secondary" onClick={() => add("for_later")}>
            Da vedere più tardi
          </Button>
        </div>
      </Sheet>
    </>
  );
}
