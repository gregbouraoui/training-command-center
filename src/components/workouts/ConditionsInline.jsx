import { CloudSun, Droplets, Thermometer, Wind } from "lucide-react";
import { ageLabel, asOfLabel, sourceLabel } from "@/lib/weather-format";

export default function ConditionsInline({ entry, loading }) {
  if (loading) {
    return <span className="font-mono text-[9.5px] uppercase tracking-[0.14em] text-muted-foreground">Loading forecast…</span>;
  }

  const summary = entry?.conditions?.summary;
  if (!summary) {
    return (
      <span className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground/80">
        <CloudSun className="h-3 w-3 shrink-0" aria-hidden="true" />
        {entry?.message || "Forecast not available yet"}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
      <span className="flex items-center gap-1 text-foreground">
        <Thermometer className="h-3 w-3 text-primary" aria-hidden="true" />
        {Math.round(summary.temperature)}°
        <span className="text-muted-foreground">feels {Math.round(summary.apparent)}°</span>
      </span>
      <span className="flex items-center gap-1">
        <Wind className="h-3 w-3" aria-hidden="true" />
        {Math.round(summary.wind)} mph · gusts {Math.round(summary.gusts)}
      </span>
      <span className="flex items-center gap-1">
        <Droplets className="h-3 w-3" aria-hidden="true" />
        {Math.round(summary.precip)}%
      </span>
      <span className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground/70">
        {entry.conditions.location_label} 05–07 CT · {sourceLabel(entry.conditions.source)} · as of{" "}
        {asOfLabel(entry.conditions.fetched_at)}
        {entry.status === "cached" ? ` · cached ${ageLabel(entry.conditions.fetched_at)}` : ""}
      </span>
    </div>
  );
}