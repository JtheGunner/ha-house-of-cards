import type { CardAction } from "./actions";
import {
  formatCount,
  formatValue,
  isMissing,
  parseColumnFormat,
  parseNumber,
  trend,
  valueKind,
  type ColumnFormat,
  type FormatConfig,
  type Trend,
  type ValueKind,
} from "./format";
import { t, type LocaleKey } from "./i18n";
import { resolveDeviceEntities, type ResolvedEntities } from "./resolver";
import type { HassEntityState, HomeAssistant } from "./types";

/** One value to show: a sensor, or one attribute of a sensor (`key:attribute`). */
export interface FieldSpec {
  key: string;
  attribute?: string;
  name?: string;
  icon?: string;
  color?: string;
  /** Key of another sensor whose percentage is shown as a trend arrow. */
  trend?: string;
  /** Text alignment in tables. Without it numbers align right and text left. */
  align?: "left" | "center" | "right";
  /** Colour of the column title in tables: a colour name or any CSS colour. */
  title_color?: string;
  /**
   * How the value is written: a number (decimals, grouping, abbreviation, unit), plain text (unit)
   * or a date style. Without `type` the value stays as it is, adjusted by the options given.
   */
  format?: FormatConfig;
  /** Action when a cell of this column is tapped. */
  tap_action?: CardAction;
  /** Action when a cell of this column is held. */
  hold_action?: CardAction;
}

export type FieldConfig = string | FieldSpec;
export type Tone = "success" | "failure" | "pending";

export interface FieldView {
  id: string;
  label: string;
  /** The Home Assistant entity name (without the device name), as shown in column titles and the editor. */
  entityLabel: string;
  value: string;
  unit?: string;
  color: string;
  icon?: string;
  /** The number when the value is numeric, otherwise the text; used for sorting. */
  raw: number | string;
  stateObj: HassEntityState;
  attribute?: string;
  tone?: Tone;
  trend?: Trend;
  /** True when a `text` format was applied, so the value is shown as plain text. */
  textual?: boolean;
}

const KNOWN_LABELS: Record<string, LocaleKey> = {
  stars: "stars",
  forks: "forks",
  open_issues: "issues",
  open_pull_requests: "pull_requests",
  commits_this_month: "commits_this_month",
  commits_vs_last_month: "vs_last_month",
  ci_state: "ci",
  latest_release: "release",
  days_since_last_commit: "days_since_commit",
  days_since_last_release: "days_since_release",
  unique_visitors_14d: "visitors",
  views_14d: "views",
  actions_last_result: "workflow",
  actions_runs_today: "runs_today",
  total_downloads: "downloads",
  contributions_this_month: "contributions",
  current_streak: "current_streak",
  longest_streak: "longest_streak",
  top_language: "top_language",
  issues_open: "issues_open",
  issues_overdue: "issues_overdue",
  issues_critical_open: "issues_critical_open",
  issues_created_7d: "issues_created_7d",
  issues_resolved_7d: "issues_resolved_7d",
};

const PALETTE = ["blue", "purple", "teal", "orange", "pink", "green", "indigo", "amber"];
export const TONE_COLORS: Record<Tone, string> = {
  success: "var(--success-color, var(--green-color))",
  failure: "var(--error-color, var(--red-color))",
  pending: "var(--warning-color, var(--amber-color))",
};
const INTERNAL_ATTRIBUTES = new Set([
  "friendly_name",
  "unit_of_measurement",
  "device_class",
  "icon",
  "state_class",
  "entity_picture",
  "supported_features",
  "attribution",
  "options",
  "restored",
  "editable",
]);

export function parseField(item: FieldConfig): FieldSpec {
  if (typeof item !== "string") {
    if (item.attribute === undefined && item.key.includes(":")) {
      const [key = "", ...rest] = item.key.split(":");
      return { ...item, key, attribute: rest.join(":") };
    }
    return item;
  }
  const [key = "", ...rest] = item.split(":");
  return rest.length > 0 ? { key, attribute: rest.join(":") } : { key };
}

export function fieldId(spec: FieldSpec): string {
  return spec.attribute ? `${spec.key}:${spec.attribute}` : spec.key;
}

export function humanize(key: string): string {
  const text = key.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function hash(text: string): number {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}

function paletteColor(name: string): string {
  return `var(--${name}-color)`;
}

/** A colour name such as `purple` becomes its theme variable; anything else is used as given. */
export function colorValue(color: string): string {
  return /^[a-z-]+$/.test(color) ? paletteColor(color) : color;
}

/** A stable palette colour for any text, so the same name always gets the same colour. */
export function paletteColorFor(text: string): string {
  return paletteColor(PALETTE[hash(text) % PALETTE.length] ?? "blue");
}

function resolveColor(spec: FieldSpec, tone: Tone | undefined): string {
  if (spec.color) {
    return /^[a-z-]+$/.test(spec.color) ? paletteColor(spec.color) : spec.color;
  }
  if (tone) return TONE_COLORS[tone];
  return paletteColorFor(spec.key);
}

function baseLabel(
  hass: Pick<HomeAssistant, "locale">,
  key: string,
  stateObj: HassEntityState,
  deviceName: string | undefined,
): string {
  const known = KNOWN_LABELS[key];
  if (known) return t(hass, known);
  const friendly = stateObj.attributes["friendly_name"];
  if (typeof friendly === "string" && friendly.trim() !== "") {
    const stripped =
      deviceName && friendly.startsWith(`${deviceName} `)
        ? friendly.slice(deviceName.length + 1)
        : friendly;
    return stripped.trim() || humanize(key);
  }
  return humanize(key);
}

/**
 * The name Home Assistant shows for the entity, minus the device name. Unlike `baseLabel` it never
 * swaps a known key for a short text, so it matches what the user sees in their language.
 */
function entityName(
  hass: Pick<HomeAssistant, "locale">,
  key: string,
  stateObj: HassEntityState,
  deviceName: string | undefined,
): string {
  const friendly = stateObj.attributes["friendly_name"];
  if (typeof friendly === "string" && friendly.trim() !== "") {
    const stripped =
      deviceName && friendly.startsWith(`${deviceName} `)
        ? friendly.slice(deviceName.length + 1)
        : friendly;
    if (stripped.trim() !== "") return stripped.trim();
  }
  return baseLabel(hass, key, stateObj, deviceName);
}

function toneOf(key: string, state: string): Tone | undefined {
  if (state === "success") return "success";
  if (state === "failure" || state === "error") return "failure";
  if (state === "pending" || state === "queued") return "pending";
  if (key.startsWith("has_") && state === "on") return "failure";
  const value = parseNumber(state);
  if (value === null) return undefined;
  if (/(overdue|critical|failing|stale)/.test(key)) return value > 0 ? "failure" : undefined;
  if (/(_vs_|trend)/.test(key)) {
    if (value > 1) return "success";
    if (value < -1) return "failure";
  }
  return undefined;
}

function formatAttribute(raw: unknown): string | undefined {
  if (typeof raw === "number")
    return Math.abs(raw) >= 1000 ? formatCount(String(raw)) : String(raw);
  if (typeof raw === "string") return raw.trim() === "" ? undefined : raw;
  if (typeof raw === "boolean") return raw ? "✓" : "–";
  if (Array.isArray(raw)) return String(raw.length);
  return undefined;
}

function formatEntity(
  hass: HomeAssistant,
  stateObj: HassEntityState,
): { value: string; unit?: string } {
  const unitRaw = stateObj.attributes["unit_of_measurement"];
  const unit = typeof unitRaw === "string" && unitRaw !== "" ? unitRaw : undefined;
  const numeric = parseNumber(stateObj.state);
  if (numeric !== null) {
    return unit
      ? { value: String(numeric), unit }
      : { value: Math.abs(numeric) >= 1000 ? formatCount(stateObj.state) : String(numeric) };
  }
  return { value: hass.formatEntityState?.(stateObj) ?? stateObj.state };
}

/** The unit a format puts on a value: none on a date, and none on a value that does not fit. */
function unitOverride(
  format: ColumnFormat,
  raw: number | string,
  fits: boolean,
): string | undefined {
  if (format.type === "date") return undefined;
  // An unchanged value takes the unit even when its text stays as it was.
  const applies = format.type === "auto" ? valueKind(raw) !== "date" : fits;
  return applies ? format.unit : undefined;
}

export function buildFieldViews(
  hass: HomeAssistant,
  entities: ResolvedEntities,
  specs: FieldSpec[],
  deviceName?: string,
): FieldView[] {
  return specs.flatMap((spec): FieldView[] => {
    const stateObj = entities[spec.key];
    if (!stateObj || isMissing(stateObj.state)) return [];

    let formatted: { value: string; unit?: string };
    let raw: number | string;
    if (spec.attribute) {
      const rawAttribute = stateObj.attributes[spec.attribute];
      const value = formatAttribute(rawAttribute);
      if (value === undefined) return [];
      formatted = { value };
      raw = typeof rawAttribute === "number" ? rawAttribute : value;
    } else {
      formatted = formatEntity(hass, stateObj);
      raw = parseNumber(stateObj.state) ?? stateObj.state;
    }

    const format = parseColumnFormat(spec.format);
    const formattedText = format ? formatValue(format, raw, hass.locale.language) : undefined;
    if (formattedText !== undefined) formatted = { ...formatted, value: formattedText };
    const unit = format && unitOverride(format, raw, formattedText !== undefined);
    if (unit) formatted = { ...formatted, unit };

    const tone = spec.attribute ? undefined : toneOf(spec.key, stateObj.state);
    const label =
      spec.name ??
      (spec.attribute
        ? `${baseLabel(hass, spec.key, stateObj, deviceName)} › ${humanize(spec.attribute)}`
        : baseLabel(hass, spec.key, stateObj, deviceName));
    const entityLabel =
      spec.name ??
      (spec.attribute
        ? `${entityName(hass, spec.key, stateObj, deviceName)} › ${humanize(spec.attribute)}`
        : entityName(hass, spec.key, stateObj, deviceName));
    const trendState = spec.trend ? entities[spec.trend]?.state : undefined;

    const view: FieldView = {
      id: fieldId(spec),
      label,
      entityLabel,
      ...formatted,
      raw,
      color: resolveColor(spec, tone),
      stateObj,
    };
    if (spec.icon) view.icon = spec.icon;
    if (format?.type === "text" && formattedText !== undefined) view.textual = true;
    if (spec.attribute) view.attribute = spec.attribute;
    if (tone) view.tone = tone;
    if (trendState !== undefined) view.trend = trend(parseNumber(trendState));
    return [view];
  });
}

/** The card accent: failure beats pending beats success; none without a tone. */
export function accentColor(views: FieldView[]): string | undefined {
  for (const tone of ["failure", "pending", "success"] as const) {
    if (views.some((view) => view.tone === tone)) return TONE_COLORS[tone];
  }
  return undefined;
}

export interface FieldOption {
  value: string;
  label: string;
}

/** Every sensor of a device plus its scalar attributes, for the editor's field picker. */
export function discoverFieldOptions(hass: HomeAssistant, deviceId: string): FieldOption[] {
  const deviceName = hass.devices[deviceId]?.name ?? undefined;
  const options: FieldOption[] = [];
  const seen = new Set<string>();
  for (const entry of Object.values(hass.entities)) {
    if (entry.device_id !== deviceId) continue;
    const stateObj = hass.states[entry.entity_id];
    if (!stateObj) continue;
    const key = entry.translation_key || entry.entity_id;
    if (seen.has(key)) continue;
    seen.add(key);
    const label = entityName(hass, key, stateObj, deviceName);
    options.push({ value: key, label });
    for (const [name, raw] of Object.entries(stateObj.attributes)) {
      if (INTERNAL_ATTRIBUTES.has(name) || formatAttribute(raw) === undefined) continue;
      if (Array.isArray(raw)) continue;
      options.push({ value: `${key}:${name}`, label: `${label} › ${humanize(name)}` });
    }
  }
  return options.sort((a, b) => {
    const left = a.value.split(":")[0] ?? "";
    const right = b.value.split(":")[0] ?? "";
    return left === right ? a.value.localeCompare(b.value) : left.localeCompare(right);
  });
}

/** The type of a value as the card renders it, or `undefined` for one it has nothing to show for. */
function renderedKind(raw: unknown): ValueKind | undefined {
  if (typeof raw === "number") return "number";
  if (typeof raw === "string") return isMissing(raw.trim()) ? undefined : valueKind(raw);
  if (typeof raw === "boolean") return "text";
  // An array is shown as its length; anything else is not shown.
  return Array.isArray(raw) ? "number" : undefined;
}

/** What a sensor without a value says about its own type. */
function declaredKind({ attributes }: HassEntityState): ValueKind | undefined {
  const deviceClass = attributes["device_class"];
  if (deviceClass === "timestamp" || deviceClass === "date") return "date";
  return attributes["unit_of_measurement"] || attributes["state_class"] ? "number" : undefined;
}

/**
 * The data type of a column: that of the first device with a value. Without any value a state
 * takes what its sensor declares, while an attribute stays unknown.
 */
export function detectColumnKind(
  hass: HomeAssistant,
  deviceIds: string[],
  key: string,
  attribute?: string,
): ValueKind | undefined {
  const withoutValue: HassEntityState[] = [];
  for (const deviceId of deviceIds) {
    const stateObj = resolveDeviceEntities(hass, deviceId)[key];
    if (!stateObj) continue;
    const raw = attribute ? stateObj.attributes[attribute] : stateObj.state;
    const kind = renderedKind(raw);
    if (kind) return kind;
    withoutValue.push(stateObj);
  }
  return attribute ? undefined : withoutValue.map(declaredKind).find(Boolean);
}
