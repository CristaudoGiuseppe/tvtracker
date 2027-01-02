// Italian display formatting for dates, countdowns and runtimes.
// Pure functions (an optional `now` makes them deterministic to test).

/** Parse a stored UTC timestamp ('YYYY-MM-DD HH:MM:SS') or date ('YYYY-MM-DD') into a Date. */
function parseUtc(value: string): Date {
  const iso = value.includes(" ") ? value.replace(" ", "T") : `${value}T00:00:00`;
  return new Date(`${iso}Z`);
}

/** UTC calendar-day difference (target − from), in whole days. Positive = future. */
function dayDiffUtc(from: Date, target: Date): number {
  const a = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  const b = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  return Math.round((b - a) / 86_400_000);
}

const DATE_FMT = new Intl.DateTimeFormat("it-IT", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

/** "10 mag 2013" for a 'YYYY-MM-DD' string; empty string when null. */
export function formatDateIt(dateStr: string | null | undefined): string {
  if (!dateStr) return "";
  return DATE_FMT.format(parseUtc(dateStr));
}

/** Whole UTC days until a future 'YYYY-MM-DD' air date (0 = today, negative = past). */
export function daysUntil(dateStr: string, now: Date = new Date()): number {
  return dayDiffUtc(now, parseUtc(dateStr));
}

/** "oggi" / "domani" / "fra 3 giorni" for an upcoming air date. */
export function countdownIt(dateStr: string, now: Date = new Date()): string {
  const days = daysUntil(dateStr, now);
  if (days <= 0) return "oggi";
  if (days === 1) return "domani";
  return `fra ${days} giorni`;
}

const DAY_HEADER_FMT = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

/** Day header for the upcoming timeline: "Oggi" / "Domani" / "giovedì 9 luglio". */
export function formatDayHeaderIt(dateStr: string, now: Date = new Date()): string {
  const days = daysUntil(dateStr, now);
  if (days === 0) return "Oggi";
  if (days === 1) return "Domani";
  const s = DAY_HEADER_FMT.format(parseUtc(dateStr));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** Rounded more the longer it gets: "47 min", "2 h 20 min", "9 h", "3 giorni". Days are of 24 hours. */
export function formatTimeLeft(minutes: number): string {
  if (minutes < 180) return formatRuntime(minutes);
  if (minutes < 2880) return `${Math.round(minutes / 60)} h`;
  return `${Math.round(minutes / 1440)} giorni`;
}

/** "45 min" / "1 h 5 min"; empty string when unknown. */
export function formatRuntime(minutes: number | null | undefined): string {
  if (!minutes || minutes <= 0) return "";
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}
