import { formatRunDate, miles } from "@/lib/race";
import { GOAL_STATUS_BADGE, GOAL_STATUS_BAR, GOAL_STATUS_LABELS, categoryTone } from "@/lib/goal-meta";
import { cn } from "@/lib/utils";

export default function GoalCard({ goal }) {
  const target = Number(goal.target_value) || 0;
  const current = Number(goal.current_value) || 0;
  const boardProgress = Number(goal.progress) || 0;
  const pct =
    boardProgress > 0
      ? Math.min(100, Math.round(boardProgress))
      : target > 0
        ? Math.min(100, Math.max(0, Math.round((current / target) * 100)))
        : 0;

  const detail =
    goal.target_text && goal.target_text !== goal.title ? goal.target_text : goal.description || "";
  const measure = target > 0 ? `${miles(current)} / ${miles(target)}${goal.unit ? ` ${goal.unit}` : ""}` : null;

  return (
    <article className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "rounded-full px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em]",
            categoryTone(goal.category),
          )}
        >
          {goal.category || "General"}
        </span>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em]",
            GOAL_STATUS_BADGE[goal.status] || GOAL_STATUS_BADGE.on_track,
          )}
        >
          {GOAL_STATUS_LABELS[goal.status] || "On track"}
        </span>
      </div>

      <h2 className="mt-4 text-[14px] font-medium leading-snug text-foreground">{goal.title}</h2>
      {detail && <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">{detail}</p>}

      <div className="mt-auto pt-5">
        <div className="flex items-end justify-between gap-3">
          <p className="font-mono text-[13px] tabular-nums leading-none text-foreground">
            {measure || (pct > 0 ? `${pct}%` : "Not started")}
          </p>
          <p className="font-mono text-[10px] tabular-nums text-muted-foreground">{pct}%</p>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className={cn("h-full rounded-full", GOAL_STATUS_BAR[goal.status] || GOAL_STATUS_BAR.on_track)}
            style={{ width: `${pct}%` }}
          />
        </div>

        <p className="mt-3 font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">
          {goal.due_date ? `Due ${formatRunDate(goal.due_date)}` : "No due date"}
        </p>
      </div>
    </article>
  );
}