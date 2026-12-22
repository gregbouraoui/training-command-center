// Frontend fueling guidance for a run, from its planned miles, type and forecast feels-like.
// General guidance only, not medical advice.

const FUEL_PACE = { tempo: 9.5, intervals: 9.5 };
const DEFAULT_PACE = 11;
const FUEL_TYPES = ["long_run", "easy_run", "recovery", "tempo", "intervals"];

export const FUEL_NOTE = "Fueling = general guidance, not medical advice";

const range = (from, to) => `${from}–${to}`;

/**
 * Returns { minutes, detail } for a run, or null for strength, rest, cross-training
 * and anything without planned miles.
 */
export function fuelPlan({ plannedMiles, type, feelsLike } = {}) {
  if (!FUEL_TYPES.includes(type)) return null;

  const miles = Number(plannedMiles) || 0;
  if (miles <= 0) return null;

  const minutes = Math.round(miles * (FUEL_PACE[type] ?? DEFAULT_PACE));
  const temperature = typeof feelsLike === "number" && Number.isFinite(feelsLike) ? feelsLike : null;
  const hot = temperature !== null && temperature > 75;
  const cold = temperature !== null && temperature < 32;

  if (minutes < 60) {
    return { minutes, detail: hot ? "Water only · electrolytes optional" : "Water only" };
  }

  const long = minutes > 90;
  const carbs = long ? [60, 90] : [30, 45];
  const sodium = long ? [500, 800] : [300, 500];
  const fluid = long ? [500, 750] : [400, 600];

  if (hot) {
    sodium[0] += 200;
    sodium[1] += 200;
    fluid[0] += 150;
    fluid[1] += 150;
  }

  const parts = [
    `${range(...carbs)} g carbs/hr`,
    `${range(...sodium)} mg sodium/hr`,
    `${range(...fluid)} ml fluid/hr`,
  ];
  if (cold) parts.push("insulated bottle");

  return { minutes, detail: parts.join(" · ") };
}