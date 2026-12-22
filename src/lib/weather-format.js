// Client-safe labels for weather results: which provider answered, and how old the data is.

const SOURCE_LABELS = {
  "open-meteo": "Open-Meteo",
  nws: "National Weather Service",
};

export const sourceLabel = (source) => SOURCE_LABELS[source] || "Weather";

const SHORT_LABELS = {
  "open-meteo": "Open-Meteo",
  nws: "NWS",
};

/** "NWS" or "Open-Meteo" for a compact source tag. */
export const sourceShort = (source) => SHORT_LABELS[source] || "Weather";

/** "05:00" -> "5 AM". */
export function hourLabel(value) {
  const hour = Number(String(value || "").slice(0, 2));
  if (!Number.isFinite(hour)) return String(value || "");
  const suffix = hour < 12 ? "AM" : "PM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display} ${suffix}`;
}

/** "4:58 PM CT" for the instant a forecast was fetched. */
export function asOfLabel(iso) {
  const date = new Date(iso || "");
  if (Number.isNaN(date.getTime())) return "";
  const time = date.toLocaleTimeString("en-US", {
    timeZone: "America/Chicago",
    hour: "numeric",
    minute: "2-digit",
  });
  return `${time} CT`;
}

/** "just now", "35m old", "4h old", "2d old". */
export function ageLabel(iso, now = Date.now()) {
  const time = Date.parse(iso || "");
  if (Number.isNaN(time)) return "";
  const minutes = Math.max(0, Math.round((now - time) / 60000));
  if (minutes < 2) return "just now";
  if (minutes < 60) return `${minutes}m old`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours}h old`;
  return `${Math.round(hours / 24)}d old`;
}

/** One line for the monday "Weather snapshot" column. */
export function snapshotText(conditions) {
  const summary = conditions?.summary;
  if (!summary) return "";
  const asOf = asOfLabel(conditions.fetched_at);
  return `${Math.round(summary.temperature)}°F, feels ${Math.round(summary.apparent)}°F, wind ${Math.round(
    summary.wind,
  )} mph, gusts ${Math.round(summary.gusts)}, ${Math.round(summary.precip)}% precip, as of ${asOf} (${sourceLabel(
    conditions.source,
  )})`;
}