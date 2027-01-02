import type { Metadata } from "next";
import Link from "next/link";
import { getUpcoming } from "@/lib/watch-next";
import { groupUpcoming, type UpcomingGroup, type UpcomingRow } from "@/lib/upcoming-groups";
import { countdownIt, daysUntil, formatDayHeaderIt } from "@/lib/format";
import { EmptyState, Page, PageTitle, Thumb } from "@/components/ui";

export const metadata: Metadata = { title: "Prossimamente" };
export const dynamic = "force-dynamic";

const MONTH_SHORT = new Intl.DateTimeFormat("it-IT", { month: "short", timeZone: "UTC" });
const MONTH_LONG = new Intl.DateTimeFormat("it-IT", { month: "long", timeZone: "UTC" });

function byMonth(groups: UpcomingGroup[]): { month: string; days: UpcomingGroup[] }[] {
  const months: { month: string; days: UpcomingGroup[] }[] = [];
  for (const group of groups) {
    const month = group.date.slice(0, 7);
    const last = months[months.length - 1];
    if (last?.month === month) last.days.push(group);
    else months.push({ month, days: [group] });
  }
  return months;
}

/** "S4 E7, Il bosco", "S16 E9–10, 2 episodi" or, for a premiere, "S2 E1–8, nuova stagione". */
function rowDetail(r: UpcomingRow): string {
  const range = r.count > 1 ? `${r.from}–${r.to}` : String(r.from);
  const number = r.seasonNumber === 0 ? `Speciale ${range}` : `S${r.seasonNumber} E${range}`;
  const what = r.isSeasonPremiere ? "nuova stagione" : r.count > 1 ? `${r.count} episodi` : r.name;
  return what ? `${number}, ${what}` : number;
}

function Day({ date, rows }: UpcomingGroup) {
  const days = daysUntil(date);
  return (
    <li className="flex gap-3">
      <time dateTime={date} className="relative w-11 shrink-0 pt-2.5">
        <span aria-hidden="true">
          <span className="block text-lg font-bold">{Number(date.slice(8))}</span>
          <span className="block text-sm text-muted">{MONTH_SHORT.format(new Date(date))}</span>
        </span>
        <span className="sr-only">
          {formatDayHeaderIt(date)}
          {days > 1 && `, ${countdownIt(date)}`}
        </span>
      </time>
      <ul className="min-w-0 flex-1">
        {rows.map((r) => (
          <li key={`${r.show.tmdbId}-${r.seasonNumber}-${r.from}`}>
            <Link href={`/show/${r.show.tmdbId}`} className="flex min-h-16 items-center gap-3 rounded-md">
              <Thumb path={r.show.posterPath} />
              <span className="min-w-0 flex-1">
                <span className="snug block truncate font-bold">{r.show.name}</span>
                <span className="block truncate text-sm text-muted">{rowDetail(r)}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <span aria-hidden="true" className="w-12 shrink-0 pt-[22px] text-right text-sm text-muted">
        {days > 1 ? `${days} gg` : countdownIt(date)}
      </span>
    </li>
  );
}

export default function UpcomingPage() {
  const months = byMonth(groupUpcoming(getUpcoming(90)));

  return (
    <Page>
      <PageTitle title="Prossimamente" />
      {months.length === 0 ? (
        <EmptyState
          title="Nessuna uscita in programma"
          description="Qui compaiono i nuovi episodi delle serie che segui, appena hanno una data nei prossimi 90 giorni."
        />
      ) : (
        <div className="mt-4 lg:mt-8 lg:grid lg:grid-cols-2 lg:gap-x-12 lg:gap-y-8">
          {months.map(({ month, days }) => (
            <section key={month} className="relative min-w-0">
              {/* On a phone every date already names its month */}
              <h2 className="sr-only text-lg font-bold first-letter:uppercase lg:not-sr-only lg:mb-2">
                {MONTH_LONG.format(new Date(`${month}-01`))}
              </h2>
              <ol>
                {days.map((group) => (
                  <Day key={group.date} {...group} />
                ))}
              </ol>
            </section>
          ))}
        </div>
      )}
    </Page>
  );
}
