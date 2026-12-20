import { addDays, type ISODate, mondayOf } from "@/lib/core/dates";
import { cn } from "@/lib/utils";

/** GitHub-style calendar heatmap of study minutes. Server-rendered, no client JS. */
export function Heatmap({ today, values, weeks = 26, unit = "min" }: { today: ISODate; values: Map<string, number>; weeks?: number; unit?: string }) {
  const start = addDays(mondayOf(today), -7 * (weeks - 1));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));
  const max = Math.max(30, ...values.values());
  const level = (v: number) => (v <= 0 ? 0 : v < max * 0.25 ? 1 : v < max * 0.5 ? 2 : v < max * 0.8 ? 3 : 4);
  const total = [...values.entries()].filter(([d]) => d >= start).reduce((n, [, v]) => n + v, 0);
  const activeDays = [...values.entries()].filter(([d, v]) => d >= start && v > 0).length;

  return (
    <div>
      <div className="flex gap-[3px] overflow-x-auto pb-1" role="img" aria-label={`${activeDays} active days and ${total} ${unit} in the last ${weeks} weeks`}>
        {cols.map((col, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {col.map((d) => {
              const v = values.get(d) ?? 0;
              const future = d > today;
              return (
                <div
                  key={d}
                  title={future ? "" : `${d}: ${v} ${unit}`}
                  className={cn(
                    "size-[11px] rounded-[2px]",
                    future ? "bg-transparent" : ["bg-muted", "bg-primary/25", "bg-primary/45", "bg-primary/70", "bg-primary"][level(v)],
                    d === today && "ring-1 ring-foreground/40",
                  )}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="tabular">{activeDays} active days · {total} {unit}</span>
        <span className="flex items-center gap-1">
          Less {[0, 1, 2, 3, 4].map((l) => <span key={l} className={cn("size-[9px] rounded-[2px]", ["bg-muted", "bg-primary/25", "bg-primary/45", "bg-primary/70", "bg-primary"][l])} />)} More
        </span>
      </div>
    </div>
  );
}
