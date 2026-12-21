import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { setMondayItemCompleted, setMondayWeatherSnapshot, syncMondayBoards } from "@/lib/monday.server";
import { ageLabel, asOfLabel, snapshotText, sourceLabel } from "@/lib/weather-format";
import { chicagoToday, fetchConditionsForTargets, resolveLocation } from "@/lib/weather.server";

const asItems = (result) => (Array.isArray(result) ? result : (result?.items ?? []));

// Lifting, cross-training and rest days have no morning to forecast for.
const RUN_TYPES = ["long_run", "easy_run", "tempo", "intervals", "recovery"];

const byWeekNumber = (a, b) => (a.week_number || 0) - (b.week_number || 0);

const SNAPSHOT_INTERVAL_MS = 3 * 60 * 60 * 1000;

/**
 * Mirror each live forecast onto its monday item's "Weather snapshot" column.
 * One run is written at most every three hours, and only when the line changed,
 * so a page refresh never turns into a burst of monday writes.
 */
async function pushWeatherSnapshots(entries) {
  await Promise.allSettled(
    entries.map(async ({ workout, conditions }) => {
      const text = snapshotText(conditions);
      if (!text) return;

      const lastAt = Date.parse(conditions.snapshot_at || "");
      const due = !Number.isFinite(lastAt) || Date.now() - lastAt > SNAPSHOT_INTERVAL_MS;
      if (!due || conditions.snapshot_text === text) return;

      await setMondayWeatherSnapshot(workout.monday_item_id, text);
      conditions.snapshot_text = text;
      conditions.snapshot_at = new Date().toISOString();
    }),
  );
}

function pickRunFields(workout) {
  return {
    id: workout.id,
    title: workout.title,
    date: workout.date,
    type: workout.type,
    status: workout.status,
    planned_miles: workout.planned_miles,
    completed_miles: workout.completed_miles,
    location: workout.location,
    terrain: workout.terrain,
    notes: workout.notes,
    week_number: workout.week_number,
    conditions: workout.conditions ?? null,
    conditions_updated_at: workout.conditions_updated_at ?? null,
  };
}

export const getDashboard = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [weekResult, workoutResult] = await Promise.all([
      base44.entities.TrainingWeek.list({ sort: "week_number", limit: 50 }),
      base44.entities.Workout.list({ sort: "date", limit: 500 }),
    ]);

    const weeks = asItems(weekResult).sort(byWeekNumber);
    const workouts = asItems(workoutResult);
    const today = chicagoToday();

    const plannedTotal = weeks.reduce((sum, week) => sum + (Number(week.planned_miles) || 0), 0);
    const completedTotal = weeks.reduce((sum, week) => sum + (Number(week.completed_miles) || 0), 0);

    const currentWeek =
      weeks.find((week) => week.start_date && week.end_date && week.start_date <= today && today <= week.end_date) ||
      weeks.find((week) => (Number(week.completed_miles) || 0) < (Number(week.planned_miles) || 0)) ||
      weeks[0] ||
      null;

    const completedCount = workouts.filter((workout) => workout.status === "completed").length;
    const missedCount = workouts.filter(
      (workout) => workout.status === "missed" || workout.status === "skipped",
    ).length;
    const totalCount = workouts.length;

    const longRuns = weeks.map((week) => {
      const run = workouts.find((workout) => workout.week_number === week.week_number && workout.type === "long_run");
      const planned = Number(week.long_run_miles) > 0 ? Number(week.long_run_miles) : Number(run?.planned_miles) || 0;
      return {
        week_number: week.week_number,
        planned_miles: planned,
        completed_miles:
          run?.status === "completed" ? Number(run?.completed_miles || run?.planned_miles || 0) : null,
      };
    });

    const upcoming = workouts
      .filter((workout) => workout.date && workout.date >= today && RUN_TYPES.includes(workout.type))
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .slice(0, 6)
      .map(pickRunFields);

    return {
      today,
      weeks: weeks.map((week) => ({
        week_number: week.week_number,
        phase: week.phase,
        start_date: week.start_date,
        end_date: week.end_date,
        planned_miles: Number(week.planned_miles) || 0,
        completed_miles: Number(week.completed_miles) || 0,
      })),
      currentWeek: currentWeek
        ? {
            week_number: currentWeek.week_number,
            phase: currentWeek.phase,
            planned_miles: Number(currentWeek.planned_miles) || 0,
            completed_miles: Number(currentWeek.completed_miles) || 0,
          }
        : null,
      totals: { planned: plannedTotal, completed: completedTotal },
      completion: {
        rate: totalCount ? Math.round((completedCount / totalCount) * 100) : 0,
        completed: completedCount,
        missed: missedCount,
        planned: Math.max(0, totalCount - completedCount - missedCount),
        total: totalCount,
      },
      longRuns,
      upcoming,
      totalWeeks: weeks.length,
    };
  });

export const getPlan = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const base44 = context.getBase44();
    const [weekResult, workoutResult] = await Promise.all([
      base44.entities.TrainingWeek.list({ sort: "week_number", limit: 50 }),
      base44.entities.Workout.list({ sort: "date", limit: 500 }),
    ]);

    const workouts = asItems(workoutResult);
    const weeks = asItems(weekResult)
      .sort(byWeekNumber)
      .map((week) => {
        const sessions = workouts.filter((workout) => workout.week_number === week.week_number);
        const longRun = sessions.find((workout) => workout.type === "long_run");
        return {
          id: week.id,
          week_number: week.week_number,
          phase: week.phase,
          label: week.label,
          start_date: week.start_date,
          end_date: week.end_date,
          focus: week.focus,
          planned_miles: Number(week.planned_miles) || 0,
          completed_miles: Number(week.completed_miles) || 0,
          long_run_miles:
            Number(week.long_run_miles) > 0 ? Number(week.long_run_miles) : Number(longRun?.planned_miles) || 0,
          sessions: sessions.length,
          completed_sessions: sessions.filter((workout) => workout.status === "completed").length,
        };
      });

    return { weeks, today: chicagoToday() };
  });

export const listWorkouts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(
    z.object({
      type: z.string().max(32).optional(),
      status: z.string().max(32).optional(),
      search: z.string().max(80).optional(),
    }),
  )
  .handler(async ({ data, context }) => {
    const query = {};
    if (data.type && data.type !== "all") query.type = data.type;
    if (data.status && data.status !== "all") query.status = data.status;
    if (data.search && data.search.trim()) query.title = { $regex: data.search.trim() };

    const result = await context
      .getBase44()
      .entities.Workout.filter(query, { sort: "date", limit: 200 });

    return { workouts: asItems(result).map(pickRunFields), today: chicagoToday() };
  });

export const getGoals = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(async ({ context }) => {
    const result = await context.getBase44().entities.Goal.list({ sort: "due_date", limit: 100 });
    return { goals: asItems(result), today: chicagoToday() };
  });

/** Coach and admin edit training data; athletes are read-only. */
const canEditTraining = (user) =>
  user?.role === "admin" || (user?.access_role ?? user?.data?.access_role) === "coach";

export const syncMonday = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .handler(({ context }) => {
    if (!canEditTraining(context.user)) {
      return { ok: false, error: "Only a coach or an admin can sync the plan from monday." };
    }
    return syncMondayBoards(context.getBase44());
  });

/** Mark one workout complete: the monday status column first, then the local record. */
export const markWorkoutCompleted = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ workoutId: z.string().max(64) }))
  .handler(async ({ data, context }) => {
    if (!canEditTraining(context.user)) {
      return { ok: false, error: "Only a coach or an admin can mark a workout complete." };
    }

    const base44 = context.getBase44();
    const workout = await base44.entities.Workout.get(data.workoutId).catch(() => null);
    if (!workout) return { ok: false, error: "That workout is no longer available." };

    try {
      const { label } = await setMondayItemCompleted(workout.monday_item_id);
      await base44.entities.Workout.update(workout.id, { status: "completed" });
      return { ok: true, status: "completed", label };
    } catch (error) {
      return { ok: false, error: error?.message || "The monday update failed." };
    }
  });

/**
 * Conditions for the 05:00–07:00 Central window of each requested run.
 * Each station is fetched once for the whole window, the National Weather Service
 * backs up Open-Meteo, and every result is cached on the Workout record (and mirrored
 * to the monday "Weather snapshot" column), so a failed call still answers with data.
 */
export const runConditions = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ workoutIds: z.array(z.string().max(64)).max(24) }))
  .handler(async ({ data, context }) => {
    if (!data.workoutIds.length) return { results: [], today: chicagoToday() };

    const base44 = context.getBase44();
    const today = chicagoToday();

    const loaded = await Promise.all(
      data.workoutIds.map((id) => base44.entities.Workout.get(id).catch(() => null)),
    );
    const workouts = loaded.filter((workout) => workout?.date);

    const { results: fetched } = await fetchConditionsForTargets(
      workouts.map((workout) => ({ date: workout.date, location: resolveLocation(workout.location).key })),
      today,
    );

    const updates = [];
    const snapshots = [];
    const results = [];

    workouts.forEach((workout, index) => {
      const outcome = fetched[index];
      const cached = workout.conditions || null;
      const station = resolveLocation(workout.location);

      let status = outcome.status;
      let conditions = cached;
      let message = outcome.message;

      if (outcome.status === "live") {
        // Carry the last monday snapshot forward so the write throttle can read it.
        conditions = {
          ...outcome.conditions,
          snapshot_at: cached?.snapshot_at ?? null,
          snapshot_text: cached?.snapshot_text ?? null,
        };
        message = "";
      } else if (cached) {
        const stamp = cached.fetched_at || workout.conditions_updated_at || null;
        status = "cached";
        message = `Live weather is down (${outcome.message}). Showing the ${sourceLabel(
          cached.source,
        )} snapshot from ${asOfLabel(stamp)}, ${ageLabel(stamp)}.`;
      }

      results.push({
        workout_id: workout.id,
        date: workout.date,
        location: station.key,
        location_label: station.label,
        status,
        conditions,
        source: conditions?.source ?? null,
        source_label: conditions ? sourceLabel(conditions.source) : "",
        fetched_at: conditions?.fetched_at ?? workout.conditions_updated_at ?? null,
        message,
      });

      if (status === "live") {
        updates.push({ id: workout.id, conditions, conditions_updated_at: conditions.fetched_at });
        if (workout.monday_item_id) snapshots.push({ workout, conditions });
      }
    });

    if (snapshots.length) await pushWeatherSnapshots(snapshots);

    // Only the forecast cache: the caller already read these runs, so this write uses the
    // service role and athletes stay unable to edit training data.
    if (updates.length) await base44.asServiceRole.entities.Workout.bulkUpdate(updates);

    return { results, today };
  });