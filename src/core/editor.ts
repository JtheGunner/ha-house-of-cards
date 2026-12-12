import { html, LitElement, nothing, type TemplateResult } from "lit";
import type { CardAction } from "./actions";
import type { BaseConfig } from "./base-card";
import { editorLabel, t, type LocaleKey } from "./i18n";
import { isHttps } from "./format";
import { STATUS_OPERATORS, STATUS_STATES } from "./status";
import {
  discoverFieldOptions,
  fieldId,
  parseField,
  type FieldConfig,
  type FieldOption,
} from "./fields";
import type { HomeAssistant } from "./types";

export interface FormSchemaItem {
  name: string;
  selector: Record<string, unknown>;
  required?: boolean;
  /** A `grid` lays its `schema` out side by side, an `expandable` puts it into a section. */
  type?: "grid" | "expandable";
  schema?: FormSchemaItem[];
  /** The values of a section stay on the level of the form instead of under its `name`. */
  flatten?: boolean;
  expanded?: boolean;
  title?: string;
}

/** Puts the second option of each pair next to the first in one row, when both are in the schema. */
export function groupPairs(schema: FormSchemaItem[], pairs: [string, string][]): FormSchemaItem[] {
  const result: FormSchemaItem[] = [];
  for (let index = 0; index < schema.length; index++) {
    const item = schema[index] as FormSchemaItem;
    const next = schema[index + 1];
    if (next && pairs.some(([first, second]) => item.name === first && next.name === second)) {
      // A grid has no `selector`: ha-form would render it as a selector and show nothing.
      result.push({ name: "", type: "grid", schema: [item, next] } as unknown as FormSchemaItem);
      index++;
    } else {
      result.push(item);
    }
  }
  return result;
}

export function deviceSelector(integration: string, name = "device"): FormSchemaItem {
  return { name, selector: { device: { integration } } };
}

/** A dropdown whose values are labelled `<prefix>_<value>` in the Home Assistant language. */
export function choiceSelector(
  hass: HomeAssistant | undefined,
  prefix: string,
  values: string[],
  name: string,
): FormSchemaItem {
  const options = values.map((value) => ({
    value,
    label: hass ? t(hass, `${prefix}_${value}` as LocaleKey) : value,
  }));
  return { name, selector: { select: { mode: "dropdown", options } } };
}

export function layoutSelector(
  hass: HomeAssistant | undefined,
  options: string[],
  name = "layout",
): FormSchemaItem {
  return choiceSelector(hass, "layout", options, name);
}

const FORMAT_TYPES = ["none", "number", "text", "date"];
const DATE_STYLES = ["short", "long", "relative"];
/** The form keys of a format, by the format type they belong to. */
const FORMAT_FORM_KEYS: Record<string, string[]> = {
  number: ["decimals", "grouping", "unit"],
  date: ["style"],
};
const COLUMN_ACTION_NAMES = ["tap_action", "hold_action"];

export function fieldsSelectorFromOptions(
  hass: HomeAssistant | undefined,
  options: FieldOption[],
  name = "fields",
  withAlign = false,
): FormSchemaItem {
  const label = (key: string) => (hass ? editorLabel(hass, key) : key);
  const alignOptions = ["left", "center", "right"].map((value) => ({
    value,
    label: hass ? t(hass, `align_${value}` as LocaleKey) : value,
  }));
  const choice = (prefix: string, values: string[], fieldName: string) =>
    choiceSelector(hass, prefix, values, fieldName).selector;
  const actionKinds: [string, LocaleKey][] = [
    ["default", "action_default"],
    ["none", "action_none"],
    ["more-info", "action_more_info"],
    ["fire-dom-event", "action_fire_dom_event"],
  ];
  const actionChoice = {
    select: {
      mode: "dropdown",
      options: actionKinds.map(([value, key]) => ({ value, label: hass ? t(hass, key) : value })),
    },
  };
  return {
    name,
    selector: {
      object: {
        multiple: true,
        label_field: "key",
        fields: {
          key: {
            label: label("sensor"),
            required: true,
            selector: { select: { mode: "dropdown", custom_value: true, options } },
          },
          name: { label: label("name"), selector: { text: {} } },
          icon: { label: label("icon"), selector: { icon: {} } },
          color: { label: label("color"), selector: { ui_color: {} } },
          ...(withAlign
            ? {
                title_color: { label: label("title_color"), selector: { ui_color: {} } },
                align: {
                  label: label("align"),
                  selector: { select: { mode: "dropdown", options: alignOptions } },
                },
                format_type: {
                  label: label("format_type"),
                  selector: choice("format_type", FORMAT_TYPES, "format_type"),
                },
                format_decimals: {
                  label: label("format_decimals"),
                  selector: { number: { min: 0, max: 10, step: 1, mode: "box" } },
                },
                format_grouping: { label: label("format_grouping"), selector: { boolean: {} } },
                format_unit: { label: label("format_unit"), selector: { text: {} } },
                format_style: {
                  label: label("format_style"),
                  selector: choice("format_style", DATE_STYLES, "format_style"),
                },
                tap_action: { label: label("tap_action"), selector: actionChoice },
                hold_action: { label: label("hold_action"), selector: actionChoice },
              }
            : {}),
        },
      },
    },
  };
}

export function fieldsSelector(
  hass: HomeAssistant | undefined,
  deviceId: string | undefined,
  name = "fields",
): FormSchemaItem {
  const options = hass && deviceId ? discoverFieldOptions(hass, deviceId) : [];
  return fieldsSelectorFromOptions(hass, options, name);
}

/** The link sources of some devices: whether any has a page, and the attributes that hold an https URL. */
export function linkSources(
  hass: HomeAssistant | undefined,
  deviceIds: string[],
): { hasDevicePage: boolean; attributeUrls: FieldOption[] } {
  if (!hass) return { hasDevicePage: false, attributeUrls: [] };
  const hasDevicePage = deviceIds.some((id) => isHttps(hass.devices[id]?.configuration_url));
  const urls = new Map<string, FieldOption>();
  for (const id of deviceIds) {
    for (const option of discoverFieldOptions(hass, id)) {
      const [key, attribute] = option.value.split(":");
      if (!key || !attribute || urls.has(option.value)) continue;
      const holdsUrl = Object.values(hass.entities).some((entry) => {
        if (entry.device_id !== id || (entry.translation_key || entry.entity_id) !== key) {
          return false;
        }
        const value = hass.states[entry.entity_id]?.attributes[attribute];
        return typeof value === "string" && isHttps(value);
      });
      if (holdsUrl) urls.set(option.value, option);
    }
  }
  return { hasDevicePage, attributeUrls: [...urls.values()] };
}

/** The badge in the title: one sensor or attribute and an optional colour. */
export function badgeSelector(
  hass: HomeAssistant | undefined,
  options: FieldOption[],
): FormSchemaItem {
  const label = (key: string) => (hass ? editorLabel(hass, key) : key);
  return {
    name: "badge",
    selector: {
      object: {
        label_field: "key",
        fields: {
          key: {
            label: label("sensor"),
            required: true,
            selector: { select: { mode: "dropdown", options } },
          },
          color: { label: label("color"), selector: { ui_color: {} } },
        },
      },
    },
  };
}

/** What the title links to: nothing, the device page or a URL held in an attribute. */
export function linkSelector(
  hass: HomeAssistant | undefined,
  hasDevicePage: boolean,
  attributeUrls: FieldOption[],
): FormSchemaItem {
  const text = (key: LocaleKey) => (hass ? t(hass, key) : key);
  const options = [
    { value: "none", label: text("link_none") },
    ...(hasDevicePage ? [{ value: "device", label: text("link_device") }] : []),
    ...attributeUrls,
  ];
  return { name: "link", selector: { select: { mode: "dropdown", options } } };
}

/**
 * The kind of a tap or hold action as a dropdown. `fire-dom-event` is configured in YAML, so it is
 * only listed while the action already is one.
 */
export function actionSelector(
  hass: HomeAssistant | undefined,
  name: string,
  current: CardAction | undefined,
): FormSchemaItem {
  const kinds: [string, LocaleKey][] = [
    ["none", "action_none"],
    ["more-info", "action_more_info"],
    ...(current?.action === "fire-dom-event"
      ? ([["fire-dom-event", "action_fire_dom_event"]] as [string, LocaleKey][])
      : []),
  ];
  const options = kinds.map(([value, key]) => ({ value, label: hass ? t(hass, key) : value }));
  return { name, selector: { select: { mode: "dropdown", options } } };
}

/** The form fields of one condition: a sensor, a comparison and a value. */
function conditionFields(
  hass: HomeAssistant | undefined,
  options: FieldOption[],
): Record<string, unknown> {
  const label = (key: string) => (hass ? editorLabel(hass, key) : key);
  return {
    field: {
      label: label("field"),
      required: true,
      selector: { select: { mode: "dropdown", custom_value: true, options } },
    },
    operator: {
      label: label("operator"),
      selector: {
        select: {
          mode: "dropdown",
          options: STATUS_OPERATORS.map((value) => ({ value, label: value })),
        },
      },
    },
    value: { label: label("value"), selector: { text: {} } },
  };
}

/** A list of rules, edited as objects like the field lists. */
function rulesSelector(name: string, fields: Record<string, unknown>): FormSchemaItem {
  return { name, selector: { object: { multiple: true, label_field: "field", fields } } };
}

/** Rules of a card's status: a condition and the status it stands for. */
export function statusSelector(
  hass: HomeAssistant | undefined,
  options: FieldOption[],
): FormSchemaItem {
  const states = STATUS_STATES.map((value) => ({
    value,
    label: hass ? t(hass, `state_${value}` as LocaleKey) : value,
  }));
  return rulesSelector("status", {
    ...conditionFields(hass, options),
    state: {
      label: hass ? editorLabel(hass, "state") : "state",
      required: true,
      selector: { select: { mode: "dropdown", options: states } },
    },
  });
}

/** Conditions a device has to match to be listed. */
export function filterSelector(
  hass: HomeAssistant | undefined,
  options: FieldOption[],
): FormSchemaItem {
  return rulesSelector("filter", conditionFields(hass, options));
}

function toFormEntry(item: FieldConfig): Record<string, unknown> {
  if (typeof item === "string") return { key: item };
  const { attribute, ...rest } = item;
  return attribute ? { ...rest, key: `${item.key}:${attribute}` } : { ...rest };
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

/** A column as the entry form shows it: the nested format and actions become flat keys. */
function flattenColumn(entry: Record<string, unknown>): Record<string, unknown> {
  const { format, tap_action, hold_action, ...rest } = entry;
  const flat: Record<string, unknown> = { ...rest };
  const formatObject = isRecord(format) ? format : undefined;
  flat["format_type"] = typeof formatObject?.["type"] === "string" ? formatObject["type"] : "none";
  for (const key of FORMAT_FORM_KEYS[flat["format_type"] as string] ?? []) {
    if (formatObject?.[key] !== undefined) flat[`format_${key}`] = formatObject[key];
  }
  for (const [name, action] of [
    ["tap_action", tap_action],
    ["hold_action", hold_action],
  ] as const) {
    flat[name] =
      isRecord(action) && typeof action["action"] === "string" ? action["action"] : "default";
  }
  return flat;
}

/**
 * A column as the config stores it. An action or format the user did not change keeps the object
 * of the previous column, so keys only YAML knows (such as `browser_mod`) survive.
 */
function nestColumn(entry: unknown, previous: unknown): unknown {
  if (!isRecord(entry)) return entry;
  const before = isRecord(previous) ? previous : {};
  const nested: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(entry)) {
    if (!key.startsWith("format_") && !COLUMN_ACTION_NAMES.includes(key)) nested[key] = value;
  }
  const type = entry["format_type"];
  const ownKeys = typeof type === "string" ? FORMAT_FORM_KEYS[type] : undefined;
  if (typeof type === "string" && type !== "none") {
    const previousFormat = isRecord(before["format"]) ? before["format"] : undefined;
    const format: Record<string, unknown> =
      previousFormat?.["type"] === type ? { ...previousFormat } : { type };
    for (const key of ownKeys ?? []) {
      const value = entry[`format_${key}`];
      if (value === undefined || value === null || value === "") delete format[key];
      else format[key] = value;
    }
    nested["format"] = format;
  }
  for (const name of COLUMN_ACTION_NAMES) {
    const chosen = entry[name];
    const previousAction = before[name];
    if (typeof chosen !== "string" || chosen === "default") continue;
    nested[name] =
      isRecord(previousAction) && previousAction["action"] === chosen
        ? previousAction
        : { action: chosen };
  }
  return nested;
}

/** The identity of a column, `sensor` or `sensor:attribute`, from the config or from the form. */
function columnIdentity(entry: unknown): string | undefined {
  if (typeof entry === "string") return fieldId(parseField(entry));
  if (!isRecord(entry) || typeof entry["key"] !== "string") return undefined;
  const { key, attribute } = entry;
  return fieldId(
    parseField({ key, ...(typeof attribute === "string" ? { attribute } : {}) } as FieldConfig),
  );
}

/**
 * The previous column of each submitted one. A column is matched by identity (the nth occurrence
 * for a repeated one), so a deleted or moved column never takes over the details of another.
 * Only when no identity matches and the list kept its length, as when the sensor of a column was
 * changed in place, the column at the same position counts as its previous one.
 */
function matchPreviousColumns(submitted: unknown[], previous: unknown[]): unknown[] {
  const previousByIdentity = new Map<string, number[]>();
  previous.forEach((entry, index) => {
    const identity = columnIdentity(entry);
    if (identity !== undefined)
      previousByIdentity.set(identity, [...(previousByIdentity.get(identity) ?? []), index]);
  });
  const seen = new Map<string, number>();
  const matched = submitted.map((entry) => {
    const identity = columnIdentity(entry);
    if (identity === undefined) return undefined;
    const occurrence = seen.get(identity) ?? 0;
    seen.set(identity, occurrence + 1);
    return previousByIdentity.get(identity)?.[occurrence];
  });
  const claimed = new Set(matched.filter((index): index is number => index !== undefined));
  return matched.map((index, position) => {
    if (index !== undefined) return previous[index];
    const sameLength = submitted.length === previous.length;
    return sameLength && !claimed.has(position) ? previous[position] : undefined;
  });
}

function nestColumns(submitted: unknown, previous: unknown): unknown[] {
  const entries = Array.isArray(submitted) ? submitted : [];
  const before = matchPreviousColumns(entries, Array.isArray(previous) ? previous : []);
  return entries.map((entry, index) => nestColumn(entry, before[index]));
}

function cleanEntries(value: unknown, requiredKey: string): Record<string, unknown>[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (typeof entry !== "object" || entry === null) return [];
    const kept = Object.fromEntries(
      Object.entries(entry).filter(([, v]) => v !== undefined && v !== null && v !== ""),
    );
    return typeof kept[requiredKey] === "string" ? [kept] : [];
  });
}

export abstract class HocBaseEditor<C extends BaseConfig> extends LitElement {
  static override properties = {
    hass: { attribute: false },
    config: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare config: C | undefined;

  setConfig(config: C): void {
    this.config = config;
  }

  /** Names of options that hold a list of fields; they are edited as objects and dropped when empty. */
  protected fieldListNames: string[] = [];

  /** Field lists whose entries also edit a format and tap and hold actions (flat keys in the form). */
  protected columnListNames: string[] = [];

  /** Names of options that hold rules; entries without a `field` are dropped. */
  protected ruleListNames: string[] = [];

  /** Names of link options shown as a dropdown; `none` is stored as no value. */
  protected linkNames: string[] = [];

  /** Names of tap and hold actions; the form edits their kind, the config keeps the whole object. */
  protected actionNames: string[] = [];

  /** Names of dropdowns with a `none` entry that is stored as no value. */
  protected noneNames: string[] = [];
  /** Dropdowns that show a value while the option is unset; choosing that value stores nothing. */
  protected defaultChoices: Record<string, string> = {};
  /** Options shown side by side: the second sits right of the first when both are present. */
  protected pairs: [string, string][] = [];
  /** Switches that are on while the option is unset, so the form shows what the card does. */
  protected onByDefaultNames: string[] = [];

  /** Names of options that hold one field (a string or an object with a `key`). */
  protected singleFieldNames: string[] = [];

  /** Fields a list option shows while it is empty; `undefined` leaves it empty. */
  protected defaultFields?(name: string): FieldConfig[] | undefined;

  /** Lets an editor adjust the config before it is sent, for example to drop options that no longer apply. */
  protected finalizeConfig(config: Record<string, unknown>): void {
    void config;
  }

  /** Lets an editor add form values that the config does not hold. */
  protected finalizeFormData(data: Record<string, unknown>): void {
    void data;
  }

  protected abstract schema(): FormSchemaItem[];

  private formData(): Record<string, unknown> {
    const data: Record<string, unknown> = { ...(this.config as object) };
    for (const name of this.fieldListNames) {
      const list = data[name];
      if (Array.isArray(list) && list.length > 0) {
        data[name] = (list as FieldConfig[]).map(toFormEntry);
      } else {
        const defaults = this.defaultFields?.(name);
        if (defaults?.length) data[name] = defaults.map(toFormEntry);
      }
      if (this.columnListNames.includes(name) && Array.isArray(data[name])) {
        data[name] = (data[name] as Record<string, unknown>[]).map(flattenColumn);
      }
    }
    for (const name of this.singleFieldNames) {
      const single = data[name];
      if (typeof single === "string" || (typeof single === "object" && single !== null)) {
        data[name] = toFormEntry(single as FieldConfig);
      }
    }
    for (const name of this.linkNames) {
      if (data[name] === true) data[name] = "device";
      else if (data[name] === undefined || data[name] === false) data[name] = "none";
    }
    for (const name of this.actionNames) {
      const action = data[name] as CardAction | undefined;
      data[name] = typeof action?.action === "string" ? action.action : "none";
    }
    for (const name of this.noneNames) data[name] ??= "none";
    for (const [name, value] of Object.entries(this.defaultChoices)) data[name] ??= value;
    for (const name of this.onByDefaultNames) data[name] ??= true;
    this.finalizeFormData(data);
    return data;
  }

  /** Labels that differ from the shared one, as `option name` to `label name`. */
  protected labelNames: Record<string, string> = {};

  protected computeLabel = (item: FormSchemaItem): string =>
    this.hass ? editorLabel(this.hass, this.labelNames[item.name] ?? item.name) : item.name;

  protected valueChanged(event: CustomEvent<{ value: C }>): void {
    event.stopPropagation();
    const previous = this.config as Record<string, unknown>;
    const config = { ...this.config, ...event.detail.value } as Record<string, unknown>;
    for (const name of this.fieldListNames) {
      if (!(name in config)) continue;
      const submitted = this.columnListNames.includes(name)
        ? nestColumns(config[name], previous[name])
        : config[name];
      const entries = cleanEntries(submitted, "key");
      const wasEmpty = !Array.isArray(previous[name]) || previous[name].length === 0;
      const shown = wasEmpty ? (this.defaultFields?.(name) ?? []).map(toFormEntry) : [];
      const untouched = shown.length > 0 && JSON.stringify(entries) === JSON.stringify(shown);
      if (entries.length > 0 && !untouched) config[name] = entries;
      else delete config[name];
    }
    for (const name of this.singleFieldNames) {
      if (!(name in config)) continue;
      const [entry] = cleanEntries([config[name]], "key");
      if (entry) config[name] = entry;
      else delete config[name];
    }
    for (const name of this.linkNames) {
      if (config[name] === "none" || config[name] === false) delete config[name];
    }
    for (const name of this.noneNames) if (config[name] === "none") delete config[name];
    for (const [name, value] of Object.entries(this.defaultChoices)) {
      if (config[name] === value) delete config[name];
    }
    for (const name of this.actionNames) {
      const chosen = config[name];
      if (typeof chosen !== "string") continue;
      const before = previous[name] as CardAction | undefined;
      if (chosen === "none") delete config[name];
      else config[name] = before?.action === chosen ? before : { action: chosen };
    }
    for (const name of this.ruleListNames) {
      if (!(name in config)) continue;
      const entries = cleanEntries(config[name], "field");
      if (entries.length > 0) config[name] = entries;
      else delete config[name];
    }
    this.finalizeConfig(config);
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected override render(): TemplateResult | typeof nothing {
    if (!this.hass || !this.config) return nothing;
    return html`<ha-form
      .hass=${this.hass}
      .data=${this.formData()}
      .schema=${groupPairs(this.schema(), this.pairs)}
      .computeLabel=${this.computeLabel}
      @value-changed=${this.valueChanged}
    ></ha-form>`;
  }
}
