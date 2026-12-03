import { discoverFieldOptions, type FieldOption } from "../../../core/fields";
import {
  actionSelector,
  choiceSelector,
  fieldsSelectorFromOptions,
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

export class DevicesEditor extends HocBaseEditor<DevicesConfig> {
  protected override fieldListNames = ["columns"];
  protected override columnListNames = ["columns"];
  protected override ruleListNames = ["status"];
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

  protected schema(): FormSchemaItem[] {
    const { hass, config } = this;
    const ids = this.deviceIds();
    const options = this.columnOptions(ids);
    const { hasDevicePage, attributeUrls } = linkSources(hass, ids);
    const hasPathNames =
      !!hass &&
      selectDevices(hass, config?.devices, config?.platform).some((d) => d.name.includes("/"));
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
      {
        name: "devices",
        selector: {
          device: { multiple: true, ...(config?.platform ? { integration: config.platform } : {}) },
        },
      },
      fieldsSelectorFromOptions(hass, options, "columns", true),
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
}
