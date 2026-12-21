import { cn } from "@/lib/utils";

export default function CompletionCard({ rate, completed, total, breakdown }) {
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <p className="font-mono text-4xl tabular-nums leading-none tracking-tight text-foreground">
          {rate}
          <span className="text-lg text-muted-foreground">%</span>
        </p>
        <p className="pb-1 text-[11px] text-muted-foreground">
          {completed} of {total} sessions
        </p>
      </div>

      <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-700 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, rate))}%` }}
        />
      </div>

      <ul className="mt-5 space-y-2.5">
        {breakdown.map((row) => (
          <li key={row.label} className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span className={cn("h-1.5 w-1.5 rounded-full", row.dot)} aria-hidden="true" />
              {row.label}
            </span>
            <span className="font-mono tabular-nums text-foreground">{row.count}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}