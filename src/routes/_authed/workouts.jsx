import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";
import PageTitle from "@/components/PageTitle";
import WorkoutFilters from "@/components/workouts/WorkoutFilters";
import WorkoutRow from "@/components/workouts/WorkoutRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { listWorkouts, markWorkoutCompleted, runConditions } from "@/lib/server-fns";
import { FUEL_NOTE } from "@/lib/fuel";
import { isRun } from "@/lib/workout-meta";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/workouts")({
  head: () => ({ meta: [{ title: "Workouts · Moab 50" }] }),
  component: WorkoutsPage,
});

const VISIBLE_CONDITIONS = 12;

function WorkoutsPage() {
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [conditions, setConditions] = useState({});

  const listWorkoutsFn = useServerFn(listWorkouts);
  const runConditionsFn = useServerFn(runConditions);
  const markCompleteFn = useServerFn(markWorkoutCompleted);
  const queryClient = useQueryClient();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isFetching } = useQuery({
    queryKey: ["workouts", type, status, debouncedSearch],
    queryFn: () => listWorkoutsFn({ data: { type, status, search: debouncedSearch } }),
    // A sync can land new sessions while this page is cached; always read fresh.
    refetchOnMount: "always",
  });

  const forecast = useMutation({
    mutationFn: (ids) => runConditionsFn({ data: { workoutIds: ids } }),
    onSuccess: (result) => {
      setConditions((previous) => {
        const next = { ...previous };
        for (const entry of result?.results || []) next[entry.workout_id] = entry;
        return next;
      });
    },
  });

  const complete = useMutation({
    mutationFn: (workout) => markCompleteFn({ data: { workoutId: workout.id } }),
    onSuccess: async (result) => {
      if (result?.ok) {
        toast.success(`Marked ${result.label} on monday`);
        await queryClient.invalidateQueries({ queryKey: ["workouts"] });
      } else {
        toast.error(result?.error || "The monday update failed");
      }
    },
    onError: (error) => toast.error(error?.message || "The monday update failed"),
  });

  const workouts = data?.workouts || [];
  const visibleKey = workouts
    .filter(isRun)
    .slice(0, VISIBLE_CONDITIONS)
    .map((workout) => workout.id)
    .join(",");

  useEffect(() => {
    if (!visibleKey) return;
    forecast.mutate(visibleKey.split(","));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleKey]);

  return (
    <div>
      <PageTitle
        eyebrow="Session log"
        title="Workouts"
        description="Every run in the block, with the 5–7 AM CT forecast for the morning you are due out."
        action={
          <Button
            type="button"
            variant="outline"
            onClick={() => forecast.mutate(visibleKey ? visibleKey.split(",") : [])}
            disabled={forecast.isPending || !visibleKey}
            className="h-9 gap-2 rounded-xl border-border bg-card text-[11px] text-muted-foreground hover:bg-secondary hover:text-foreground"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", forecast.isPending && "animate-spin")} aria-hidden="true" />
            Refresh forecast
          </Button>
        }
      />

      <WorkoutFilters
        type={type}
        onType={setType}
        status={status}
        onStatus={setStatus}
        search={search}
        onSearch={setSearch}
      />

      <div className="mt-4 flex items-center justify-between px-1">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
          {isFetching && !data ? "Loading" : `${workouts.length} runs`}
        </p>
        <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
          Forecast: Chicago / Moab, Central time
        </p>
      </div>

      <section className="mt-2 overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        {!data && isFetching ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4].map((row) => (
              <Skeleton key={row} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : workouts.length === 0 ? (
          <p className="px-5 py-12 text-center text-[12.5px] text-muted-foreground">
            No runs match these filters. Try another type or clear the search.
          </p>
        ) : (
          workouts.map((workout) => (
            <WorkoutRow
              key={workout.id}
              workout={workout}
              condition={conditions[workout.id]}
              loading={forecast.isPending && !conditions[workout.id]}
              onComplete={(item) => complete.mutate(item)}
              completing={complete.isPending && complete.variables?.id === workout.id}
            />
          ))
        )}
      </section>

      <p className="mt-2 px-1 text-[10px] text-muted-foreground">{FUEL_NOTE}</p>
    </div>
  );
}