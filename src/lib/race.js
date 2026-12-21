export const RACE = {
  name: "Moab 50",
  date: "2027-02-27",
  dateLabel: "Feb 27, 2027",
  location: "Moab, Utah",
  distance: "50 miles",
  startTime: "2027-02-27T06:00:00-07:00",
};

export const PLAN_WEEKS = 10;

/** Whole days left before the start line, never negative. */
export function daysUntilRace(now = new Date()) {
  const diff = new Date(RACE.startTime).getTime() - now.getTime();
  return Math.max(0, Math.ceil(diff / 86400000));
}

/** Local calendar day as YYYY-MM-DD (run dates are plain days, not instants). */
export function isoDate(date = new Date()) {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 10);
}

export function parseRunDate(iso) {
  if (!iso) return null;
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatRunDate(iso, { weekday = false, year = false } = {}) {
  const date = parseRunDate(iso);
  if (!date) return "";
  return date.toLocaleDateString("en-US", {
    timeZone: "UTC",
    weekday: weekday ? "short" : undefined,
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
  });
}

export function miles(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return "0";
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}