// Server-rendered HTML charts for Statistiche. Labels are real text, so they
// keep their size on a phone.
import type { Stats } from "@/lib/stats";

const NUMBER = new Intl.NumberFormat("it-IT", { useGrouping: true });
const MONTH = new Intl.DateTimeFormat("it-IT", { month: "short", year: "numeric", timeZone: "UTC" });

export function formatCount(n: number): string {
  return NUMBER.format(n);
}

const total = (m: Stats["byMonth"][number]) => m.episodes + m.movies;
const monthLabel = (month: string) => MONTH.format(new Date(`${month}-01`));

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className={`size-3 rounded-sm ${swatch}`} />
      {label}
    </span>
  );
}

/** Episodes and films per month, stacked. The drawing is hidden from screen readers, which get the table. */
export function ActivityChart({ data }: { data: Stats["byMonth"] }) {
  const peak = Math.max(...data.map(total));
  const peakIndex = data.findIndex((m) => total(m) === peak);
  const peakX = ((peakIndex + 0.5) / data.length) * 100;
  const height = (n: number) => ({ height: `${(n / peak) * 100}%` });

  return (
    <div className="relative">
      <div aria-hidden="true" className="text-sm text-muted">
        <div className="flex gap-4">
          <Legend swatch="bg-ink" label="Episodi" />
          <Legend swatch="bg-edge" label="Film" />
        </div>
        {peak > 0 && (
          // Shifted by its own share of the width, so it follows the bar without leaving the chart
          <p
            className="mt-4 w-fit whitespace-nowrap"
            style={{ marginLeft: `${peakX}%`, transform: `translateX(-${peakX}%)` }}
          >
            picco {formatCount(peak)}, {monthLabel(data[peakIndex].month)}
          </p>
        )}
        <div className="mt-1 flex h-32 gap-1 lg:h-48 lg:gap-2">
          {data.map((m) => (
            <div
              key={m.month}
              title={`${monthLabel(m.month)}: ${formatCount(m.episodes)} episodi, ${formatCount(m.movies)} film`}
              className="flex flex-1 flex-col justify-end gap-0.5"
            >
              {m.movies > 0 && <span className="min-h-0.5 rounded-t-[2px] bg-edge" style={height(m.movies)} />}
              {m.episodes > 0 && <span className="min-h-0.5 rounded-t-[2px] bg-ink" style={height(m.episodes)} />}
              {total(m) === 0 && <span className="h-px bg-edge" />}
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between">
          <span>{monthLabel(data[0].month)}</span>
          <span>oggi</span>
        </div>
      </div>

      <div className="sr-only">
        <table>
          <caption>Episodi e film visti, mese per mese</caption>
          <thead>
            <tr>
              <th scope="col">Mese</th>
              <th scope="col">Episodi</th>
              <th scope="col">Film</th>
            </tr>
          </thead>
          <tbody>
            {data.map((m) => (
              <tr key={m.month}>
                <th scope="row">{monthLabel(m.month)}</th>
                <td>{formatCount(m.episodes)}</td>
                <td>{formatCount(m.movies)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Titles seen per genre, most first. */
export function GenreBars({ genres }: { genres: Stats["topGenres"] }) {
  return (
    <ul className="space-y-3">
      {genres.map((g) => (
        <li key={g.genre} className="grid grid-cols-[8.5rem_1fr_2rem] items-center gap-3">
          <span className="snug">{g.genre}</span>
          <span aria-hidden="true" className="h-3">
            <span
              className="block h-full rounded-r-[2px] bg-ink"
              style={{ width: `${(g.count / genres[0].count) * 100}%` }}
            />
          </span>
          <span className="text-right font-bold">{formatCount(g.count)}</span>
        </li>
      ))}
    </ul>
  );
}
