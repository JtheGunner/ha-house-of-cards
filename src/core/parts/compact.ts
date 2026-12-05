import { css, html, type TemplateResult } from "lit";

/**
 * The compact view of one device: a title line with an optional dot, and its values as a wrapping
 * line of icon chips (`fieldTile` with `inline`). The device card and the narrow devices card both
 * use it, so that they look the same. Needs `headerStyles` and `fieldStyles`.
 */
export function titleLine(dot: unknown, name: unknown): TemplateResult {
  return html`<div class="title">${dot}<span class="name">${name}</span></div>`;
}

export function inlineFields(items: unknown): TemplateResult {
  return html`<div class="inline-fields">${items}</div>`;
}

export const compactStyles = css`
  .inline-fields {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    margin-top: 8px;
  }
  .title .dot {
    flex: none;
  }
  .title .name {
    min-width: 0;
    overflow-wrap: anywhere;
  }
`;
