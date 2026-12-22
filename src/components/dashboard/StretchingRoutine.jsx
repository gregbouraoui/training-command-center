import { ChevronDown } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ROUTINES, recoveryTip } from "@/lib/mobility";

export default function StretchingRoutine({ todayType, loading }) {
  return (
    <div>
      <p className="rounded-xl border border-primary/15 bg-tint px-3 py-2 text-[11.5px] leading-relaxed text-primary">
        {loading ? (
          <span className="inline-block h-3 w-44 animate-pulse rounded bg-primary/10 align-middle" />
        ) : (
          recoveryTip(todayType)
        )}
      </p>

      <div className="mt-3 border-t border-border/60">
        {ROUTINES.map((routine) => (
          <Collapsible key={routine.key} defaultOpen={routine.key === "warmup"}>
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="group flex w-full items-center justify-between gap-3 border-b border-border/60 py-2.5 text-left"
              >
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-medium text-foreground">{routine.title}</span>
                  <span className="block font-mono text-[8.5px] uppercase tracking-[0.12em] text-muted-foreground">
                    {routine.duration}
                  </span>
                </span>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
                  aria-hidden="true"
                />
              </button>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ul className="space-y-1.5 py-3 pl-1">
                {routine.items.map((item) => (
                  <li key={item} className="flex gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary/60" aria-hidden="true" />
                    {item}
                  </li>
                ))}
              </ul>
            </CollapsibleContent>
          </Collapsible>
        ))}
      </div>

      <p className="mt-3 text-[10px] text-muted-foreground">General guidance, not medical advice.</p>
    </div>
  );
}