import { CloudSun, Droplets, RefreshCw, Wind } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ageLabel, asOfLabel, sourceLabel } from "@/lib/weather-format";
import { cn } from "@/lib/utils";

const BADGE = {
  live: { label: "Live forecast", className: "bg-primary/12 text-primary" },
  cached: { label: "Cached", className: "bg-chart-4/15 text-chart-4" },
  unavailable: { label: "Forecast pending", className: "bg-secondary text-muted-foreground" },
  error: { label: "Weather unavailable", className: "bg-destructive/15 text-destructive" },
  loading: { label: "Fetching…", className: "bg-secondary text-muted-foreground" },
};

function Cell({ icon: Icon, label, value }) {
  return (
    <div className="rounded-xl border border-border/70 bg-background/40 px-2.5 py-2">
      <p className="flex items-center gap-1 font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
        <Icon className="h-3 w-3" aria-hidden="true" />
        {label}
      </p>
      <p className="mt-1 font-mono text-sm tabular-nums text-foreground">{value}</p>
    </div>
  );
}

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
            {run.dateLabel} · {conditions?.location_label || run.location_label} · 05:00–07:00 CT
          </p>
          {conditions?.fetched_at ? (
            <p className="mt-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground/70">
              {sourceLabel(conditions.source)} · as of {asOfLabel(conditions.fetched_at)}
              {status === "cached" ? ` · cached ${ageLabel(conditions.fetched_at)}` : ""}
            </p>
          ) : null}
        </div>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.14em]", badge.className)}>
          {badge.label}
        </span>
      </div>

      {summary ? (
        <>
          <div className="mt-5 flex items-end gap-4">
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

          <div className="mt-4 grid grid-cols-3 gap-2">
            <Cell icon={Wind} label="Wind" value={`${Math.round(summary.wind)} mph`} />
            <Cell icon={Wind} label="Gusts" value={`${Math.round(summary.gusts)} mph`} />
            <Cell icon={Droplets} label="Precip" value={`${Math.round(summary.precip)}%`} />
          </div>

          {conditions.hourly?.length > 0 && (
            <div className="mt-3 flex gap-2">
              {conditions.hourly.map((hour) => (
                <div key={hour.time} className="flex-1 rounded-xl border border-border/70 px-2 py-1.5 text-center">
                  <p className="font-mono text-[9px] text-muted-foreground">{hour.time}</p>
                  <p className="mt-0.5 font-mono text-[13px] tabular-nums text-foreground">{Math.round(hour.temperature)}°</p>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-dashed border-border px-3 py-4 text-[11px] leading-snug text-muted-foreground">
          <CloudSun className="h-4 w-4 shrink-0" aria-hidden="true" />
          {message || "Open-Meteo forecasts reach 16 days out, so conditions appear closer to the run."}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-border/60 pt-3">
        <p className="text-[10px] leading-snug text-muted-foreground">
          {message || `${sourceLabel(conditions?.source)} · hourly 05:00–07:00`}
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