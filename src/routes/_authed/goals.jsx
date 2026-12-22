import { createFileRoute } from "@tanstack/react-router";
import PageTitle from "@/components/PageTitle";
import GoalCard from "@/components/goals/GoalCard";
import StatGrid from "@/components/dashboard/StatGrid";
import { trainingGoals } from "@/lib/goal-meta";
import { daysUntilRace } from "@/lib/race";
import { getGoals } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/goals")({
  head: () => ({ meta: [{ title: "Goals · Moab 50" }] }),
  loader: () => getGoals(),
  component: GoalsPage,
});

function GoalsPage() {
  // Filtered once here, so the cards and every count below read the same list.
  const goals = trainingGoals(Route.useLoaderData().goals);
  const achieved = goals.filter((goal) => goal.status === "achieved").length;
  const atRisk = goals.filter((goal) => goal.status === "at_risk").length;

  return (
    <div>
      <PageTitle
        eyebrow="Targets"
        title="Goals"
        description="What has to be true on February 27, beyond just covering the miles."
      />

      <div className="mb-4">
        <StatGrid
          items={[
            { label: "Goals", value: goals.length, unit: "tracked", hint: "Across the block" },
            { label: "Achieved", value: achieved, unit: "done", hint: "Already banked" },
            { label: "At risk", value: atRisk, unit: "flagged", hint: "Needs attention" },
            { label: "Days to race", value: daysUntilRace(), unit: "days", hint: "Feb 27, 2027 · Moab", tone: "warning" },
          ]}
        />
      </div>

      {goals.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-5 py-10 text-center text-[12.5px] text-muted-foreground">
          No goals yet. Run the monday sync from the dashboard to pull the Goals board in.
        </p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {goals.map((goal) => (
            <GoalCard key={goal.id} goal={goal} />
          ))}
        </div>
      )}
    </div>
  );
}