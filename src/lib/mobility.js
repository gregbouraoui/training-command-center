// Display-only helpers for the Mobility & Recovery dashboard section.
// Check-offs live in this browser's localStorage, keyed by ISO week. No records are written.

export const HABITS = [
  { key: "mobility", label: "Daily mobility, 10 min", target: 7 },
  // Target is derived from this week's planned run days.
  { key: "post_run_stretch", label: "Post-run stretch", target: null },
  { key: "foam_roll", label: "Foam roll", target: 3 },
  { key: "strength", label: "Strength and hip stability", target: 2 },
  { key: "sleep", label: "Sleep 8 h", target: 7 },
  { key: "hydration", label: "Hydration and electrolytes", target: 7 },
];

export const ROUTINES = [
  {
    key: "warmup",
    title: "Pre-run dynamic warm-up",
    duration: "~5 min",
    items: [
      "Leg swings, 10 per side, front and side",
      "Walking lunges, 10",
      "High knees, 30 s",
      "Butt kicks, 30 s",
      "Ankle circles, 10 per side",
    ],
  },
  {
    key: "static",
    title: "Post-run static stretch",
    duration: "~8 min · hold 30–45 s per side",
    items: ["Calf", "Hamstring", "Quad", "Hip-flexor lunge", "Figure-4 glute", "Pigeon"],
  },
  {
    key: "roll",
    title: "Foam rolling",
    duration: "~5 min · 60 s each",
    items: ["Calves", "Quads", "IT band, each side", "Glutes", "Upper back"],
  },
];

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (value) => String(value).padStart(2, "0");

/** "YYYY-MM-DD" as a local date, so the calendar never shifts by a timezone. */
export function parseIsoDate(iso) {
  const [year, month, day] = String(iso || "").split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
}

/** ISO week of a date, e.g. "2026-W52". */
export function isoWeekKey(date) {
  const day = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((day - yearStart) / 86400000 + 1) / 7);
  return `${day.getUTCFullYear()}-W${pad(week)}`;
}

/** Monday through Sunday of the week that contains `date`. */
export function weekDays(date) {
  if (!date) return [];
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
  const todayIso = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  return DAY_LETTERS.map((letter, index) => {
    const day = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
    const iso = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
    return {
      iso,
      letter,
      name: DAY_NAMES[index],
      month: day.getMonth(),
      day: day.getDate(),
      isToday: iso === todayIso,
    };
  });
}

export function weekRangeLabel(days) {
  if (!days.length) return "";
  const first = days[0];
  const last = days[days.length - 1];
  return `${MONTHS[first.month]} ${first.day} – ${MONTHS[last.month]} ${last.day}`;
}

const STORAGE_PREFIX = "mobility-habits:";

export function loadWeekChecks(weekKey) {
  if (!weekKey || typeof window === "undefined") return {};
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_PREFIX + weekKey) || "{}");
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveWeekChecks(weekKey, checks) {
  if (!weekKey || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_PREFIX + weekKey, JSON.stringify(checks));
  } catch {
    // Storage full or blocked: this week simply will not be remembered.
  }
}

/** One line for the top of the stretching card. */
export function recoveryTip(type) {
  if (type === "long_run") return "Long run today: 10-min post-run stretch + legs up 5 min";
  if (type === "rest") return "Rest day: 20-min mobility flow";
  return "Easy day: 10-min mobility";
}