import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import Panel from "@/components/Panel";
import HabitTracker from "@/components/dashboard/HabitTracker";
import StretchingRoutine from "@/components/dashboard/StretchingRoutine";
import { listWorkouts } from "@/lib/server-fns";
import { isRun } from "@/lib/workout-meta";

export default function MobilitySection({ today, weekNumber }) {
  const listWorkoutsFn = useServerFn(listWorkouts);
  const { data, isPending } = useQuery({
    queryKey: ["mobility-workouts"],
    queryFn: () => listWorkoutsFn({ data: {} }),
  });

  const workouts = data?.workouts || [];
  const todayWorkout = workouts.find((workout) => workout.date === today);
  const runDays = new Set(
    workouts
      .filter((workout) => weekNumber && workout.week_number === weekNumber && isRun(workout))
      .map((workout) => workout.date),
  ).size;

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-3">
        <h2 className="font-heading text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Mobility &amp; Recovery
        </h2>
        <span className="h-px flex-1 bg-border" aria-hidden="true" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel eyebrow="Habits" title="This week">
          <HabitTracker today={today} runDays={runDays} />
        </Panel>
        <Panel eyebrow="Routines" title="Stretch and roll">
          <StretchingRoutine todayType={todayWorkout?.type ?? null} loading={isPending} />
        </Panel>
      </div>
    </section>
  );
}