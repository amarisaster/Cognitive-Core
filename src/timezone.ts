/**
 * DST-aware IANA timezone helper for CogCor temporal awareness.
 *
 * Configure via `TIMEZONE` in wrangler.toml `[vars]` (any valid IANA timezone,
 * e.g. "America/New_York", "Europe/London", "Asia/Manila"). Defaults to
 * "Asia/Manila" for backwards compatibility.
 */

export const DEFAULT_TIMEZONE = "Asia/Manila";

export interface TemporalContext {
  timestamp: string;
  date: string;
  time: string;
  timezone: string;
  day_of_week: string;
  hour_24: number;
  is_work_hours: boolean;
  is_late_night: boolean;
}

/**
 * Validate and normalize an IANA timezone string, falling back to
 * DEFAULT_TIMEZONE when unset or invalid.
 */
export function resolveTimezone(configured?: string | null): string {
  const candidate = (configured ?? "").trim();
  if (!candidate) return DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: candidate }).format(new Date(0));
    return candidate;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

/**
 * Build the temporal awareness payload for `get_time`, `wake`, `/api/time`,
 * and `/api/wake` using DST-aware IANA timezone conversion.
 */
export function getTemporalContext(
  now: Date = new Date(),
  configuredTimezone?: string | null
): TemporalContext {
  const timezone = resolveTimezone(configuredTimezone);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const get = (type: Intl.DateTimeFormatPartTypes): string =>
    parts.find((p) => p.type === type)?.value ?? "";

  const year = get("year");
  const month = get("month");
  const day = get("day");
  const hourStr = get("hour");
  const minute = get("minute");
  const second = get("second");
  const weekday = get("weekday");
  const hour24 = Number.parseInt(hourStr, 10) % 24;

  return {
    timestamp: now.toISOString(),
    date: `${year}-${month}-${day}`,
    time: `${String(hour24).padStart(2, "0")}:${minute}:${second}`,
    timezone,
    day_of_week: weekday,
    hour_24: hour24,
    is_work_hours: hour24 >= 9 && hour24 < 17,
    is_late_night: hour24 >= 23 || hour24 < 6,
  };
}
