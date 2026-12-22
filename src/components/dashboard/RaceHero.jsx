import { RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function RaceHero({ days, weekLabel, phase, plannedMiles, onSync, syncing }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-card px-5 py-7 shadow-sm sm:px-9 sm:py-9">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-28 h-64 w-64 rounded-full bg-tint blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_10%,hsl(var(--primary)/0.10),transparent_55%)]"
      />
      <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.24em] text-primary">
            Moab, Utah · Feb 27 2027 · 50 miles
          </p>
          <h1 className="mt-3.5 font-display text-[clamp(2.4rem,6.6vw,4rem)] leading-[0.95] tracking-tight text-foreground">
            <span className="font-mono text-[0.6em] tabular-nums tracking-tight text-warning">{days}</span> days to
            the start line
          </h1>
          <p className="mt-3.5 max-w-md text-[13px] leading-relaxed text-muted-foreground">
            {weekLabel} · {phase} phase · {plannedMiles} miles across the block.
          </p>
        </div>
        <Button
          type="button"
          onClick={onSync}
          disabled={syncing}
          className="h-11 shrink-0 gap-2 rounded-xl bg-primary px-5 text-[13px] font-medium text-primary-foreground hover:bg-primary/90"
        >
          <RefreshCw className={cn("h-4 w-4", syncing && "animate-spin")} aria-hidden="true" />
          {syncing ? "Syncing…" : "Sync from monday"}
        </Button>
      </div>
    </section>
  );
}