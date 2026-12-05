import { css, html, nothing, type TemplateResult } from "lit";
import { inlineFields, titleLine } from "../../../core/parts/compact";

export interface StackedRow {
  dot: unknown;
  name: unknown;
  /** The values the device has, in column order. */
  items: unknown[];
}

/** One compact device view per row, separated by dividers. */
export function renderStacked(rows: StackedRow[]): TemplateResult {
  return html`<ul class="stack">
    ${rows.map(
      (row) =>
        html`<li class="stack__row">
          ${titleLine(row.dot, row.name)}${row.items.length ? inlineFields(row.items) : nothing}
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
    padding: 10px 0;
  }
  /* The first name sits where the device card has it; below a card title it keeps some distance. */
  .stack__row:first-child {
    padding-top: 0;
  }
  .header + .scroll .stack__row:first-child {
    padding-top: 4px;
  }
  .stack__row:last-child {
    padding-bottom: 0;
  }
  .stack__row + .stack__row {
    border-top: 1px solid var(--divider-color);
  }
  /* A value with a tap or hold action is wrapped; the wrapper takes its place in the line. */
  .stack .cell-action {
    display: flex;
    min-width: 0;
    max-width: 100%;
  }
  /* Blocks reach the edges of the scroll area, which would cut off an outline drawn outside. */
  .stack .cell-action:focus-visible,
  .stack .action:focus-visible,
  .stack a:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
`;
