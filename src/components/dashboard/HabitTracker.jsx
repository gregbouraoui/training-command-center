import { useEffect, useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  HABITS,
  isoWeekKey,
  loadWeekChecks,
  parseIsoDate,
  saveWeekChecks,
  weekDays,
  weekRangeLabel,
} from "@/lib/mobility";
import { cn } from "@/lib/utils";

export default function HabitTracker({ today, runDays = 0 }) {
  const date = parseIsoDate(today);
  const weekKey = date ? isoWeekKey(date) : "";
  const days = weekDays(date);

  const [checks, setChecks] = useState({});

  useEffect(() => {
    setChecks(loadWeekChecks(weekKey));
  }, [weekKey]);

  function toggle(habitKey, iso) {
    const id = `${habitKey}|${iso}`;
    const next = { ...checks };
    if (next[id]) delete next[id];
    else next[id] = true;
    setChecks(next);
    saveWeekChecks(weekKey, next);
  }

  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-[11.5px] text-muted-foreground">{weekRangeLabel(days)}</p>
        <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground/80">{weekKey}</p>
      </div>

      <ul className="mt-3 space-y-3.5">
        {HABITS.map((habit) => {
          const target = habit.target ?? runDays;
          const done = days.filter((day) => checks[`${habit.key}|${day.iso}`]).length;
          const pct = target > 0 ? Math.min(100, Math.round((done / target) * 100)) : 0;

          return (
            <li key={habit.key} className="border-t border-border/60 pt-3.5 first:border-t-0 first:pt-0">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-baseline gap-2">
                  <p className="text-[12.5px] font-medium text-foreground">{habit.label}</p>
                  {habit.target === null && (
                    <span className="font-mono text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground/80">
                      run days
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between gap-1 sm:justify-end sm:gap-1.5">
                  {days.map((day) => (
                    <div key={day.iso} className="flex flex-col items-center gap-1">
                      <span
                        className={cn(
                          "font-mono text-[8px] uppercase tracking-[0.1em]",
                          day.isToday ? "text-primary" : "text-muted-foreground/70",
                        )}
                      >
                        {day.letter}
                      </span>
                      <Checkbox
                        checked={Boolean(checks[`${habit.key}|${day.iso}`])}
                        onCheckedChange={() => toggle(habit.key, day.iso)}
                        aria-label={`${habit.label}, ${day.name}`}
                        className="h-5 w-5"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-2 flex items-center gap-3">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="font-mono text-[10px] tabular-nums text-muted-foreground">
                  {done}/{target}
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-[10px] text-muted-foreground">Saved on this device.</p>
    </div>
  );
}