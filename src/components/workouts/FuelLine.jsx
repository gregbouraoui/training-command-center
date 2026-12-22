import { Flame } from "lucide-react";
import { FUEL_NOTE, fuelPlan } from "@/lib/fuel";

export default function FuelLine({ workout, feelsLike, showNote = false, className }) {
  const plan = fuelPlan({
    plannedMiles: workout?.planned_miles,
    type: workout?.type,
    feelsLike,
  });

  if (!plan) return null;

  return (
    <div className={className}>
      <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
        <Flame className="mt-0.5 h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
        <span>
          <span className="font-medium text-foreground">Fuel · {plan.minutes} min</span> · {plan.detail}
        </span>
      </p>
      {showNote ? <p className="mt-1 pl-[18px] text-[9.5px] text-muted-foreground/70">{FUEL_NOTE}</p> : null}
    </div>
  );
}