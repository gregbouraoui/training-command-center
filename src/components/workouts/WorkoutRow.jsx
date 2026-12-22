import ConditionsInline from "@/components/workouts/ConditionsInline";
import { Checkbox } from "@/components/ui/checkbox";
import { formatRunDate, miles, parseRunDate } from "@/lib/race";
import { STATUS_BADGE, STATUS_LABELS, TYPE_BADGE, TYPE_LABELS, isRun } from "@/lib/workout-meta";
import { cn } from "@/lib/utils";

export default function WorkoutRow({ workout, condition, loading, onComplete, completing }) {
  const date = parseRunDate(workout.date);
  const weekday = date ? formatRunDate(workout.date, { weekday: true }).split(",")[0] : "";
  const day = date ? String(date.getUTCDate()) : "–";
  const month = date ? date.toLocaleDateString("en-US", { timeZone: "UTC", month: "short" }) : "";

  return (
    <div className="grid grid-cols-[42px_1fr] gap-3.5 border-b border-border/60 px-4 py-3.5 last:border-b-0 sm:grid-cols-[46px_1fr_auto] sm:items-start sm:gap-5">
      <div className="text-center">
        <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">{weekday}</p>
        <p className="font-mono text-lg tabular-nums leading-tight text-foreground">{day}</p>
        <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">{month}</p>
      </div>

      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className="text-[13px] font-medium leading-snug text-foreground">{workout.title}</p>
          <span
            className={cn(
              "rounded-full px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.1em]",
              TYPE_BADGE[workout.type] || TYPE_BADGE.easy_run,
            )}
          >
            {TYPE_LABELS[workout.type] || "Run"}
          </span>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-muted-foreground">
          {Number(workout.planned_miles) > 0 ? (
            <span className="font-mono tabular-nums">{miles(workout.planned_miles)} mi</span>
          ) : null}
          {workout.week_number ? <span>Week {workout.week_number}</span> : null}
          {workout.terrain ? <span className="truncate">{workout.terrain}</span> : null}
        </div>

        {isRun(workout) ? (
          <div className="mt-2">
            <ConditionsInline entry={condition} loading={loading} workout={workout} />
          </div>
        ) : null}
      </div>

      <div className="col-span-2 flex items-center justify-between gap-2 sm:col-span-1 sm:flex-col sm:items-end">
        <label
          className={cn(
            "flex items-center gap-1.5 text-[10px]",
            workout.status === "completed"
              ? "text-primary"
              : "cursor-pointer text-muted-foreground hover:text-foreground",
          )}
        >
          <Checkbox
            checked={workout.status === "completed"}
            disabled={workout.status === "completed" || completing}
            onCheckedChange={(checked) => {
              if (checked) onComplete(workout);
            }}
            aria-label={`Mark ${workout.title} completed`}
          />
          <span className="whitespace-nowrap">
            {completing ? "Saving…" : workout.status === "completed" ? "Completed" : "Mark complete"}
          </span>
        </label>

        {workout.status !== "completed" ? (
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.12em]",
              STATUS_BADGE[workout.status] || STATUS_BADGE.planned,
            )}
          >
            {STATUS_LABELS[workout.status] || "Planned"}
          </span>
        ) : null}

        {workout.status === "completed" && Number(workout.completed_miles) > 0 ? (
          <span className="font-mono text-[10px] tabular-nums text-primary">{miles(workout.completed_miles)} mi done</span>
        ) : null}
      </div>
    </div>
  );
}