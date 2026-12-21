import { sourceLabel } from "@/lib/weather-format";

const OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast";
const NWS_POINTS_URL = "https://api.weather.gov/points";
const NWS_USER_AGENT = "TrainingCommandCenter (greg.bouraoui@gmail.com)";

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
const MAX_ATTEMPTS = 2;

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
  return "Forecasts reach 16 days out, so conditions appear closer to the run.";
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

const CENTRAL_PARTS = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hour12: false,
});

/** The Central-time date and hour of an instant the provider stamped in its own zone. */
function centralParts(stamp) {
  const date = new Date(stamp);
  if (Number.isNaN(date.getTime())) return null;
  const parts = CENTRAL_PARTS.formatToParts(date);
  const get = (type) => parts.find((part) => part.type === type)?.value || "";
  const hour = String(Number(get("hour")) % 24).padStart(2, "0");
  return { date: `${get("year")}-${get("month")}-${get("day")}`, hour };
}

/** "10 to 15 mph" -> 15; "10 mph" -> 10. */
function parseMph(text) {
  const numbers = String(text ?? "").match(/\d+(?:\.\d+)?/g);
  if (!numbers) return null;
  return Math.max(...numbers.map(Number));
}

/** The National Weather Service has no feels-like, so use wind chill in the cold. */
function feelsLike(temperature, wind) {
  if (typeof temperature !== "number") return null;
  if (temperature > 50 || !wind || wind < 3) return temperature;
  const factor = Math.pow(wind, 0.16);
  return Math.round(35.74 + 0.6215 * temperature - 35.75 * factor + 0.4275 * temperature * factor);
}

async function getJson(url, provider, headers = {}, attempt = 0) {
  const response = await fetch(url, { headers: { Accept: "application/json", ...headers } });

  if (response.status === 429 && attempt < MAX_ATTEMPTS - 1) {
    await sleep(600 * 2 ** attempt);
    return getJson(url, provider, headers, attempt + 1);
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      `${provider} responded ${response.status}${detail ? `: ${detail.replace(/\s+/g, " ").slice(0, 120)}` : ""}`,
    );
  }

  return response.json();
}

/** One Open-Meteo request per station, covering every run date in the window. */
async function openMeteoWindow(station, startDate, endDate) {
  const params = new URLSearchParams({
    latitude: String(station.latitude),
    longitude: String(station.longitude),
    hourly: HOURLY_FIELDS.join(","),
    start_date: startDate,
    end_date: endDate,
    timezone: "America/Chicago",
    temperature_unit: "fahrenheit",
    wind_speed_unit: "mph",
    precipitation_unit: "inch",
  });

  const data = await getJson(`${OPEN_METEO_URL}?${params.toString()}`, "Open-Meteo");
  const hourly = data?.hourly;
  if (!hourly?.time?.length) throw new Error("Open-Meteo returned no hourly data");

  const byDate = new Map();
  hourly.time.forEach((stamp, index) => {
    const date = String(stamp).slice(0, 10);
    const hour = String(stamp).slice(11, 13);
    if (!WINDOW_HOURS.includes(hour)) return;
    if (!byDate.has(date)) byDate.set(date, []);
    byDate.get(date).push({
      time: `${hour}:00`,
      temperature: hourly.temperature_2m?.[index] ?? null,
      apparent: hourly.apparent_temperature?.[index] ?? null,
      wind: hourly.wind_speed_10m?.[index] ?? null,
      gusts: hourly.wind_gusts_10m?.[index] ?? null,
      precip: hourly.precipitation_probability?.[index] ?? null,
    });
  });

  if (!byDate.size) throw new Error("Open-Meteo returned no hours inside the 05:00-07:00 window");
  return byDate;
}

/** Same window from the National Weather Service: points lookup, then its hourly forecast. */
async function nwsWindow(station) {
  const headers = { "User-Agent": NWS_USER_AGENT, Accept: "application/geo+json" };

  const points = await getJson(
    `${NWS_POINTS_URL}/${station.latitude},${station.longitude}`,
    "National Weather Service",
    headers,
  );
  const forecastUrl = points?.properties?.forecastHourly;
  if (!forecastUrl) throw new Error("National Weather Service has no hourly forecast for this station");

  const data = await getJson(forecastUrl, "National Weather Service", headers);
  const periods = data?.properties?.periods ?? [];

  const byDate = new Map();
  for (const period of periods) {
    const parts = centralParts(period.startTime);
    if (!parts || !WINDOW_HOURS.includes(parts.hour)) continue;

    const temperature = period.temperatureUnit === "C" ? (period.temperature * 9) / 5 + 32 : period.temperature;
    const wind = parseMph(period.windSpeed);
    if (!byDate.has(parts.date)) byDate.set(parts.date, []);
    byDate.get(parts.date).push({
      time: `${parts.hour}:00`,
      temperature,
      apparent: feelsLike(temperature, wind),
      wind,
      gusts: parseMph(period.windGust) ?? wind,
      precip: period.probabilityOfPrecipitation?.value ?? null,
    });
  }

  if (!byDate.size) throw new Error("National Weather Service returned no hours inside the 05:00-07:00 window");
  return byDate;
}

function buildConditions(base, rows, source) {
  return {
    location: base.location,
    location_label: base.location_label,
    date: base.date,
    hourly: rows,
    summary: summarize(rows),
    source,
    source_label: sourceLabel(source),
    fetched_at: new Date().toISOString(),
  };
}

/**
 * Conditions for every requested run date, grouped so each station is fetched once
 * for the whole window. Open-Meteo answers first; if it fails (a 429, a limit, an
 * outage) the National Weather Service answers the same window.
 */
export async function fetchConditionsForTargets(targets, today = chicagoToday()) {
  const groups = new Map();
  for (const target of targets) {
    const station = resolveLocation(target.location);
    if (!groups.has(station.key)) groups.set(station.key, { station, dates: [] });
    if (target.date) groups.get(station.key).dates.push(target.date);
  }

  const forecasts = new Map();

  await Promise.all(
    [...groups.values()].map(async ({ station, dates }) => {
      const forecastDates = dates.filter((date) => isForecastable(date, today)).sort();
      if (!forecastDates.length) {
        forecasts.set(station.key, { byDate: new Map(), source: null });
        return;
      }

      const endDate = forecastDates[forecastDates.length - 1];

      try {
        forecasts.set(station.key, { byDate: await openMeteoWindow(station, today, endDate), source: "open-meteo" });
        return;
      } catch (openMeteoError) {
        try {
          forecasts.set(station.key, { byDate: await nwsWindow(station), source: "nws" });
          return;
        } catch (nwsError) {
          forecasts.set(station.key, {
            byDate: new Map(),
            source: null,
            error: new Error(`${openMeteoError.message}. ${nwsError.message}`),
          });
        }
      }
    }),
  );

  const results = targets.map((target) => {
    const station = resolveLocation(target.location);
    const base = { date: target.date, location: station.key, location_label: station.label };

    if (!isForecastable(target.date, today)) {
      return { ...base, status: "unavailable", message: forecastPendingMessage(target.date, today) };
    }

    const forecast = forecasts.get(station.key);
    const rows = forecast?.byDate?.get(target.date);
    if (rows?.length) {
      return { ...base, status: "live", conditions: buildConditions(base, rows, forecast.source) };
    }
    if (forecast?.error) return { ...base, status: "error", message: forecast.error.message };

    return {
      ...base,
      status: "unavailable",
      message: `${sourceLabel(forecast?.source)} has no hours for that date yet.`,
    };
  });

  return { today, results };
}