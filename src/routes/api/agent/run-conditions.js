import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { requireUserRoute } from "@/lib/auth-middleware";
import {
  chicagoToday,
  fetchRunConditions,
  forecastPendingMessage,
  isForecastable,
  resolveLocation,
} from "@/lib/weather.server";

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
            workout_id: workout.id,
            title: workout.title,
            week_number: workout.week_number,
            date: workout.date,
            location: workout.location,
          });
        }

        if (parsed.data.date) {
          targets.push({ date: parsed.data.date, location: parsed.data.location });
        }

        if (!targets.length) {
          return Response.json({
            today,
            window: WINDOW,
            results: [],
            message: "No run matched that request. Pass workout_ids from the Workout entity, or a date and location.",
          });
        }

        const results = [];
        for (const target of targets.slice(0, 8)) {
          const station = resolveLocation(target.location);
          const base = { ...target, location_label: station.label };

          if (!isForecastable(target.date, today)) {
            results.push({
              ...base,
              status: "unavailable",
              message: forecastPendingMessage(target.date, today),
            });
            continue;
          }

          try {
            results.push({
              ...base,
              status: "live",
              conditions: await fetchRunConditions({ date: target.date, location: station.key }),
            });
          } catch (error) {
            results.push({ ...base, status: "error", message: error?.message || "Open-Meteo request failed" });
          }
        }

        return Response.json({ today, window: WINDOW, results });
      },
    },
  },
});