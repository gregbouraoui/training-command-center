import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireUserRoute } from "@/lib/auth-middleware";
import { ageLabel, asOfLabel, sourceLabel } from "@/lib/weather-format";
import { chicagoToday, fetchConditionsForTargets, resolveLocation } from "@/lib/weather.server";

const Body = z.object({
  workout_ids: z.array(z.string().max(64)).max(8).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  location: z.string().max(24).optional(),
});

const WINDOW = "05:00-07:00 America/Chicago";

// Read-only forecast lookup for the Ultra Coach agent: JSON in, compact JSON out.
// It runs as the signed-in athlete, so entity access rules still decide what it can see.
export const Route = createFileRoute("/api/agent/run-conditions")({
  server: {
    middleware: [requireUserRoute],
    handlers: {
      POST: async ({ request, context }) => {
        const parsed = Body.safeParse(await request.json().catch(() => ({})));
        if (!parsed.success) {
          return Response.json({ error: "Send workout_ids, or date with location." }, { status: 400 });
        }

        const base44 = context.getBase44();
        const today = chicagoToday();
        const targets = [];

        for (const id of parsed.data.workout_ids || []) {
          const workout = await base44.entities.Workout.get(id).catch(() => null);
          if (!workout?.date) continue;
          targets.push({
            workout,
            title: workout.title,
            week_number: workout.week_number,
            date: workout.date,
            location: workout.location,
          });
        }

        if (parsed.data.date) {
          targets.push({ workout: null, date: parsed.data.date, location: parsed.data.location });
        }

        if (!targets.length) {
          return Response.json({
            today,
            window: WINDOW,
            results: [],
            message: "No run matched that request. Pass workout_ids from the Workout entity, or a date and location.",
          });
        }

        const scoped = targets.slice(0, 8);
        const { results: fetched } = await fetchConditionsForTargets(
          scoped.map((target) => ({ date: target.date, location: target.location })),
          today,
        );

        const results = scoped.map((target, index) => {
          const outcome = fetched[index];
          const station = resolveLocation(target.location);
          const base = {
            workout_id: target.workout?.id ?? null,
            title: target.title,
            week_number: target.week_number,
            date: target.date,
            location_label: station.label,
          };

          if (outcome.status === "live") {
            return {
              ...base,
              status: "live",
              source: sourceLabel(outcome.conditions.source),
              fetched_at: outcome.conditions.fetched_at,
              conditions: outcome.conditions,
            };
          }

          const cached = target.workout?.conditions || null;
          if (cached) {
            const stamp = cached.fetched_at || target.workout.conditions_updated_at || null;
            const age = ageLabel(stamp);
            return {
              ...base,
              status: "cached",
              source: sourceLabel(cached.source),
              fetched_at: stamp,
              age,
              message: `Live weather is unavailable (${outcome.message}). This is the cached ${sourceLabel(
                cached.source,
              )} snapshot from ${asOfLabel(stamp)}, ${age}.`,
              conditions: cached,
            };
          }

          return { ...base, status: outcome.status, message: outcome.message };
        });

        return Response.json({ today, window: WINDOW, results });
      },
    },
  },
});