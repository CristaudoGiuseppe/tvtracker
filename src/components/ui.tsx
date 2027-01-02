// Visto UI primitives. Deliberately not a client module: server pages call its
// helpers (cn, buttonClass), so anything that needs state lives in its own file.
import type { ButtonHTMLAttributes, ReactNode } from "react";
import type { LibraryGroup } from "@/lib/watch-next";
import { CheckIcon } from "./icons";

export { Poster } from "./poster";

export function cn(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

/* ---------------------------------- Page --------------------------------- */

/** Gutter and measure shared by every screen. */
export function Page({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("mx-auto w-full max-w-5xl px-6 pb-12 pt-8 lg:px-10 lg:pt-10", className)}>
      {children}
    </div>
  );
}

export function PageTitle({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="flex min-h-11 items-center justify-between gap-4">
      <h1 className="text-xl font-bold">{title}</h1>
      {action}
    </header>
  );
}

/* --------------------------------- Button -------------------------------- */

type ButtonVariant = "accent" | "primary" | "soft" | "secondary" | "ghost" | "danger";

// `accent` is reserved for the check-in: at most one per screen.
const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  accent: "bg-accent font-bold text-accent-ink active:bg-accent-press",
  primary: "bg-ink font-bold text-canvas",
  soft: "bg-ink/14 font-bold text-ink hover:bg-ink/20",
  secondary: "border border-edge text-ink hover:bg-ink/10",
  ghost: "text-muted hover:text-ink",
  danger: "border border-danger font-bold text-danger hover:bg-danger/10",
};

export function buttonClass(variant: ButtonVariant = "primary", size: "md" | "lg" = "md") {
  return cn(
    "inline-flex select-none items-center justify-center gap-2 rounded-lg px-4 text-center leading-5",
    "transition-transform duration-150 ease-out active:scale-[0.97]",
    size === "lg" ? "min-h-14" : "min-h-11",
    BUTTON_VARIANTS[variant],
  );
}

export function Button({
  variant,
  size,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: "md" | "lg" }) {
  return <button type="button" className={cn(buttonClass(variant, size), className)} {...props} />;
}

export function IconButton({
  label,
  className,
  ...props
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn("grid size-11 shrink-0 place-items-center rounded-full", className)}
      {...props}
    />
  );
}

/** Background for a round control floating over artwork. */
export const OVER_ART = "bg-veil/80 text-ink";

/* -------------------------------- CheckRing ------------------------------ */

/** Empty ring = to do, filled = seen. Never dims while saving: the fill is the confirmation. */
export function CheckRing({
  checked = false,
  onToggle,
  label,
  className,
}: {
  checked?: boolean;
  onToggle: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={checked}
      aria-label={label}
      onClick={onToggle}
      className={cn("group grid size-11 shrink-0 place-items-center rounded-full", className)}
    >
      <span
        className={cn(
          "grid size-[30px] place-items-center rounded-full border-2 transition-colors duration-150",
          checked
            ? "animate-pop border-ink bg-ink text-canvas"
            : "border-edge text-transparent group-hover:border-ink",
        )}
      >
        <CheckIcon className="size-[18px]" strokeWidth={2.25} />
      </span>
    </button>
  );
}

/* --------------------------------- Images -------------------------------- */

const TMDB_IMG = "https://image.tmdb.org/t/p";

/** Row thumbnail. Decorative: the row's text already names the title. */
export function Thumb({ path }: { path: string | null | undefined }) {
  if (!path) return <span aria-hidden="true" className="h-[54px] w-9 shrink-0 rounded-sm bg-raised" />;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`${TMDB_IMG}/w92${path}`}
      alt=""
      loading="lazy"
      decoding="async"
      className="h-[54px] w-9 shrink-0 rounded-sm bg-raised object-cover"
    />
  );
}

/* --------------------------------- BigFact ------------------------------- */

/** The one number a screen is about. `lead` puts the unit first: S15 E590. */
export function BigFact({
  parts,
  className,
}: {
  parts: { value: string | number; unit: string; lead?: boolean }[];
  className?: string;
}) {
  return (
    <p className={cn("narrow -ml-0.5 flex items-baseline gap-[0.18em] whitespace-nowrap text-display font-bold tracking-tight", className)}>
      {parts.map((p) => {
        const unit = <span className="text-xl tracking-normal text-muted">{p.unit}</span>;
        return (
          <span key={p.unit} className="flex items-baseline gap-[0.04em]">
            {p.lead && unit}
            {p.value}
            {!p.lead && unit}
          </span>
        );
      })}
    </p>
  );
}

/* --------------------------------- Status -------------------------------- */

export const STATUS_LABELS: Record<LibraryGroup, { one: string; many: string }> = {
  watching: { one: "In visione", many: "In visione" },
  to_start: { one: "Da iniziare", many: "Da iniziare" },
  up_to_date: { one: "In pari", many: "In pari" },
  paused: { one: "In pausa", many: "In pausa" },
  for_later: { one: "Da vedere più tardi", many: "Più tardi" },
  finished: { one: "Finita", many: "Finite" },
  stopped: { one: "Abbandonata", many: "Abbandonate" },
};

const GLYPHS: Record<LibraryGroup, ReactNode> = {
  watching: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor" stroke="none" />
    </>
  ),
  to_start: <circle cx="8" cy="8" r="6.25" />,
  up_to_date: <circle cx="8" cy="8" r="6.25" fill="currentColor" />,
  paused: <path d="M5.5 3v10M10.5 3v10" strokeWidth={2.5} />,
  for_later: <path d="M4 2.25h8v11.5l-4-3-4 3z" />,
  finished: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M5.25 8.25l2 2 3.5-4" />
    </>
  ),
  stopped: (
    <>
      <circle cx="8" cy="8" r="6.25" />
      <path d="M3.75 12.25l8.5-8.5" />
    </>
  ),
};

export function StatusGlyph({ status }: { status: LibraryGroup }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4 shrink-0"
    >
      {GLYPHS[status]}
    </svg>
  );
}

/* -------------------------------- EmptyState ----------------------------- */

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="py-12">
      <h2 className="text-lg font-bold">{title}</h2>
      <p className="mt-2 max-w-md text-muted">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

/* --------------------------------- Skeleton ------------------------------ */

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-shimmer rounded-md bg-raised", className)}
      style={{
        backgroundImage: "linear-gradient(90deg, transparent, var(--color-line), transparent)",
        backgroundSize: "200% 100%",
      }}
    />
  );
}
