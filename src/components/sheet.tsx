"use client";

// Bottom sheet on phones, centred dialog from lg. Native <dialog>: the browser
// provides the focus trap, Esc, inert page and focus return.
import { useEffect, useId, useRef, type ReactNode } from "react";
import { Button, cn } from "./ui";
import { CheckIcon } from "./icons";

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(e) => {
        // Tapping the backdrop closes: compare the pointer, since the dialog is
        // also the target for its own padding.
        if (e.target !== ref.current) return;
        const r = ref.current.getBoundingClientRect();
        const inside =
          e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        if (!inside) onClose();
      }}
      className={cn(
        "m-0 mt-auto max-h-[80svh] w-full max-w-none flex-col rounded-t-lg bg-surface text-ink shadow-pop open:flex open:animate-rise",
        "lg:m-auto lg:max-w-md lg:rounded-b-lg",
      )}
    >
      {open && (
        <>
          <h2 id={titleId} className="shrink-0 px-6 pb-2 pt-6 text-lg font-bold">
            {title}
          </h2>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-6 pb-[max(env(safe-area-inset-bottom,0px),1.5rem)]">
            {children}
          </div>
        </>
      )}
    </dialog>
  );
}

/** One choice in a sheet: full-width 48px row, tick on the current one. */
export function SheetOption({
  selected,
  onSelect,
  children,
}: {
  selected: boolean;
  onSelect: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        "-mx-3 flex min-h-12 w-[calc(100%+1.5rem)] items-center gap-3 rounded-md px-3 text-left hover:bg-raised focus-visible:-outline-offset-2",
        selected && "font-bold",
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-3">{children}</span>
      {selected && <CheckIcon className="size-5 shrink-0" strokeWidth={2} />}
    </button>
  );
}

export function ConfirmSheet({
  open,
  onClose,
  title,
  body,
  confirmLabel,
  onConfirm,
  danger = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  danger?: boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <p className="text-muted">{body}</p>
      {/* "Annulla" comes first so the browser focuses the safe choice */}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onClose}>
          Annulla
        </Button>
        <Button
          variant={danger ? "danger" : "primary"}
          onClick={() => {
            onClose();
            onConfirm();
          }}
        >
          {confirmLabel}
        </Button>
      </div>
    </Sheet>
  );
}
