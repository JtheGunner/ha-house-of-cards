/** A column of a table as its form edits it: flat keys for the nested format and actions. */

import { choiceSelector, type FormSchemaItem } from "./editor";
import type { FieldConfig, FieldOption, FieldSpec } from "./fields";
import { DATE_STYLES, DEFAULT_SEPARATOR, type FormatConfig, type ValueKind } from "./format";
import { editorLabel, t, type LocaleKey } from "./i18n";
import type { HomeAssistant } from "./types";

export type ColumnForm = Record<string, unknown>;

type FormatType = "none" | NonNullable<FormatConfig["type"]>;
type FormatOption = Exclude<keyof FormatConfig, "type">;

const FORMAT_TYPES: FormatType[] = ["none", "number", "text", "date"];
/** The options each format type knows; `none` is a format without `type`. */
const FORMAT_OPTIONS: Record<FormatType, FormatOption[]> = {
  none: ["decimals", "grouping", "unit", "style"],
  number: ["decimals", "grouping", "abbreviate", "unit"],
  text: ["unit"],
  date: ["style"],
};
const ALL_FORMAT_OPTIONS: FormatOption[] = ["decimals", "abbreviate", "grouping", "unit", "style"];
/** Form keys that are stored under the same name. */
const PLAIN_NAMES = ["name", "icon", "color", "title_color", "align"] as const;
const ACTION_NAMES = ["tap_action", "hold_action"] as const;
const ACTION_CHOICES: [string, LocaleKey][] = [
  ["default", "action_default"],
  ["none", "action_none"],
  ["more-info", "action_more_info"],
  ["fire-dom-event", "action_fire_dom_event"],
];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isEmpty = (value: unknown): boolean => value === undefined || value === null || value === "";

const formatType = (value: unknown): FormatType =>
  FORMAT_TYPES.find((type) => type === value) ?? "none";

function setOrDelete(target: Record<string, unknown>, key: string, value: unknown): void {
  if (isEmpty(value)) delete target[key];
  else target[key] = value;
}

/** The thousands separator the language itself uses. */
function groupSign(language: string): string {
  const parts = new Intl.NumberFormat(language).formatToParts(1_000_000);
  return parts.find((part) => part.type === "group")?.value ?? "";
}

/** `grouping` as a text field shows it, with the default of the number format filled in. */
function shownSeparator(grouping: unknown, type: FormatType, language: string): unknown {
  if (grouping === true) return groupSign(language);
  if (grouping === false) return "";
  return grouping ?? (type === "number" ? DEFAULT_SEPARATOR : undefined);
}

function shownStyle(style: unknown, type: FormatType): unknown {
  if (style !== undefined) return style;
  if (type === "date") return "short";
  return type === "none" ? "none" : undefined;
}

export function columnToForm(entry: FieldConfig | undefined, language: string): ColumnForm {
  const column: Partial<FieldSpec> = typeof entry === "string" ? { key: entry } : (entry ?? {});
  const format: Record<string, unknown> = isRecord(column.format) ? column.format : {};
  const type = formatType(format["type"]);
  const form: ColumnForm = {
    key: column.attribute ? `${column.key}:${column.attribute}` : column.key,
    format_type: type,
    format_decimals: format["decimals"],
    format_abbreviate: format["abbreviate"] === true,
    format_grouping: shownSeparator(format["grouping"], type, language),
    format_unit: format["unit"],
    format_style: shownStyle(format["style"], type),
  };
  for (const name of PLAIN_NAMES) form[name] = column[name];
  for (const name of ACTION_NAMES) {
    const action: unknown = column[name];
    form[name] =
      isRecord(action) && typeof action["action"] === "string" ? action["action"] : "default";
  }
  return form;
}

/** The previous format with the changed format fields of the form applied. */
function formatFromForm(
  data: ColumnForm,
  previous: unknown,
  changed: (name: string) => boolean,
): Record<string, unknown> {
  const format: Record<string, unknown> = isRecord(previous) ? { ...previous } : {};
  const type = formatType(data["format_type"]);
  // Also drops a type only YAML knows: the card would ignore the changed options with it.
  if (type === "none") delete format["type"];
  else format["type"] = type;

  for (const option of ALL_FORMAT_OPTIONS) {
    if (!changed(`format_${option}`)) continue;
    const value = data[`format_${option}`];
    if (option === "abbreviate") setOrDelete(format, option, value === true || undefined);
    else if (option === "style") setOrDelete(format, option, value === "none" ? undefined : value);
    // Without the key a number gets the default separator, so "no separator" has to be stored.
    else if (option === "grouping" && type === "number") format[option] = value ?? "";
    else setOrDelete(format, option, value);
  }

  if (changed("format_type")) {
    for (const option of ALL_FORMAT_OPTIONS) {
      if (!FORMAT_OPTIONS[type].includes(option)) delete format[option];
    }
  }
  return format;
}

/**
 * The previous column with the changed fields of the form written into it. Everything else keeps its
 * exact form, including keys only YAML knows. The result may still lack a sensor, despite its type:
 * it then only holds what was chosen so far.
 */
export function mergeForm(
  data: ColumnForm,
  previous: FieldConfig | undefined,
  language: string,
): FieldConfig | undefined {
  const before = columnToForm(previous, language);
  const changed = (name: string): boolean => {
    // A cleared format dropdown means the same as `none`.
    const value = name === "format_type" ? formatType(data[name]) : data[name];
    return value !== before[name] && !(isEmpty(value) && isEmpty(before[name]));
  };
  if (!Object.keys(before).some(changed)) return previous;

  const column: Record<string, unknown> =
    typeof previous === "string" ? { key: previous } : { ...previous };
  if (changed("key")) {
    column["key"] = data["key"];
    delete column["attribute"];
  }
  for (const name of PLAIN_NAMES) {
    if (changed(name)) setOrDelete(column, name, data[name]);
  }
  for (const name of ACTION_NAMES) {
    if (!changed(name)) continue;
    const kind = data[name];
    const action = isEmpty(kind) || kind === "default" ? undefined : { action: kind };
    setOrDelete(column, name, action);
  }
  if (Object.keys(before).some((name) => name.startsWith("format_") && changed(name))) {
    const format = formatFromForm(data, column["format"], changed);
    setOrDelete(column, "format", Object.keys(format).length > 0 ? format : undefined);
  }
  return column as unknown as FieldConfig;
}

/** The column the form describes, or `undefined` while it has no sensor. */
export function columnFromForm(
  data: ColumnForm,
  previous: FieldConfig | undefined,
  language: string,
): FieldConfig | undefined {
  if (typeof data["key"] !== "string" || data["key"] === "") return undefined;
  return mergeForm(data, previous, language);
}

/** A collapsible group of fields whose values stay on the form's top level. */
function section(
  hass: HomeAssistant | undefined,
  name: string,
  expanded: boolean,
  schema: FormSchemaItem[],
): FormSchemaItem {
  const title = hass ? editorLabel(hass, name) : name;
  // A section has no `selector`: ha-form would render it as a selector and show nothing.
  return {
    name,
    type: "expandable",
    flatten: true,
    expanded,
    title,
    schema,
  } as unknown as FormSchemaItem;
}

/** The format fields that fit the chosen type, or else the detected one. */
function formatFields(
  hass: HomeAssistant | undefined,
  data: ColumnForm,
  detected: ValueKind | undefined,
): FormSchemaItem[] {
  const type = formatType(data["format_type"]);
  const kind = type === "none" ? detected : type;
  if (kind === "date") {
    const styles = type === "none" ? ["none", ...DATE_STYLES] : [...DATE_STYLES];
    return [choiceSelector(hass, "format_style", styles, "format_style")];
  }
  const unit: FormSchemaItem = { name: "format_unit", selector: { text: {} } };
  if (kind !== "number") return [unit];

  // Abbreviating belongs to the number format and replaces the separator.
  const canAbbreviate = type === "number";
  const abbreviating = canAbbreviate && data["format_abbreviate"] === true;
  return [
    { name: "format_decimals", selector: { number: { min: 0, max: 10, step: 1, mode: "box" } } },
    ...(canAbbreviate ? [{ name: "format_abbreviate", selector: { boolean: {} } }] : []),
    ...(abbreviating ? [] : [{ name: "format_grouping", selector: { text: {} } }]),
    unit,
  ];
}

export function columnSchema(
  hass: HomeAssistant | undefined,
  options: FieldOption[],
  data: ColumnForm,
  detected: ValueKind | undefined,
): FormSchemaItem[] {
  const actions = {
    select: {
      mode: "dropdown",
      options: ACTION_CHOICES.map(([value, key]) => ({
        value,
        label: hass ? t(hass, key) : value,
      })),
    },
  };
  return [
    section(hass, "section_general", true, [
      {
        name: "key",
        required: true,
        selector: { select: { mode: "dropdown", custom_value: true, options } },
      },
      { name: "name", selector: { text: {} } },
    ]),
    section(hass, "section_appearance", false, [
      { name: "icon", selector: { icon: {} } },
      { name: "color", selector: { ui_color: {} } },
      { name: "title_color", selector: { ui_color: {} } },
      choiceSelector(hass, "align", ["left", "center", "right"], "align"),
    ]),
    section(hass, "section_format", true, [
      choiceSelector(hass, "format_type", FORMAT_TYPES, "format_type"),
      ...formatFields(hass, data, detected),
    ]),
    section(
      hass,
      "section_behaviour",
      false,
      ACTION_NAMES.map((name) => ({ name, selector: actions })),
    ),
  ];
}
