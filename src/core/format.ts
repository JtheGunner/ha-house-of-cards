export type TrendDirection = "up" | "down" | "flat";

export interface Trend {
  direction: TrendDirection;
  percent: number | null;
}

const FLAT_BAND_PERCENT = 1;

export function trend(value: number | null): Trend {
  if (value === null || !Number.isFinite(value)) return { direction: "flat", percent: null };
  if (Math.abs(value) <= FLAT_BAND_PERCENT) return { direction: "flat", percent: value };
  return { direction: value > 0 ? "up" : "down", percent: value };
}

const MISSING_STATES = new Set(["unknown", "unavailable", ""]);

/** True when a state carries no usable value (no entity, `unknown`, `unavailable`). */
export function isMissing(state: string | undefined): boolean {
  return state === undefined || MISSING_STATES.has(state);
}

export function parseNumber(state: string | undefined): number | null {
  if (state === undefined || state.trim() === "") return null;
  const value = Number(state);
  return Number.isFinite(value) ? value : null;
}

export function formatCount(state: string | undefined): string {
  const value = parseNumber(state);
  if (value === null) return "—";
  if (Math.abs(value) < 1000) return String(value);
  return `${Number((value / 1000).toFixed(1))}k`;
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 86400],
  ["month", 30 * 86400],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
];

export function relativeTime(iso: string, now: Date, language: string): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "—";
  const seconds = Math.round((then - now.getTime()) / 1000);
  const formatter = new Intl.RelativeTimeFormat(language, { numeric: "auto" });
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
  }
  return formatter.format(seconds, "second");
}

export type ColumnFormat =
  | { type: "number"; decimals?: number; grouping?: boolean; unit?: string }
  | { type: "text" }
  | { type: "date"; style?: "short" | "long" | "relative" };

const DATE_STYLES = ["short", "long", "relative"] as const;
const MAX_DECIMALS = 10;

/** Reads an untrusted `format` option; anything malformed gives `undefined`. */
export function parseColumnFormat(value: unknown): ColumnFormat | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  switch (raw.type) {
    case "text":
      return { type: "text" };
    case "date": {
      const style = DATE_STYLES.find((candidate) => candidate === raw.style);
      return { type: "date", style: style ?? "short" };
    }
    case "number": {
      const decimals =
        typeof raw.decimals === "number" && Number.isFinite(raw.decimals)
          ? Math.min(MAX_DECIMALS, Math.max(0, Math.round(raw.decimals)))
          : 0;
      const format: ColumnFormat = {
        type: "number",
        decimals,
        grouping: raw.grouping === true,
      };
      if (typeof raw.unit === "string" && raw.unit !== "") format.unit = raw.unit;
      return format;
    }
    default:
      return undefined;
  }
}

/** An ISO-8601 date or timestamp; `Date.parse` alone also accepts text such as "Release 1". */
const ISO_DATE =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

/** The formatted text, or `undefined` when the value does not fit the format. */
export function formatValue(
  format: ColumnFormat,
  raw: number | string,
  language: string,
  now?: Date,
): string | undefined {
  switch (format.type) {
    case "text":
      return String(raw);
    case "number": {
      const value = typeof raw === "number" ? raw : parseNumber(raw);
      if (value === null || !Number.isFinite(value)) return undefined;
      const decimals = format.decimals ?? 0;
      return new Intl.NumberFormat(language, {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
        useGrouping: format.grouping ?? false,
      }).format(value);
    }
    case "date": {
      if (typeof raw !== "string" || parseNumber(raw) !== null || !ISO_DATE.test(raw)) {
        return undefined;
      }
      const time = Date.parse(raw);
      if (Number.isNaN(time)) return undefined;
      switch (format.style ?? "short") {
        case "relative":
          return relativeTime(raw, now ?? new Date(), language);
        case "long":
          return new Intl.DateTimeFormat(language, {
            dateStyle: "long",
            timeStyle: "short",
          }).format(time);
        default:
          return new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(time);
      }
    }
  }
}

/** True for an absolute https URL; anything else (http, javascript:, relative) is rejected. */
export function isHttps(url: string | null | undefined): url is string {
  if (typeof url !== "string" || !url.startsWith("https://")) return false;
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}
