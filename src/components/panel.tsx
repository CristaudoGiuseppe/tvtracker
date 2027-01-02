"use client";

// A tall sheet with its own address: up from the bottom edge, over the page it
// was opened from. Closing goes back, so the page underneath never reloads.
import { useEffect, useId, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CloseIcon } from "./icons";
import { IconButton } from "./ui";

export function Panel({
  path,
  title,
  direct = false,
  children,
}: {
  path: string;
  title: string;
  /** Opened from its address: there is no page to go back to. */
  direct?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const titleId = useId();
  // Next keeps the slot mounted after a link leads elsewhere
  const open = usePathname() === path;

  useEffect(() => {
    if (!open || ref.current!.open) return;
    ref.current!.showModal();
    // Otherwise Safari starts on the X and draws its focus ring after a tap
    heading.current!.focus();
  }, [open]);

  async function close() {
    const dialog = ref.current!;
    if (dialog.dataset.closing !== undefined) return;
    dialog.dataset.closing = "";
    await Promise.allSettled(dialog.getAnimations().map((a) => a.finished));
    dialog.close();
    if (direct) router.replace("/");
    else router.back();
  }

  if (!open) return null;

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        // A file picker inside the panel also reports "cancel"
        if (e.target !== ref.current) return;
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current && e.clientY < ref.current.getBoundingClientRect().top) close();
      }}
      className="panel m-0 mt-auto h-[calc(100svh-env(safe-area-inset-top,0px)-0.75rem)] max-h-none w-full max-w-none flex-col rounded-t-lg bg-surface text-ink open:flex lg:mx-auto lg:h-[calc(100svh-4rem)] lg:max-w-5xl"
    >
      <header className="flex shrink-0 items-center justify-between gap-4 py-3 pl-6 pr-3 lg:pl-10 lg:pr-7">
        <h2 ref={heading} id={titleId} tabIndex={-1} className="text-xl font-bold outline-none">
          {title}
        </h2>
        <IconButton label="Chiudi" onClick={close}>
          <span className="grid size-9 place-items-center rounded-full bg-raised">
            <CloseIcon className="size-5" strokeWidth={2} />
          </span>
        </IconButton>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[calc(env(safe-area-inset-bottom,0px)+3rem)] pt-4 lg:px-10">
        {children}
      </div>
    </dialog>
  );
}
