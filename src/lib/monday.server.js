import { secrets } from "base44:runtime";

const MONDAY_URL = "https://api.monday.com/v2";
const API_VERSION = "2024-10";

export const BOARD_IDS = {
  trainingWeeks: "18445060421",
  workouts: "18445060423",
  goals: "18445060429",
};

const ITEM_FIELDS = "id name column_values { id text type column { title } }";

const BOARDS_QUERY = `query ($ids: [ID!]) {
  boards(ids: $ids) {
    id
    name
    items_page(limit: 200) {
      cursor
      items { ${ITEM_FIELDS} }
    }
  }
}`;

const NEXT_PAGE_QUERY = `query ($cursor: String!) {
  next_items_page(limit: 200, cursor: $cursor) {
    cursor
    items { ${ITEM_FIELDS} }
  }
}`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** POST to the monday GraphQL API, retrying a 429 with exponential backoff. */
async function mondayRequest(token, query, variables, attempt = 0) {
  const response = await fetch(MONDAY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: token,
      "API-Version": API_VERSION,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (response.status === 429 && attempt < 3) {
    await sleep(700 * 2 ** attempt);
    return mondayRequest(token, query, variables, attempt + 1);
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `monday API responded ${response.status}${detail ? `: ${detail.replace(/\s+/g, " ").slice(0, 160)}` : ""}`,
    );
  }

  const payload = await response.json();
  if (payload?.errors?.length) throw new Error(payload.errors[0]?.message || "monday API returned an error");
  return payload?.data ?? {};
}

async function fetchBoardItems(token, boardId) {
  const data = await mondayRequest(token, BOARDS_QUERY, { ids: [boardId] });
  const board = data?.boards?.[0];
  if (!board) throw new Error(`Board ${boardId} was not found, or the token cannot read it`);

  const page = board.items_page ?? {};
  const items = [...(page.items ?? [])];
  let cursor = page.cursor;
  let guard = 0;

  while (cursor && guard < 10) {
    const next = await mondayRequest(token, NEXT_PAGE_QUERY, { cursor });
    const nextPage = next?.next_items_page ?? {};
    items.push(...(nextPage.items ?? []));
    cursor = nextPage.cursor;
    guard += 1;
  }

  return { boardName: board.name, items };
}

function columnMap(item) {
  const values = {};
  for (const column of item.column_values ?? []) {
    const text = String(column?.text ?? "").trim();
    if (!text) continue;
    const title = String(column?.column?.title ?? "").trim().toLowerCase();
    if (title) values[title] = text;
  }
  return values;
}

/** Exact column title first, then the first column whose title contains a keyword. */
function find(values, titles = [], keywords = [], skip = []) {
  for (const title of titles) {
    if (values[title]) return values[title];
  }
  for (const [key, value] of Object.entries(values)) {
    if (!value) continue;
    if (skip.some((word) => key.includes(word))) continue;
    if (keywords.some((word) => key.includes(word))) return value;
  }
  return "";
}

function toNumber(text) {
  const raw = String(text ?? "").trim();
  if (!raw || /^\d{4}-\d{2}-\d{2}/.test(raw)) return null;
  const match = raw.replace(/,/g, "").match(/-?\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
}

function toStrictNumber(text) {
  const raw = String(text ?? "").trim();
  return /^-?\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : null;
}

function toDate(text) {
  const match = String(text ?? "").match(/\d{4}-\d{2}-\d{2}/);
  return match ? match[0] : "";
}

function addDays(iso, days) {
  if (!iso) return "";
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** "Week 3" or "W3 Tue Easy run" -> 3 */
function weekNumberFromName(name) {
  const match = String(name ?? "").match(/^(?:week\s*|w)(\d{1,2})\b/i);
  return match ? Number(match[1]) : null;
}

const TYPE_MATCHERS = [
  ["long_run", ["long", "trail", "ultra", "moab"]],
  ["tempo", ["tempo", "threshold", "hill"]],
  ["intervals", ["interval", "speed", "vo2", "fartlek"]],
  ["recovery", ["recover", "shakeout"]],
  ["strength", ["lift", "strength", "gym", "core"]],
  ["cross_train", ["cross", "bike", "swim", "elliptical"]],
  ["rest", ["rest", "off day", "day off"]],
  ["easy_run", ["easy", "base", "aerobic", "run"]],
];

function normalizeType(text, title) {
  const haystack = `${text} ${title}`.toLowerCase();
  for (const [value, needles] of TYPE_MATCHERS) {
    if (needles.some((needle) => haystack.includes(needle))) return value;
  }
  return "easy_run";
}

function normalizeStatus(text) {
  const value = String(text ?? "").toLowerCase();
  if (/complet|done|finish/.test(value)) return "completed";
  if (/miss/.test(value)) return "missed";
  if (/skip/.test(value)) return "skipped";
  return "planned";
}

const PHASES = ["Base", "Cutback", "Build", "Peak", "Taper", "Race"];

function phaseFromText(text) {
  const value = String(text ?? "").toLowerCase();
  return PHASES.find((phase) => value.includes(phase.toLowerCase())) || "";
}

function normalizeGoalStatus(text) {
  const value = String(text ?? "").toLowerCase();
  if (/achiev|done|complete|met/.test(value)) return "achieved";
  if (/miss|fail/.test(value)) return "missed";
  if (/risk|behind/.test(value)) return "at_risk";
  return "on_track";
}

function weekForDate(date, weeks) {
  if (!date) return null;
  const match = weeks.find(
    (week) => week.start_date && week.end_date && week.start_date <= date && date <= week.end_date,
  );
  return match ? match.week_number : null;
}

/** Fill in the phase for weeks whose board has no phase column, from the volume curve. */
function derivePhases(weeks) {
  if (!weeks.length) return weeks;
  const sorted = [...weeks].sort((a, b) => a.week_number - b.week_number);
  const peak = sorted.reduce((best, week) => (week.planned_miles > best.planned_miles ? week : best), sorted[0]);
  const lastWeek = sorted[sorted.length - 1].week_number;
  let seenPeak = false;

  return sorted.map((week, index) => {
    if (week.phase) {
      if (week.phase === "Peak") seenPeak = true;
      return week;
    }
    const planned = Number(week.planned_miles) || 0;
    let phase;

    if (week.week_number === lastWeek) phase = "Race";
    else if (week === peak) {
      phase = "Peak";
      seenPeak = true;
    } else if (seenPeak) phase = planned >= peak.planned_miles * 0.7 ? "Build" : "Taper";
    else if (index > 0 && planned < (Number(sorted[index - 1].planned_miles) || 0) * 0.8) phase = "Cutback";
    else if (week.week_number <= 3) phase = "Base";
    else phase = "Build";

    return { ...week, phase };
  });
}

function mapWeek(item, index) {
  const values = columnMap(item);
  const weekNumber =
    weekNumberFromName(item.name) ??
    toNumber(find(values, ["week number"], ["week"], ["date", "start"])) ??
    index + 1;
  const start = toDate(find(values, ["week start"], ["week start", "start", "week of"]));
  const end = toDate(find(values, ["week end"], ["week end"])) || addDays(start, 6);

  return {
    monday_item_id: String(item.id),
    week_number: weekNumber,
    label: item.name || `Week ${weekNumber}`,
    phase: phaseFromText(find(values, ["phase", "block", "stage"])),
    start_date: start,
    end_date: end,
    planned_miles: toNumber(find(values, ["planned total (mi)"], ["planned total", "planned"], ["date"])) ?? 0,
    completed_miles: toNumber(find(values, ["actual total (mi)"], ["actual total", "actual"], ["date"])) ?? 0,
    long_run_miles: toNumber(find(values, ["long run sat (mi)"], ["long run"], ["date"])) ?? 0,
    back_to_back_miles: toNumber(find(values, ["back-to-back sun (mi)"], ["back-to-back", "back to back"], ["date"])) ?? 0,
    focus: find(values, ["focus"], ["focus", "objective", "purpose"]),
    notes: find(values, ["notes"], ["notes", "note", "comment"]),
  };
}

function mapWorkout(item, weeks) {
  const values = columnMap(item);
  const date = toDate(find(values, ["date"], ["date", "day"]));
  const notes = find(values, ["notes"], ["notes", "note"]);
  const typeText = find(values, ["type"], ["type", "session"]);
  // Only the title and an explicit location column decide the station — the notes
  // talk about Moab all block long, and that must not move a Chicago run to Utah.
  // The board has no Location column: every training run is Chicago, and only the
  // race itself (Type "Race") is run in Moab.
  const locationText = `${find(values, ["location"], ["location", "where", "place"])} ${item.name ?? ""}`.toLowerCase();
  const isRace = /race/i.test(`${typeText} ${item.name ?? ""}`);

  return {
    monday_item_id: String(item.id),
    title: item.name || "Workout",
    date,
    week_number: weekNumberFromName(item.name) ?? weekForDate(date, weeks),
    type: normalizeType(typeText, item.name),
    status: normalizeStatus(find(values, ["status"], ["status", "state"])),
    planned_miles:
      toNumber(find(values, ["planned distance (mi)"], ["planned distance", "planned"], ["date", "duration"])) ?? 0,
    completed_miles:
      toNumber(find(values, ["actual distance (mi)"], ["actual distance", "actual"], ["date", "duration"])) ?? 0,
    location: isRace || /moab|utah|slickrock/.test(locationText) ? "moab" : "chicago",
    terrain: find(values, ["surface"], ["surface", "terrain", "route"]),
    notes,
  };
}

function mapGoal(item) {
  const values = columnMap(item);
  const targetText = find(values, ["target value (text)"], ["target value", "target"], ["date"]);
  const currentText = find(values, ["current value (text)"], ["current value", "current"], ["date"]);

  return {
    monday_item_id: String(item.id),
    title: item.name || "Goal",
    description: "",
    category: find(values, ["category"], ["category", "area", "theme"]) || "General",
    target_text: targetText,
    target_value: toStrictNumber(targetText) ?? 0,
    current_value: toStrictNumber(currentText) ?? 0,
    progress: toNumber(find(values, ["progress"], ["progress"])) ?? 0,
    unit: find(values, ["unit"], ["unit"]),
    status: normalizeGoalStatus(find(values, ["status"], ["status", "state"])),
    due_date: toDate(find(values, ["target date (date)"], ["target date", "due", "deadline"])),
  };
}

async function upsertRecords(entity, records, label) {
  const existing = await entity.list({ limit: 500 });
  const rows = Array.isArray(existing) ? existing : (existing?.items ?? []);
  const byItemId = new Map();
  for (const row of rows) {
    if (row.monday_item_id) byItemId.set(String(row.monday_item_id), row);
  }

  const toCreate = [];
  let updated = 0;

  for (const record of records) {
    const match = byItemId.get(record.monday_item_id);
    if (match) {
      await entity.update(match.id, record);
      updated += 1;
    } else {
      toCreate.push(record);
    }
  }

  if (toCreate.length) await entity.bulkCreate(toCreate);
  return { board: label, created: toCreate.length, updated, total: records.length };
}

/**
 * Pull the three monday boards and upsert their items into TrainingWeek, Workout and Goal.
 * Existing rows are matched on monday_item_id, so a second sync updates instead of duplicating.
 */
export async function syncMondayBoards(base44) {
  const token = secrets.get("MONDAY_API_TOKEN");
  if (!token) {
    return {
      ok: false,
      error: "No monday.com API token yet. Add MONDAY_API_TOKEN in Settings → Secrets, then sync again.",
    };
  }

  try {
    const [weekBoard, workoutBoard, goalBoard] = await Promise.all([
      fetchBoardItems(token, BOARD_IDS.trainingWeeks),
      fetchBoardItems(token, BOARD_IDS.workouts),
      fetchBoardItems(token, BOARD_IDS.goals),
    ]);

    const weeks = derivePhases(weekBoard.items.map((item, index) => mapWeek(item, index)));
    const workouts = workoutBoard.items.map((item) => mapWorkout(item, weeks)).filter((row) => row.date);
    const goals = goalBoard.items.map(mapGoal);

    const results = [];
    results.push(await upsertRecords(base44.entities.TrainingWeek, weeks, weekBoard.boardName || "Training Plan"));
    results.push(await upsertRecords(base44.entities.Workout, workouts, workoutBoard.boardName || "Workouts"));
    results.push(await upsertRecords(base44.entities.Goal, goals, goalBoard.boardName || "Goals"));

    return {
      ok: true,
      synced_at: new Date().toISOString(),
      boards: results,
      totals: results.reduce(
        (sum, board) => ({ created: sum.created + board.created, updated: sum.updated + board.updated }),
        { created: 0, updated: 0 },
      ),
    };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "The monday.com sync failed. Check the token and board access, then try again.",
    };
  }
}

const BOARD_COLUMNS_QUERY = `query ($ids: [ID!]) {
  boards(ids: $ids) {
    columns { id title type settings_str }
  }
}`;

const CHANGE_COLUMN_VALUE = `mutation ($board: ID!, $item: ID!, $column: String!, $value: JSON!) {
  change_column_value(board_id: $board, item_id: $item, column_id: $column, value: $value) { id }
}`;

/** Label names a status column offers, in both the color and status settings shapes. */
function statusLabels(settingsStr) {
  try {
    const labels = JSON.parse(settingsStr || "{}")?.labels;
    if (Array.isArray(labels)) return labels.map((label) => label?.name).filter(Boolean);
    if (labels && typeof labels === "object") return Object.values(labels).filter((label) => typeof label === "string");
  } catch {
    // A column whose settings do not parse simply has no labels to choose from.
  }
  return [];
}

/**
 * Set the Workouts board's status column to its completed label for one item.
 * Only that column is written; everything else on the item is left alone.
 * Throws with a readable message when the board, column or label is missing.
 */
export async function setMondayItemCompleted(itemId) {
  const token = secrets.get("MONDAY_API_TOKEN");
  if (!token) {
    throw new Error("No monday.com API token yet. Add MONDAY_API_TOKEN in Settings → Secrets, then try again.");
  }
  if (!itemId) {
    throw new Error("This workout is not linked to a monday item, so there is no status to update.");
  }

  const data = await mondayRequest(token, BOARD_COLUMNS_QUERY, { ids: [BOARD_IDS.workouts] });
  const columns = data?.boards?.[0]?.columns ?? [];
  const column =
    columns.find((entry) => ["color", "status"].includes(String(entry.type)) && /status|state/i.test(entry.title || "")) ||
    columns.find((entry) => /status|state/i.test(entry.title || ""));

  if (!column) throw new Error("The Workouts board has no status column to update.");

  const labels = statusLabels(column.settings_str);
  const label = labels.find((name) => /complet|done|finish/i.test(name));
  if (!label) {
    throw new Error(
      `The "${column.title}" column on the Workouts board has no completed label${
        labels.length ? ` (it offers: ${labels.join(", ")})` : ""
      }. Add one there, then try again.`,
    );
  }

  await mondayRequest(token, CHANGE_COLUMN_VALUE, {
    board: BOARD_IDS.workouts,
    item: String(itemId),
    column: column.id,
    value: JSON.stringify({ label }),
  });

  return { label, column: column.title };
}

const CHANGE_SIMPLE_COLUMN_VALUE = `mutation ($board: ID!, $item: ID!, $column: String!, $value: String!) {
  change_simple_column_value(board_id: $board, item_id: $item, column_id: $column, value: $value) { id }
}`;

/** The Workouts board's "Weather snapshot" text column. */
export const WEATHER_SNAPSHOT_COLUMN = "text_mma81qbz";

/**
 * Write one line of weather text to a Workouts item's "Weather snapshot" column.
 * change_simple_column_value touches only the column it is given.
 */
export async function setMondayWeatherSnapshot(itemId, text) {
  const token = secrets.get("MONDAY_API_TOKEN");
  if (!token) throw new Error("No monday.com API token yet. Add MONDAY_API_TOKEN in Settings → Secrets.");
  if (!itemId || !text) return { ok: false };

  await mondayRequest(token, CHANGE_SIMPLE_COLUMN_VALUE, {
    board: BOARD_IDS.workouts,
    item: String(itemId),
    column: WEATHER_SNAPSHOT_COLUMN,
    value: text,
  });

  return { ok: true };
}