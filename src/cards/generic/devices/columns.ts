/** The columns of the devices card in its editor: a sortable list and a view per column. */

import { css, html, LitElement, nothing, type PropertyValues, type TemplateResult } from "lit";
import {
  columnFromForm,
  columnSchema,
  columnToForm,
  mergeForm,
  type ColumnForm,
} from "../../../core/column-form";
import type { FormSchemaItem } from "../../../core/editor";
import {
  detectColumnKind,
  parseField,
  type FieldConfig,
  type FieldOption,
} from "../../../core/fields";
import type { ValueKind } from "../../../core/format";
import { editorLabel, t, type LocaleKey } from "../../../core/i18n";
import type { HomeAssistant } from "../../../core/types";

/** The column in the sub-view: its position in the list, or one that is not part of it yet. */
type Editing = number | "new";

export class ColumnsEditor extends LitElement {
  static override properties = {
    hass: { attribute: false },
    columns: { attribute: false },
    options: { attribute: false },
    deviceIds: { attribute: false },
    editing: { state: true },
    draft: { state: true },
  };

  static override styles = css`
    :host {
      display: block;
      margin: 24px 0;
    }
    .heading {
      font-weight: 500;
    }
    .header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 16px;
    }
    .list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 8px 0;
    }
    .column {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .handle {
      cursor: grab;
      color: var(--secondary-text-color);
    }
    .label {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `;

  declare hass: HomeAssistant | undefined;
  declare columns: FieldConfig[];
  /** The sensors and attributes a column can show. */
  declare options: FieldOption[];
  /** The listed devices, to detect the type of a column's values. */
  declare deviceIds: string[];
  declare editing: Editing | undefined;
  /** The open column while its form has no sensor, so the config cannot take it over. */
  declare draft: FieldConfig | undefined;

  constructor() {
    super();
    this.columns = [];
    this.options = [];
    this.deviceIds = [];
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (!changed.has("columns") || typeof this.editing !== "number") return;
    if (this.editing >= this.columns.length) {
      this.show(undefined);
      return;
    }
    // A draft belongs to the column it was started from.
    const before = (changed.get("columns") as FieldConfig[] | undefined)?.[this.editing];
    if (JSON.stringify(before) !== JSON.stringify(this.columns[this.editing])) {
      this.draft = undefined;
    }
  }

  private emit(name: string, detail: object): void {
    this.dispatchEvent(new CustomEvent(name, { detail }));
  }

  private show(editing: Editing | undefined): void {
    this.editing = editing;
    this.draft = undefined;
    this.emit("column-view", { open: editing !== undefined });
  }

  private store(columns: FieldConfig[]): void {
    this.columns = columns;
    this.emit("columns-changed", { columns });
  }

  private move(event: CustomEvent<{ oldIndex: number; newIndex: number }>): void {
    event.stopPropagation();
    const { oldIndex, newIndex } = event.detail;
    const columns = [...this.columns];
    columns.splice(newIndex, 0, ...columns.splice(oldIndex, 1));
    this.store(columns);
  }

  private deleteColumn(index: number): void {
    this.store(this.columns.filter((_, position) => position !== index));
  }

  private openColumn(): FieldConfig | undefined {
    if (this.draft) return this.draft;
    return typeof this.editing === "number" ? this.columns[this.editing] : undefined;
  }

  private formData(): ColumnForm {
    return columnToForm(this.openColumn(), this.hass?.locale.language ?? "en");
  }

  private valueChanged(event: CustomEvent<{ value: ColumnForm }>): void {
    event.stopPropagation();
    const { hass, editing } = this;
    if (!hass || editing === undefined) return;
    const data = event.detail.value;
    const previous = this.openColumn();
    const column = columnFromForm(data, previous, hass.locale.language);
    if (column === undefined) {
      this.draft = mergeForm(data, previous, hass.locale.language);
      return;
    }
    if (column === previous) return;
    const index = editing === "new" ? this.columns.length : editing;
    const columns = [...this.columns];
    columns[index] = column;
    this.editing = index;
    this.draft = undefined;
    this.store(columns);
  }

  private detected(data: ColumnForm): ValueKind | undefined {
    const { hass } = this;
    const sensor = data["key"];
    if (!hass || typeof sensor !== "string" || sensor === "") return undefined;
    const { key, attribute } = parseField(sensor);
    return detectColumnKind(hass, this.deviceIds, key, attribute);
  }

  private computeLabel = (item: FormSchemaItem): string => {
    const name = item.name === "key" ? "sensor" : item.name;
    return this.hass ? editorLabel(this.hass, name) : name;
  };

  /** Says under the unchanged format what type the values were detected as. */
  private computeHelper = (item: FormSchemaItem): string | undefined => {
    const { hass } = this;
    if (!hass || item.name !== "format_type") return undefined;
    const data = this.formData();
    if (data["format_type"] !== "none") return undefined;
    return t(hass, `format_detected_${this.detected(data) ?? "unknown"}`);
  };

  private label(column: FieldConfig): string {
    // The form joins sensor and attribute as the options do, and copes with a malformed entry.
    const { name, key } = columnToForm(column, this.hass?.locale.language ?? "en");
    if (typeof name === "string" && name !== "") return name;
    const option = this.options.find((candidate) => candidate.value === key);
    return option?.label ?? (typeof key === "string" ? key : "");
  }

  private iconButton(
    hass: HomeAssistant,
    action: "edit" | "delete" | "back",
    icon: string,
    run: () => void,
  ): TemplateResult {
    const label = t(hass, `column_${action}` satisfies LocaleKey);
    return html`<ha-icon-button data-action=${action} title=${label} .label=${label} @click=${run}>
      <ha-icon icon=${icon}></ha-icon>
    </ha-icon-button>`;
  }

  private renderList(hass: HomeAssistant): TemplateResult {
    // ha-sortable sorts the children of its only child.
    return html`<div class="heading">${editorLabel(hass, "columns")}</div>
      <ha-sortable draggable-selector=".column" handle-selector=".handle" @item-moved=${this.move}>
        <div class="list">
          ${this.columns.map(
            (column, index) =>
              html`<div class="column">
                <div class="handle"><ha-icon icon="mdi:drag"></ha-icon></div>
                <span class="label">${this.label(column)}</span>
                ${this.iconButton(hass, "edit", "mdi:pencil", () => this.show(index))}
                ${this.iconButton(hass, "delete", "mdi:delete", () => this.deleteColumn(index))}
              </div>`,
          )}
        </div>
      </ha-sortable>
      <ha-button data-action="add" @click=${() => this.show("new")}>
        ${t(hass, "column_add")}
      </ha-button>`;
  }

  private renderColumn(hass: HomeAssistant): TemplateResult {
    const data = this.formData();
    return html`<div class="header">
        ${this.iconButton(hass, "back", "mdi:arrow-left", () => this.show(undefined))}
        <span class="heading">${t(hass, "column_title")}</span>
      </div>
      <ha-form
        .hass=${hass}
        .data=${data}
        .schema=${columnSchema(hass, this.options, data, this.detected(data))}
        .computeLabel=${this.computeLabel}
        .computeHelper=${this.computeHelper}
        @value-changed=${this.valueChanged}
      ></ha-form>`;
  }

  protected override render(): TemplateResult | typeof nothing {
    const { hass } = this;
    if (!hass) return nothing;
    return this.editing === undefined ? this.renderList(hass) : this.renderColumn(hass);
  }
}

const COLUMNS_TAG = "hoc-columns-editor";
if (!customElements.get(COLUMNS_TAG)) customElements.define(COLUMNS_TAG, ColumnsEditor);
