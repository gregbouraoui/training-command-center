import { daysUntilRace, RACE } from "@/lib/race";

export default function RaceMini() {
  return (
    <div className="rounded-xl border border-border/70 bg-gradient-to-br from-primary/12 to-transparent p-3.5">
      <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-primary">{RACE.name}</p>
      <p className="mt-2 flex items-baseline gap-1.5">
        <span className="font-mono text-2xl tabular-nums leading-none text-foreground">{daysUntilRace()}</span>
        <span className="text-[11px] text-muted-foreground">days out</span>
      </p>
      <p className="mt-1.5 text-[10px] text-muted-foreground">
        {RACE.dateLabel} · {RACE.location}
      </p>
    </div>
  );
}