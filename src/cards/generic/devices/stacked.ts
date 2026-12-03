import { css, html, nothing, type TemplateResult } from "lit";
import { fontSecondary } from "../../../core/parts/typography";

export type ColumnTitles = "text" | "icon" | "icon_text";

export interface StackedColumn {
  title: string;
  /** `nothing` when no device has a value to take an icon from. */
  icon: unknown;
  color: string | undefined;
}

export interface StackedValue {
  content: unknown;
  /** The icon of this device's own sensor; `nothing` shows the column title instead. */
  icon: unknown;
}

export interface StackedRow {
  name: unknown;
  /** One entry per column, in column order; `undefined` when the device has no value. */
  values: (StackedValue | undefined)[];
}

function iconStyle(column: StackedColumn): string | typeof nothing {
  return column.color ? `color: ${column.color}` : nothing;
}

function renderLabel(column: StackedColumn, icon: unknown): TemplateResult {
  if (icon === nothing) {
    return html`<dt class="stack__label" style=${iconStyle(column)}>${column.title}</dt>`;
  }
  return html`<dt class="stack__icon" style=${iconStyle(column)}>
    ${icon}<span class="visually-hidden">${column.title}</span>
  </dt>`;
}

function renderItem(
  column: StackedColumn,
  value: StackedValue | undefined,
): TemplateResult | typeof nothing {
  if (!value) return nothing;
  return html`<div class="stack__item" title=${column.title}>
    ${renderLabel(column, value.icon)}
    <dd class="stack__value">${value.content}</dd>
  </div>`;
}

/** One block per device: the name, then a wrapping line of icons and values. */
export function renderStacked(rows: StackedRow[], columns: StackedColumn[]): TemplateResult {
  return html`<ul class="stack">
    ${rows.map(
      (row) =>
        html`<li class="stack__row">
          <div class="stack__name">${row.name}</div>
          <dl class="stack__values">
            ${columns.map((column, index) => renderItem(column, row.values[index]))}
          </dl>
        </li>`,
    )}
  </ul>`;
}

export const stackedStyles = css`
  .stack {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .stack__row {
    padding: 6px 0;
  }
  .stack__row + .stack__row {
    border-top: 1px solid var(--divider-color);
  }
  .stack__name {
    min-width: 0;
    overflow-wrap: anywhere;
    font-weight: 500;
    color: var(--secondary-text-color);
  }
  .stack__values {
    display: flex;
    flex-wrap: wrap;
    gap: 2px 12px;
    margin: 2px 0 0;
  }
  /* Keeps the hidden titles inside the scroll area; without it they lengthen the page. */
  .stack__item {
    position: relative;
    display: flex;
    align-items: center;
    gap: 4px;
    min-width: 0;
    max-width: 100%;
  }
  .stack__icon {
    flex: none;
    display: flex;
    color: var(--secondary-text-color);
    --mdc-icon-size: 16px;
  }
  .stack__label {
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: ${fontSecondary};
    color: var(--secondary-text-color);
  }
  .stack__value {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }
  /* The unit and the trend move to the next line before a number is broken apart. */
  .stack__value .cell {
    flex-wrap: wrap;
    row-gap: 0;
  }
  .stack__value .trend {
    white-space: nowrap;
  }
  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;
