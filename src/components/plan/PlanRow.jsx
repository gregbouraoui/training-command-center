import { formatRunDate, miles } from "@/lib/race";
import { cn } from "@/lib/utils";

const PHASE_BADGE = {
  Base: "bg-chart-5/15 text-chart-5",
  Cutback: "bg-secondary text-muted-foreground",
  Build: "bg-chart-3/15 text-chart-3",
  Peak: "bg-primary/12 text-primary",
  Taper: "bg-chart-4/15 text-chart-4",
  Race: "bg-primary text-primary-foreground",
};

export default function PlanRow({ week, isCurrent }) {
  const planned = Number(week.planned_miles) || 0;
  const completed = Number(week.completed_miles) || 0;
  const pct = planned ? Math.min(100, Math.round((completed / planned) * 100)) : 0;
  const dates = `${formatRunDate(week.start_date)} – ${formatRunDate(week.end_date)}`;

  return (
    <div
      className={cn(
        "grid gap-2 border-b border-border/60 px-4 py-3.5 last:border-b-0 md:grid-cols-12 md:items-center md:gap-3",
        isCurrent && "bg-primary/[0.045]",
      )}
    >
      <div className="flex items-center gap-2 md:col-span-2">
        <span className="font-mono text-sm tabular-nums text-primary">W{week.week_number}</span>
        {isCurrent ? (
          <span className="rounded-full bg-primary/12 px-1.5 py-0.5 font-mono text-[8px] uppercase tracking-[0.12em] text-primary">
            Now
          </span>
        ) : null}
        <span className="text-[10.5px] text-muted-foreground md:hidden">{dates}</span>
      </div>

      <p className="hidden font-mono text-[10.5px] tabular-nums text-muted-foreground md:col-span-3 md:block">
        {dates}
      </p>

      <p className="text-[12px] leading-snug text-foreground/90 md:col-span-3">{week.focus || "—"}</p>

      <p className="hidden font-mono text-[11px] tabular-nums text-muted-foreground md:col-span-1 md:block md:text-right">
        {miles(week.long_run_miles)} mi
      </p>

      <div className="md:col-span-2">
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono text-[10.5px] tabular-nums text-foreground">
            {miles(completed)} / {miles(planned)} mi
          </span>
          <span className="font-mono text-[9.5px] tabular-nums text-muted-foreground">{pct}%</span>
        </div>
        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-secondary">
          <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="md:col-span-1 md:text-right">
        <span
          className={cn(
            "inline-block rounded-full px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.12em]",
            PHASE_BADGE[week.phase] || PHASE_BADGE.Base,
          )}
        >
          {week.phase || "Base"}
        </span>
      </div>
    </div>
  );
}