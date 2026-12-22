import { cn } from "@/lib/utils";

const VALUE_TONE = {
  primary: "text-primary",
  warning: "text-warning",
};

export default function StatGrid({ items }) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {items.map(({ label, value, unit, hint, tone }) => (
        <div key={label} className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <p className="font-mono text-[9px] uppercase leading-relaxed tracking-[0.18em] text-muted-foreground">
            {label}
          </p>
          <p className="mt-3 flex items-baseline gap-1.5">
            <span
              className={cn(
                "font-mono text-2xl tabular-nums leading-none tracking-tight sm:text-[1.7rem]",
                VALUE_TONE[tone] || VALUE_TONE.primary,
              )}
            >
              {value}
            </span>
            {unit && <span className="text-[11px] text-muted-foreground">{unit}</span>}
          </p>
          {hint && <p className="mt-2 text-[11px] leading-snug text-muted-foreground">{hint}</p>}
        </div>
      ))}
    </div>
  );
}