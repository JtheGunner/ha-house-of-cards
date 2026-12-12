import { css, html, nothing, type TemplateResult } from "lit";
import { discoverFieldOptions, type FieldConfig, type FieldOption } from "../../../core/fields";
import {
  actionSelector,
  choiceSelector,
  filterSelector,
  HocBaseEditor,
  layoutSelector,
  linkSelector,
  linkSources,
  statusSelector,
  type FormSchemaItem,
} from "../../../core/editor";
import { editorLabel, t } from "../../../core/i18n";
import { listPlatforms, selectDevices } from "../../../core/presets";
import type { DevicesConfig } from "./card";
import "./columns";

/** Shared, so that the column list sees no change while the config holds no columns. */
const NO_COLUMNS: FieldConfig[] = [];

/** How the devices of an integration are narrowed down; only the form holds it. */
type Selection = "devices" | "filter";

export class DevicesEditor extends HocBaseEditor<DevicesConfig> {
  static override properties = {
    ...HocBaseEditor.properties,
    chosenSelection: { state: true },
    columnOpen: { state: true },
  };

  static override styles = css`
    ha-form[hidden] {
      display: none;
    }
  `;

  /** The switch while the config holds neither devices nor a filter. */
  declare chosenSelection: Selection | undefined;
  /** While a column is edited, its view replaces the other options. */
  declare columnOpen: boolean | undefined;

  protected override ruleListNames = ["status", "filter"];
  protected override linkNames = ["link"];
  protected override actionNames = ["tap_action", "hold_action"];
  protected override pairs: [string, string][] = [
    ["name", "device_title"],
    ["sort_by", "sort_order"],
    ["link", "shorten_names"],
    ["tap_action", "hold_action"],
  ];
  protected override labelNames = { name: "title" };
  protected override noneNames = ["platform"];
  protected override defaultChoices = { layout: "auto" };

  /** The same device twice would tie two entries together, so duplicates are dropped. */
  protected override valueChanged(event: CustomEvent<{ value: DevicesConfig }>): void {
    const { devices } = event.detail.value;
    if (Array.isArray(devices)) {
      event.detail.value = { ...event.detail.value, devices: [...new Set(devices)] };
    }
    super.valueChanged(event);
  }

  /** What the config does; without devices and rules, what was chosen last. */
  private selection(): Selection {
    if (this.config?.devices?.length) return "devices";
    if (this.config?.filter?.length) return "filter";
    return this.chosenSelection ?? "devices";
  }

  protected override finalizeFormData(data: Record<string, unknown>): void {
    data["selection"] = this.selection();
    data["filter_match"] ??= "all";
  }

  /** Switching drops the other way of selecting, so a config never holds both. */
  protected override finalizeConfig(config: Record<string, unknown>): void {
    const submitted = config["selection"] as Selection | undefined;
    delete config["selection"];
    const switched = submitted !== undefined && submitted !== this.selection();
    // Remembered on every change, so removing the last rule or device keeps the switch where it is.
    if (submitted) this.chosenSelection = submitted;
    if (switched && submitted === "filter") delete config["devices"];
    const dropsFilter = !config["platform"] || (switched && submitted === "devices");
    if (dropsFilter) delete config["filter"];
    if (dropsFilter || config["filter_match"] === "all") delete config["filter_match"];
  }

  private deviceIds(): string[] {
    const { hass, config } = this;
    if (!hass || !config) return [];
    return selectDevices(hass, config.devices, config.platform).map((device) => device.id);
  }

  private columnOptions(ids: string[]): FieldOption[] {
    const { hass } = this;
    if (!hass) return [];
    const options = new Map<string, FieldOption>();
    for (const id of ids) {
      for (const option of discoverFieldOptions(hass, id)) options.set(option.value, option);
    }
    return [...options.values()];
  }

  /** The device picker, or with an integration the switch and either the picker or the filter. */
  private selectionSchema(options: FieldOption[]): FormSchemaItem[] {
    const { hass, config } = this;
    const platform = config?.platform;
    const picker: FormSchemaItem = {
      name: "devices",
      selector: { device: { multiple: true, ...(platform ? { integration: platform } : {}) } },
    };
    if (!platform) return [picker];
    const toggle = choiceSelector(hass, "selection", ["devices", "filter"], "selection");
    if (this.selection() === "devices") return [toggle, picker];
    return [
      toggle,
      filterSelector(hass, options),
      choiceSelector(hass, "filter_match", ["all", "any"], "filter_match"),
    ];
  }

  private columnsChanged(event: CustomEvent<{ columns: FieldConfig[] }>): void {
    const config: Record<string, unknown> = { ...this.config };
    const { columns } = event.detail;
    if (columns.length > 0) config["columns"] = columns;
    else delete config["columns"];
    this.emitConfig(config);
  }

  /** The options above the column list; `schemaAfterColumns` holds the others. */
  protected schema(options = this.columnOptions(this.deviceIds())): FormSchemaItem[] {
    const { hass } = this;
    const platforms = hass ? listPlatforms(hass) : [];
    const platformOptions = [
      { value: "none", label: hass ? t(hass, "platform_none") : "none" },
      ...platforms,
    ];
    return [
      { name: "name", selector: { text: {} } },
      { name: "device_title", selector: { text: {} } },
      choiceSelector(hass, "titles", ["text", "icon", "icon_text"], "column_titles"),
      { name: "platform", selector: { select: { mode: "dropdown", options: platformOptions } } },
      ...this.selectionSchema(options),
    ];
  }

  private schemaAfterColumns(ids: string[], options: FieldOption[]): FormSchemaItem[] {
    const { hass, config } = this;
    const { hasDevicePage, attributeUrls } = linkSources(hass, ids);
    const hasPathNames =
      !!hass &&
      selectDevices(hass, config?.devices, config?.platform).some((d) => d.name.includes("/"));
    return [
      {
        name: "sort_by",
        selector: {
          select: {
            mode: "dropdown",
            custom_value: true,
            options: [
              { value: "name", label: hass ? editorLabel(hass, "name") : "Name" },
              ...options,
            ],
          },
        },
      },
      choiceSelector(hass, "order", ["asc", "desc"], "sort_order"),
      linkSelector(hass, hasDevicePage, attributeUrls),
      ...(hasPathNames || config?.shorten_names
        ? [{ name: "shorten_names", selector: { boolean: {} } }]
        : []),
      actionSelector(hass, "tap_action", config?.tap_action),
      actionSelector(hass, "hold_action", config?.hold_action),
      { name: "show_status", selector: { boolean: {} } },
      ...(config?.show_status ? [statusSelector(hass, options)] : []),
      layoutSelector(hass, ["auto", "table", "stacked"]),
      { name: "max_height", selector: { number: { min: 100, max: 2000, mode: "box" } } },
    ];
  }

  protected override render(): TemplateResult | typeof nothing {
    const { hass, config } = this;
    if (!hass || !config) return nothing;
    const ids = this.deviceIds();
    const options = this.columnOptions(ids);
    const hidden = this.columnOpen === true;
    return html`${this.renderForm(this.schema(options), hidden)}
      <hoc-columns-editor
        .hass=${hass}
        .columns=${Array.isArray(config.columns) ? config.columns : NO_COLUMNS}
        .options=${options}
        .deviceIds=${ids}
        @columns-changed=${this.columnsChanged}
        @column-view=${(event: CustomEvent<{ open: boolean }>) => {
          this.columnOpen = event.detail.open;
        }}
      ></hoc-columns-editor>
      ${this.renderForm(this.schemaAfterColumns(ids, options), hidden)}`;
  }
}
