"use client";

// Minimal event-driven toaster: toast() dispatches a window event, a single
// <Toaster/> in the layout renders the stack. An action (undo) stays longer.
import { useCallback, useEffect, useState } from "react";

type ToastOptions = {
  variant?: "error" | "info";
  action?: { label: string; onClick: () => void };
};
type ToastItem = ToastOptions & { id: number; message: string };

const EVENT = "visto-toast";
const DISMISS_UNDO = "visto-dismiss-undo";

export function toast(message: string, options: ToastOptions = {}) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { message, ...options } }));
}

/** Call when a new change starts: from then on an older "Annulla" would act on the wrong state. */
export function dismissUndo() {
  window.dispatchEvent(new Event(DISMISS_UNDO));
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  const remove = useCallback((id: number) => setItems((cur) => cur.filter((t) => t.id !== id)), []);

  useEffect(() => {
    let seq = 0;
    const withoutUndo = (cur: ToastItem[]) => cur.filter((t) => !t.action);
    function onToast(e: Event) {
      const item = { id: ++seq, ...(e as CustomEvent).detail } as ToastItem;
      setItems((cur) => [...(item.action ? withoutUndo(cur) : cur), item]);
    }
    const onDismiss = () => setItems(withoutUndo);
    window.addEventListener(EVENT, onToast);
    window.addEventListener(DISMISS_UNDO, onDismiss);
    return () => {
      window.removeEventListener(EVENT, onToast);
      window.removeEventListener(DISMISS_UNDO, onDismiss);
    };
  }, []);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom,0px))] z-50 flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:left-48"
    >
      {items.map((t) => (
        <ToastRow key={t.id} item={t} onDone={remove} />
      ))}
    </div>
  );
}

function ToastRow({ item, onDone }: { item: ToastItem; onDone: (id: number) => void }) {
  const { id, action, message, variant } = item;
  // Never disappears under the pointer or while its button has focus
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held) return;
    const timer = window.setTimeout(() => onDone(id), action ? 8000 : 4000);
    return () => window.clearTimeout(timer);
  }, [held, id, action, onDone]);

  return (
    <div
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
      className="pointer-events-auto flex min-h-12 w-full max-w-md animate-rise items-center gap-2 rounded-lg bg-ink pl-4 pr-1 text-canvas shadow-pop"
    >
      <span className="min-w-0 flex-1 py-3 text-sm">
        {variant === "error" && <strong>Errore. </strong>}
        {message}
      </span>
      {action && (
        <button
          type="button"
          onClick={() => {
            onDone(id);
            action.onClick();
          }}
          className="h-11 shrink-0 rounded-md px-3 text-sm font-bold underline underline-offset-4 focus-visible:outline-canvas focus-visible:-outline-offset-4"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
