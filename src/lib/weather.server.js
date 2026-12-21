const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

export const LOCATIONS = {
  chicago: { key: "chicago", label: "Chicago, IL", latitude: 41.85003, longitude: -87.65005 },
  moab: { key: "moab", label: "Moab, UT", latitude: 38.57332, longitude: -109.54984 },
};

const HOURLY_FIELDS = [
  "temperature_2m",
  "apparent_temperature",
  "wind_speed_10m",
  "wind_gusts_10m",
  "precipitation_probability",
];

// The run window is always read in Central time, whichever station supplies the forecast.
const WINDOW_HOURS = ["05", "06", "07"];
const FORECAST_DAYS = 15;
const MAX_ATTEMPTS = 3;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function chicagoToday(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function daysBetween(fromISO, toISO) {
  const from = Date.parse(`${fromISO}T00:00:00Z`);
  const to = Date.parse(`${toISO}T00:00:00Z`);
  if (Number.isNaN(from) || Number.isNaN(to)) return Number.NaN;
  return Math.round((to - from) / 86400000);
}

export function resolveLocation(value) {
  const text = String(value ?? "").toLowerCase();
  return text.includes("moab") || text.includes("utah") ? LOCATIONS.moab : LOCATIONS.chicago;
}

export function isForecastable(dateISO, today = chicagoToday()) {
  const offset = daysBetween(today, dateISO);
  return Number.isFinite(offset) && offset >= 0 && offset <= FORECAST_DAYS;
}

export function forecastPendingMessage(dateISO, today = chicagoToday()) {
  const offset = daysBetween(today, dateISO);
  if (Number.isFinite(offset) && offset < 0) return "This run is in the past, so there is no forecast for it.";
  return "Open-Meteo forecasts reach 16 days out, so conditions appear closer to the run.";
}

async function getJson(url, attempt = 0) {
  const response = await fetch(url, { headers: { Accept: "application/json" } });

  if (response.status === 429 && attempt < MAX_ATTEMPTS - 1) {
    await sleep(800 * 2 ** attempt);
    return getJson(url, attempt + 1);
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `Open-Meteo responded ${response.status}${detail ? `: ${detail.replace(/\s+/g, " ").slice(0, 140)}` : ""}`,
    );
  }

  return response.json();
}

function summarize(rows) {
  const average = (key) => {
    const values = rows.map((row) => row[key]).filter((value) => typeof value === "number");
    return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : 0;
  };
  const peak = (key) => {
    const values = rows.map((row) => row[key]).filter((value) => typeof value === "number");
    return values.length ? Math.max(...values) : 0;
  };

  return {
    temperature: Math.round(average("temperature")),
    apparent: Math.round(average("apparent")),
    wind: Math.round(peak("wind")),
    gusts: Math.round(peak("gusts")),
    precip: Math.round(peak("precip")),
  };
}

/**
 * Hourly conditions between 05:00 and 07:00 America/Chicago for one run date and station.
 * Throws on a non-200 answer; a 429 is retried with exponential backoff.
 */
export async function fetchRunConditions({ date, location }) {
  const station = resolveLocation(location);
  const params = new URLSearchParams({
    latitude: String(station.latitude),
    longitude: String(station.longitude),
    hourly: HOURLY_FIELDS.join(","),
    start_date: date,
    end_date: date,
    timezone: "America/Chicago",
    temperature_unit: "fahrenheit",
    wind_speed_unit: "mph",
    precipitation_unit: "inch",
  });

  const data = await getJson(`${FORECAST_URL}?${params.toString()}`);
  const hourly = data?.hourly;
  if (!hourly?.time?.length) throw new Error("Open-Meteo returned no hourly data for this date");

  const rows = [];
  hourly.time.forEach((stamp, index) => {
    const hour = String(stamp).slice(11, 13);
    if (!WINDOW_HOURS.includes(hour)) return;
    rows.push({
      time: String(stamp).slice(11, 16),
      temperature: hourly.temperature_2m?.[index] ?? null,
      apparent: hourly.apparent_temperature?.[index] ?? null,
      wind: hourly.wind_speed_10m?.[index] ?? null,
      gusts: hourly.wind_gusts_10m?.[index] ?? null,
      precip: hourly.precipitation_probability?.[index] ?? null,
    });
  });

  if (!rows.length) throw new Error("No hours returned inside the 05:00–07:00 window");

  return {
    location: station.key,
    location_label: station.label,
    date,
    hourly: rows,
    summary: summarize(rows),
    fetched_at: new Date().toISOString(),
  };
}