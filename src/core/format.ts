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

export type DateStyle = "short" | "long" | "relative";

/** A column's `format` as written in the config. */
export interface FormatConfig {
  type?: "number" | "text" | "date";
  decimals?: number;
  grouping?: boolean | string;
  abbreviate?: boolean;
  unit?: string;
  style?: DateStyle;
}

/** A parsed `format`; `auto` is a format without `type`: the value stays as it is, adjusted. */
export type ColumnFormat =
  | {
      type: "number";
      decimals?: number;
      grouping: boolean | string;
      abbreviate?: true;
      unit?: string;
    }
  | { type: "text"; unit?: string }
  | { type: "date"; style: DateStyle }
  | {
      type: "auto";
      decimals?: number;
      grouping?: boolean | string;
      unit?: string;
      style?: DateStyle;
    };

export type ValueKind = "number" | "text" | "date";

export const DEFAULT_SEPARATOR = "'";

export const DATE_STYLES = ["short", "long", "relative"] as const;
const MAX_DECIMALS = 10;
/** Enough fraction digits to write a number without rounding it. */
const UNROUNDED_DIGITS = 20;

function parseDecimals(value: unknown): number | undefined {
  if (typeof value !== "number" || !Number.isFinite(value)) return undefined;
  return Math.min(MAX_DECIMALS, Math.max(0, Math.round(value)));
}

/** An empty separator means the same as `false`: no grouping. */
function parseGrouping(value: unknown): boolean | string | undefined {
  if (value === "") return false;
  return typeof value === "boolean" || typeof value === "string" ? value : undefined;
}

/** Reads an untrusted `format` option; anything malformed gives `undefined`. */
export function parseColumnFormat(value: unknown): ColumnFormat | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const raw = value as Record<string, unknown>;
  const decimals = parseDecimals(raw.decimals);
  const grouping = parseGrouping(raw.grouping);
  const unit = typeof raw.unit === "string" && raw.unit !== "" ? raw.unit : undefined;
  const style = DATE_STYLES.find((candidate) => candidate === raw.style);
  switch (raw.type) {
    case "text":
      return { type: "text", ...(unit && { unit }) };
    case "date":
      return { type: "date", style: style ?? "short" };
    case "number": {
      const abbreviate = raw.abbreviate === true;
      // An abbreviated number has its own rounding, so it gets no default.
      const fixed = decimals ?? (abbreviate ? undefined : 0);
      return {
        type: "number",
        ...(fixed !== undefined && { decimals: fixed }),
        grouping: grouping ?? DEFAULT_SEPARATOR,
        ...(abbreviate && { abbreviate }),
        ...(unit && { unit }),
      };
    }
    case undefined: {
      const adjustments = {
        ...(decimals !== undefined && { decimals }),
        ...(grouping !== undefined && { grouping }),
        ...(unit && { unit }),
        ...(style && { style }),
      };
      return Object.keys(adjustments).length > 0 ? { type: "auto", ...adjustments } : undefined;
    }
    default:
      return undefined;
  }
}

/** An ISO-8601 date or timestamp; `Date.parse` alone also accepts text such as "Release 1". */
const ISO_DATE =
  /^\d{4}-\d{2}-\d{2}(?:[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?$/;

function finiteNumber(raw: number | string): number | null {
  const value = typeof raw === "number" ? raw : parseNumber(raw);
  return value !== null && Number.isFinite(value) ? value : null;
}

/** What a value is, as far as formatting is concerned. */
export function valueKind(raw: number | string): ValueKind {
  if (typeof raw === "number" || parseNumber(raw) !== null) return "number";
  return ISO_DATE.test(raw) && !Number.isNaN(Date.parse(raw)) ? "date" : "text";
}

/** `grouping`: a separator text, `true` for the language's own, `false` for none. */
function writeNumber(
  value: number,
  language: string,
  minimumFractionDigits: number,
  maximumFractionDigits: number,
  grouping: boolean | string,
): string {
  const formatter = new Intl.NumberFormat(language, {
    minimumFractionDigits,
    maximumFractionDigits,
    useGrouping: grouping !== false,
  });
  if (typeof grouping !== "string") return formatter.format(value);
  return formatter
    .formatToParts(value)
    .map((part) => (part.type === "group" ? grouping : part.value))
    .join("");
}

function formatNumber(
  format: Extract<ColumnFormat, { type: "number" }>,
  value: number,
  language: string,
): string {
  const { decimals, grouping, abbreviate } = format;
  if (abbreviate && Math.abs(value) >= 1000) {
    return `${writeNumber(value / 1000, language, decimals ?? 0, decimals ?? 1, false)}k`;
  }
  return writeNumber(value, language, decimals ?? 0, decimals ?? UNROUNDED_DIGITS, grouping);
}

function formatDate(
  raw: number | string,
  style: DateStyle,
  language: string,
  now?: Date,
): string | undefined {
  if (typeof raw !== "string" || valueKind(raw) !== "date") return undefined;
  switch (style) {
    case "relative":
      return relativeTime(raw, now ?? new Date(), language);
    case "long":
      return new Intl.DateTimeFormat(language, {
        dateStyle: "long",
        timeStyle: "short",
      }).format(Date.parse(raw));
    default:
      return new Intl.DateTimeFormat(language, { dateStyle: "medium" }).format(Date.parse(raw));
  }
}

/** A format without `type`: only the values it has an option for are rewritten. */
function formatAdjusted(
  format: Extract<ColumnFormat, { type: "auto" }>,
  raw: number | string,
  language: string,
  now?: Date,
): string | undefined {
  const value = finiteNumber(raw);
  if (value === null) {
    return format.style && formatDate(raw, format.style, language, now);
  }
  const { decimals, grouping } = format;
  if (decimals === undefined && grouping === undefined) return undefined;
  return writeNumber(
    value,
    language,
    decimals ?? 0,
    decimals ?? UNROUNDED_DIGITS,
    grouping ?? false,
  );
}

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
      const value = finiteNumber(raw);
      return value === null ? undefined : formatNumber(format, value, language);
    }
    case "date":
      return formatDate(raw, format.style, language, now);
    case "auto":
      return formatAdjusted(format, raw, language, now);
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
