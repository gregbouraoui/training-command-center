import { createFileRoute } from "@tanstack/react-router";
import PageTitle from "@/components/PageTitle";
import PlanRow from "@/components/plan/PlanRow";
import StatGrid from "@/components/dashboard/StatGrid";
import { miles } from "@/lib/race";
import { getPlan } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/plan")({
  head: () => ({ meta: [{ title: "Training Plan · Moab 50" }] }),
  loader: () => getPlan(),
  component: PlanPage,
});

function PlanPage() {
  const { weeks, today } = Route.useLoaderData();
  const current = weeks.find(
    (week) => week.start_date && week.end_date && week.start_date <= today && today <= week.end_date,
  );
  const plannedTotal = weeks.reduce((sum, week) => sum + week.planned_miles, 0);
  const peak = weeks.reduce((best, week) => (week.planned_miles > (best?.planned_miles || 0) ? week : best), null);
  const longest = weeks.reduce((best, week) => Math.max(best, week.long_run_miles), 0);
  const sessions = weeks.reduce((sum, week) => sum + week.sessions, 0);

  return (
    <div>
      <PageTitle
        eyebrow="10-week block"
        title="Training plan"
        description="Volume builds through three base weeks, a cutback, a five-week build into the peak, then a two-week taper into Moab."
      />

      <div className="mb-4">
        <StatGrid
          items={[
            { label: "Block volume", value: miles(plannedTotal), unit: "mi", hint: `${weeks.length} weeks` },
            {
              label: "Peak week",
              value: peak ? `W${peak.week_number}` : "—",
              unit: peak ? `${miles(peak.planned_miles)} mi` : "",
              hint: peak?.focus || "",
            },
            { label: "Longest run", value: miles(longest), unit: "mi", hint: "Before race day" },
            { label: "Sessions", value: sessions, unit: "runs", hint: "Across the block" },
          ]}
        />
      </div>

      {weeks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-5 py-10 text-center text-[12.5px] text-muted-foreground">
          No training weeks yet. Run the monday sync from the dashboard to pull the plan in.
        </p>
      ) : (
        <section className="overflow-hidden rounded-2xl border border-border/70 bg-card">
          <div className="hidden grid-cols-12 gap-3 border-b border-border/60 px-4 py-2.5 font-mono text-[9px] uppercase tracking-[0.16em] text-muted-foreground md:grid">
            <span className="col-span-2">Week</span>
            <span className="col-span-3">Dates</span>
            <span className="col-span-3">Focus</span>
            <span className="col-span-1 text-right">Long run</span>
            <span className="col-span-2">Volume</span>
            <span className="col-span-1 text-right">Phase</span>
          </div>
          {weeks.map((week) => (
            <PlanRow key={week.id} week={week} isCurrent={current?.id === week.id} />
          ))}
        </section>
      )}
    </div>
  );
}