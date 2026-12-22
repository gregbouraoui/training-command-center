import { CloudSun, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import FuelLine from "@/components/workouts/FuelLine";
import WeatherChips from "@/components/weather/WeatherChips";
import { hourLabel } from "@/lib/weather-format";
import { cn } from "@/lib/utils";

const BADGE = {
  live: { label: "Live forecast", className: "bg-primary/12 text-primary" },
  cached: { label: "Cached", className: "bg-chart-4/15 text-chart-4" },
  unavailable: { label: "Forecast pending", className: "bg-secondary text-muted-foreground" },
  error: { label: "Weather unavailable", className: "bg-destructive/15 text-destructive" },
  loading: { label: "Fetching…", className: "bg-secondary text-muted-foreground" },
};

export default function ConditionsCard({ run, conditions, status = "unavailable", message, onRefresh, refreshing }) {
  if (!run) {
    return <p className="text-[12px] text-muted-foreground">No upcoming runs in the plan.</p>;
  }

  const badge = BADGE[status] || BADGE.unavailable;
  const summary = conditions?.summary;

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-foreground">{run.title}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {run.dateLabel} · {conditions?.location_label || run.location_label} · 5–7 AM CT
          </p>
        </div>
        <span
          className={cn(
            "shrink-0 rounded-full px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em]",
            badge.className,
          )}
        >
          {badge.label}
        </span>
      </div>

      {summary ? (
        <>
          <div className="mt-4 flex items-end gap-4">
            <p className="flex items-start font-mono text-5xl tabular-nums leading-none tracking-tight text-foreground">
              {Math.round(summary.temperature)}
              <span className="mt-1 text-xl text-muted-foreground">°</span>
            </p>
            <p className="pb-1 text-[11px] leading-snug text-muted-foreground">
              feels like {Math.round(summary.apparent)}°
              <br />
              {summary.precip >= 40 ? "pack the shell" : "dry window"}
            </p>
          </div>

          <div className="mt-3">
            <WeatherChips conditions={conditions} status={status} includeTemp={false} />
          </div>

          {conditions.hourly?.length > 0 && (
            <div className="mt-3 flex gap-2">
              {conditions.hourly.map((hour) => (
                <div key={hour.time} className="flex-1 rounded-xl border border-border/70 px-2 py-1.5 text-center">
                  <p className="text-[9.5px] uppercase tracking-[0.1em] text-muted-foreground">{hourLabel(hour.time)}</p>
                  <p className="mt-0.5 font-mono text-[13px] tabular-nums text-foreground">
                    {Math.round(hour.temperature)}°
                  </p>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-dashed border-border px-3 py-4 text-[11px] leading-snug text-muted-foreground">
          <CloudSun className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="min-w-0">
            {message || "Forecasts reach 16 days out, so conditions appear closer to the run."}
          </span>
        </div>
      )}

      {/* Same fuel line as the Workouts list: it needs only the run, so it shows even without a forecast. */}
      <FuelLine workout={run} feelsLike={summary?.apparent} showNote className="mt-3" />

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
        <p className="text-[10px] leading-snug text-muted-foreground">
          {message || "Hourly window · 5–7 AM CT"}
        </p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={refreshing}
          className="h-7 shrink-0 gap-1.5 px-2 text-[10px] text-muted-foreground hover:text-foreground"
        >
          <RefreshCw className={cn("h-3 w-3", refreshing && "animate-spin")} aria-hidden="true" />
          Refresh
        </Button>
      </div>
    </div>
  );
}