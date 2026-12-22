import { CloudSun, Droplets, Thermometer, Wind } from "lucide-react";
import { ageLabel, asOfLabel, sourceShort } from "@/lib/weather-format";
import { cn } from "@/lib/utils";

const WINDOW = "5–7 AM CT";

function Chip({ icon: Icon, children, emphasis = false }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] leading-none",
        emphasis
          ? "border-primary/25 bg-primary/10 text-foreground"
          : "border-border/70 bg-background/50 text-muted-foreground",
      )}
    >
      <Icon
        className={cn("h-3 w-3 shrink-0", emphasis ? "text-primary" : "text-muted-foreground/70")}
        aria-hidden="true"
      />
      {children}
    </span>
  );
}

export function WeatherSourceTag({ conditions, status }) {
  if (!conditions?.fetched_at) return null;

  const cached = status === "cached";
  return (
    <span className="text-[9.5px] uppercase tracking-[0.12em] text-muted-foreground/70">
      {WINDOW} · {sourceShort(conditions.source)} ·{" "}
      {cached ? `cached ${ageLabel(conditions.fetched_at)}` : asOfLabel(conditions.fetched_at)}
    </span>
  );
}

export default function WeatherChips({ conditions, status, message, loading, includeTemp = true }) {
  if (loading) {
    return <span className="text-[11px] text-muted-foreground">Loading forecast…</span>;
  }

  const summary = conditions?.summary;
  if (!summary) {
    return (
      <span className="flex items-center gap-1.5 text-[11px] leading-snug text-muted-foreground">
        <CloudSun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {message || "Forecast not available yet"}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {includeTemp ? (
        <Chip icon={Thermometer} emphasis>
          {Math.round(summary.temperature)}° · feels {Math.round(summary.apparent)}°
        </Chip>
      ) : null}
      <Chip icon={Wind}>
        wind {Math.round(summary.wind)} mph (gusts {Math.round(summary.gusts)})
      </Chip>
      <Chip icon={Droplets}>{Math.round(summary.precip)}% rain</Chip>
      <WeatherSourceTag conditions={conditions} status={status} />
    </div>
  );
}