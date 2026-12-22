import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import Panel from "@/components/Panel";
import CompletionCard from "@/components/dashboard/CompletionCard";
import ConditionsCard from "@/components/dashboard/ConditionsCard";
import LongRunChart from "@/components/dashboard/LongRunChart";
import MileageChart from "@/components/dashboard/MileageChart";
import MobilitySection from "@/components/dashboard/MobilitySection";
import RaceHero from "@/components/dashboard/RaceHero";
import RoleNote from "@/components/dashboard/RoleNote";
import StatGrid from "@/components/dashboard/StatGrid";
import { daysUntilRace, formatRunDate, miles } from "@/lib/race";
import { getDashboard, runConditions, syncMonday } from "@/lib/server-fns";
import { TYPE_LABELS } from "@/lib/workout-meta";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Dashboard · Moab 50" }] }),
  loader: () => getDashboard(),
  component: DashboardPage,
});

function DashboardPage() {
  const data = Route.useLoaderData();
  const router = useRouter();
  const syncMondayFn = useServerFn(syncMonday);
  const runConditionsFn = useServerFn(runConditions);
  const queryClient = useQueryClient();

  const [conditionEntry, setConditionEntry] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const weeks = data.weeks || [];
  const currentWeek = data.currentWeek;
  const nextRun = data.upcoming?.[0] || null;

  const sync = useMutation({
    mutationFn: () => syncMondayFn(),
    onSuccess: async (result) => {
      if (result?.ok) {
        const created = result.totals?.created || 0;
        const updated = result.totals?.updated || 0;
        toast.success(`Synced ${created + updated} items from monday: ${created} new, ${updated} updated`);
        // Every page reads training data through its own query, so clear them all.
        await queryClient.invalidateQueries();
        await router.invalidate();
      } else {
        toast.error(result?.error || "The monday sync failed");
      }
    },
    onError: (error) => toast.error(error?.message || "The monday sync failed"),
  });

  async function loadConditions() {
    if (!nextRun?.id) return;
    setRefreshing(true);
    try {
      const result = await runConditionsFn({ data: { workoutIds: [nextRun.id] } });
      setConditionEntry(result?.results?.[0] || null);
    } catch (error) {
      setConditionEntry({ status: "error", message: error?.message || "Weather request failed" });
    } finally {
      setRefreshing(false);
    }
  }

  useEffect(() => {
    loadConditions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextRun?.id]);

  const entry = conditionEntry || (nextRun?.conditions ? { status: "cached", conditions: nextRun.conditions } : null);

  const run = nextRun
    ? {
        title: `${TYPE_LABELS[nextRun.type] || "Run"} · ${miles(nextRun.planned_miles)} mi`,
        dateLabel: formatRunDate(nextRun.date, { weekday: true }),
        location_label: nextRun.location === "moab" ? "Moab, UT" : "Chicago, IL",
        type: nextRun.type,
        planned_miles: nextRun.planned_miles,
      }
    : null;

  const longest = data.longRuns?.length
    ? data.longRuns.reduce((best, item) => (item.planned_miles > best.planned_miles ? item : best), data.longRuns[0])
    : null;

  const stats = [
    { label: "Days to race", value: daysUntilRace(), unit: "days", hint: "Feb 27, 2027 · Moab, Utah", tone: "warning" },
    {
      label: "Miles this week",
      value: `${miles(currentWeek?.completed_miles || 0)} / ${miles(currentWeek?.planned_miles || 0)}`,
      unit: "mi",
      hint: currentWeek ? `Week ${currentWeek.week_number} of ${data.totalWeeks}` : "No week in progress",
    },
    {
      label: "Block volume",
      value: miles(data.totals.planned),
      unit: "mi",
      hint: `${miles(data.totals.completed)} mi logged`,
    },
    {
      label: "Longest run",
      value: miles(longest?.planned_miles || 0),
      unit: "mi",
      hint: longest ? `Week ${longest.week_number} Saturday long run` : "No long runs planned",
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      <RaceHero
        days={daysUntilRace()}
        weekLabel={currentWeek ? `Week ${currentWeek.week_number} of ${data.totalWeeks}` : "No week in progress"}
        phase={currentWeek?.phase || "Base"}
        plannedMiles={miles(data.totals.planned)}
        syncing={sync.isPending}
        onSync={() => sync.mutate()}
      />

      <RoleNote />

      <StatGrid items={stats} />

      {weeks.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-5 py-12 text-center text-[12.5px] text-muted-foreground">
          Nothing synced yet. Press “Sync from monday” to pull your training plan, workouts and goals across.
        </p>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-3">
            <Panel className="lg:col-span-2" eyebrow="Weekly volume" title="Planned vs completed miles">
              <MileageChart weeks={weeks} />
            </Panel>
            <Panel eyebrow="Consistency" title="Workout completion rate">
              <CompletionCard
                rate={data.completion.rate}
                completed={data.completion.completed}
                total={data.completion.total}
                breakdown={[
                  { label: "Completed", count: data.completion.completed, dot: "bg-primary" },
                  { label: "Still planned", count: data.completion.planned, dot: "bg-muted-foreground/50" },
                  { label: "Missed or skipped", count: data.completion.missed, dot: "bg-destructive" },
                ]}
              />
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel className="lg:col-span-2" eyebrow="Long runs" title="Long-run progression">
              <LongRunChart runs={data.longRuns} />
            </Panel>
            <Panel eyebrow="Weather" title="Next run conditions">
              <ConditionsCard
                run={run}
                conditions={entry?.conditions}
                status={refreshing ? "loading" : entry?.status || "unavailable"}
                message={entry?.message}
                onRefresh={loadConditions}
                refreshing={refreshing}
              />
            </Panel>
          </div>
        </>
      )}

      <MobilitySection today={data.today} weekNumber={currentWeek?.week_number} />

      <footer className="pt-2 text-center font-mono text-[9px] uppercase tracking-[0.18em] text-muted-foreground">
        Training Command Center · v1.2 · data synced from monday.com
      </footer>
    </div>
  );
}