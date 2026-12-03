import { css, html, nothing, type TemplateResult } from "lit";
import { fontSecondary } from "../../../core/parts/typography";

export type ColumnTitles = "text" | "icon" | "icon_text";

export interface StackedColumn {
  title: string;
  /** `nothing` when no device has a value to take an icon from. */
  icon: unknown;
  color: string | undefined;
}

export interface StackedRow {
  name: unknown;
  /** One entry per column, in column order. */
  values: unknown[];
}

/** Without an icon the title is the only thing that says what the value is, so it stays visible. */
function isIconOnly(column: StackedColumn, titles: ColumnTitles): boolean {
  return titles === "icon" && column.icon !== nothing;
}

function renderLabel(column: StackedColumn, titles: ColumnTitles): TemplateResult {
  const style = column.color ? `color: ${column.color}` : nothing;
  const iconOnly = isIconOnly(column, titles);
  return html`<dt class="stack__label" style=${style}>
    ${titles === "text" ? nothing : column.icon}${
      iconOnly ? html`<span class="visually-hidden">${column.title}</span>` : column.title
    }
  </dt>`;
}

/** One block per device: the name, then every column's value in a wrapping grid. */
export function renderStacked(
  rows: StackedRow[],
  columns: StackedColumn[],
  titles: ColumnTitles,
): TemplateResult {
  return html`<ul class="stack">
    ${rows.map(
      (row) =>
        html`<li class="stack__row">
          <div class="stack__name">${row.name}</div>
          <dl class="stack__values stack__values--${titles}">
            ${columns.map(
              (column, index) =>
                html`<div
                  class="stack__item ${isIconOnly(column, titles) ? "stack__item--beside" : ""}"
                  title=${column.title}
                >
                  ${renderLabel(column, titles)}
                  <dd class="stack__value">${row.values[index]}</dd>
                </div>`,
            )}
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
    padding: 8px 0;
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
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(96px, 100%), 1fr));
    gap: 6px 12px;
    margin: 4px 0 0;
  }
  .stack__values--icon {
    grid-template-columns: repeat(auto-fill, minmax(min(80px, 100%), 1fr));
  }
  /* Keeps the hidden titles inside the scroll area; without it they lengthen the page. */
  .stack__item {
    position: relative;
    min-width: 0;
  }
  .stack__item--beside {
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .stack__label {
    min-width: 0;
    overflow-wrap: anywhere;
    font-size: ${fontSecondary};
    color: var(--secondary-text-color);
    --mdc-icon-size: 18px;
  }
  /* A long value must wrap beside the icon, not squeeze it until the two overlap. */
  .stack__item--beside .stack__label {
    flex: none;
    max-width: 100%;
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
