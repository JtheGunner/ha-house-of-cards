# HHOC-22 Narrow Devices Card Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `hoc-devices-card` shows every device with all its values at narrow widths, without horizontal scrolling.

**Architecture:** The card builds name and cell content once and hands it to either the existing table or a new stacked renderer. A small pure function decides from the measured width of the `.scroll` element which one `layout: auto` shows.

**Tech Stack:** TypeScript, Lit 3, Vitest with happy-dom, Vite.

**Spec:** `docs/plans/HHOC-22-design.md`

## Global Constraints

- Option `layout`: `auto` (default) | `table` | `stacked`.
- The table markup and its existing tests stay unchanged.
- No horizontal scrolling at a 360 px wide view.
- Identifiers, comments, docs and commits in English; UI labels in `en.ts` and `de.ts`.
- `dist/` is tracked and CI fails when it is stale: every task that changes `src/` runs `npm run build` and commits `dist/ha-house-of-cards.js`.
- Before every commit: `npm run lint && npm run typecheck && npm test && npm run build`, and `npx prettier --write` on the touched files.
- Commit subjects end with `(HHOC-22)`; no attribution trailers.

## Review Focus

- A long unbroken device name or value (`owner/laravel-admin-dashboard-template`, a long version string) must wrap, not widen the block (Task 1 styles, Task 4 visual check).
- With `column_titles: icon`, a column no device has a value for has no icon: its title text must show instead (Task 1).
- A card inside a hidden tab or closed popup measures 0 and must keep its current layout (Task 2).
- A vertical scrollbar must not make `auto` flip between the two layouts (Task 2).
- A device list that is empty at first and filled later must still be measured (Task 2).

---

### Task 1: Stacked layout and the `layout` option

**Files:**

- Create: `src/cards/generic/devices/stacked.ts`
- Modify: `src/cards/generic/devices/card.ts`
- Test: `src/cards/generic/devices/card.test.ts`
- Build: `dist/ha-house-of-cards.js`

**Interfaces:**

- Produces in `stacked.ts`:

```ts
export type ColumnTitles = "text" | "icon" | "icon_text";
export interface StackedColumn {
  title: string;
  icon: unknown;
  color: string | undefined;
}
export interface StackedRow {
  name: unknown;
  values: unknown[];
} // values align with columns
export function renderStacked(
  rows: StackedRow[],
  columns: StackedColumn[],
  titles: ColumnTitles,
): TemplateResult;
export const stackedStyles: CSSResult;
```

- Produces in `card.ts`: `export type DevicesLayout = "auto" | "table" | "stacked"` and `DevicesConfig.layout?: DevicesLayout`. In this task `auto` and unset render the table.

- [ ] **Step 1: Write the failing tests** in a new `describe("hoc-devices-card stacked layout")`, using the existing `mount`, `REPOS`, `collect`, `press` helpers (move the helpers out of the actions `describe` so both can use them).

```ts
it("renders one block per device in sort order instead of the table", async () => {
  const { root } = await mount(REPOS, { layout: "stacked" });
  expect(root.querySelector("table")).toBeNull();
  const names = [...root.querySelectorAll(".stack__name")].map((el) => el.textContent?.trim());
  expect(names).toEqual(["alpha", "bravo", "charlie"]);
  expect(root.querySelectorAll(".stack__row:first-child .stack__item")).toHaveLength(4);
});

it("labels each value with its column title", async () => {
  const { root } = await mount(REPOS, { layout: "stacked", columns: ["stars"] });
  expect(root.querySelector(".stack__label")?.textContent?.trim()).toBe("Stars");
  expect(root.querySelector(".stack__value")?.textContent?.trim()).toBe("50");
  expect(root.querySelector(".stack__label ha-icon, .stack__label ha-state-icon")).toBeNull();
});

it("shows an icon with tooltip and hidden title for icon titles", async () => {
  const { root } = await mount(REPOS, {
    layout: "stacked",
    column_titles: "icon",
    columns: [{ key: "stars", icon: "mdi:star", title_color: "pink" }],
  });
  const item = root.querySelector(".stack__item");
  expect(item?.getAttribute("title")).toBe("Stars");
  expect(item?.querySelector(".stack__label ha-icon")?.getAttribute("icon")).toBe("mdi:star");
  expect(item?.querySelector(".visually-hidden")?.textContent).toBe("Stars");
  expect(item?.querySelector(".stack__label")?.getAttribute("style")).toContain(
    "var(--pink-color)",
  );
});

it("shows icon and text for icon_text titles", async () => {
  // same column, column_titles: "icon_text"
  // .stack__label has the ha-icon, textContent "Stars", and no .visually-hidden
});

it("falls back to the title text when a column has no value on any device", async () => {
  // column_titles: "icon", columns: ["nope"]
  // .stack__label textContent "Nope", .stack__value "—", no .visually-hidden
});

it("keeps status dot, link and cell actions", async () => {
  // layout stacked, show_status, link: "device", repos with url
  // .stack__name .dot exists, .stack__name a has the https href
  // click on ".stack__value .cell-action" emits one hass-more-info
});

it("runs the name's tap action", async () => {
  // tap_action more-info: click on ".stack__name .action" emits one hass-more-info
});

it("keeps the table for layout table", async () => {
  // layout: "table" -> table exists, .stack is null
});
```

Write the commented bodies as assertions exactly as described.

- [ ] **Step 2: Run** `npx vitest run src/cards/generic/devices/card.test.ts` — the new stacked tests FAIL, the existing ones pass.

- [ ] **Step 3: Refactor `card.ts`** so both layouts share content: `private nameContent(row: Row): TemplateResult` (the `.name__content` span) and `private cellContent(deviceId: string, view: FieldView | undefined, spec: FieldSpec): unknown` (`"—"`, wrapped status dot, or wrapped `.cell`). `renderCell` keeps only the `<td>`.

- [ ] **Step 4: Implement `renderStacked`.** Markup: `ul.stack > li.stack__row > (div.stack__name, dl.stack__values.stack__values--<titles>)`; each value is `div.stack__item[title] > (dt.stack__label[style], dd.stack__value)`. `renderContent` renders it inside the same `div.scroll` (same `max-height`) when `config.layout === "stacked"`.

Styles in `stackedStyles`:

- `.stack__values`: grid, `repeat(auto-fill, minmax(min(96px, 100%), 1fr))`; for `--icon` use `64px`.
- `--icon` items put icon and value in one row; the other two put the title above the value.
- `.stack__name` and `.stack__value`: `min-width: 0; overflow-wrap: anywhere`.
- Rows separated by `1px solid var(--divider-color)`; list and `dd` margins and padding reset.
- `.stack__name` has the weight and colour of `td.name`; `.stack__label` uses `fontSecondary` and `--secondary-text-color`.
- `.visually-hidden`: the usual 1px clipped absolute box.

- [ ] **Step 5: Run** `npm run lint && npm run typecheck && npm test && npm run build` — all PASS.

- [ ] **Step 6: Commit** `feat: add a stacked layout to the devices card (HHOC-22)`

---

### Task 2: Automatic switching

**Files:**

- Create: `src/cards/generic/devices/layout.ts`, `src/cards/generic/devices/layout.test.ts`
- Modify: `src/cards/generic/devices/card.ts`
- Test: `src/cards/generic/devices/card.test.ts`
- Build: `dist/ha-house-of-cards.js`

**Interfaces:**

- Consumes: `DevicesLayout`, `renderStacked` from Task 1.
- Produces in `layout.ts`:

```ts
export interface LayoutState {
  stacked: boolean;
  neededWidth: number;
}
export interface Box {
  offsetWidth: number;
  clientWidth: number;
  scrollWidth: number;
}
export const TABLE_STATE: LayoutState; // { stacked: false, neededWidth: 0 }
/** Returns `state` itself when nothing changes. */
export function nextLayout(state: LayoutState, box: Box): LayoutState;
```

Rule:

- `offsetWidth === 0`: unchanged.
- In the table: if `scrollWidth > clientWidth`, become stacked with `neededWidth = scrollWidth + (offsetWidth - clientWidth)`.
- Stacked: if `offsetWidth >= neededWidth`, return `TABLE_STATE`.

Comparing outer widths keeps a vertical scrollbar from flipping the layout back and forth.

- [ ] **Step 1: Write the failing unit tests** in `layout.test.ts`.

```ts
const box = (offsetWidth: number, scrollWidth: number, scrollbar = 0) => ({
  offsetWidth,
  clientWidth: offsetWidth - scrollbar,
  scrollWidth,
});

it("keeps a table that fits", () => {
  expect(nextLayout(TABLE_STATE, box(400, 400))).toBe(TABLE_STATE);
});
it("stacks an overflowing table and remembers its width", () => {
  expect(nextLayout(TABLE_STATE, box(360, 520))).toEqual({ stacked: true, neededWidth: 520 });
});
it("returns to the table once the card is wide enough", () => {
  const stacked = { stacked: true, neededWidth: 520 };
  expect(nextLayout(stacked, box(519, 519))).toBe(stacked);
  expect(nextLayout(stacked, box(520, 520))).toBe(TABLE_STATE);
});
it("counts a vertical scrollbar into the needed width", () => {
  const stacked = nextLayout(TABLE_STATE, box(400, 390, 15));
  expect(stacked).toEqual({ stacked: true, neededWidth: 405 });
  expect(nextLayout(stacked, box(400, 400))).toBe(stacked);
});
it("ignores a hidden card", () => {
  const stacked = { stacked: true, neededWidth: 520 };
  expect(nextLayout(stacked, box(0, 0))).toBe(stacked);
  expect(nextLayout(TABLE_STATE, box(0, 0))).toBe(TABLE_STATE);
});
```

- [ ] **Step 2: Run** `npx vitest run src/cards/generic/devices/layout.test.ts` — FAIL (module missing). Implement `nextLayout`; run again — PASS.

- [ ] **Step 3: Write the failing card tests** in `card.test.ts`. Stub the sizes with `vi.spyOn(HTMLElement.prototype, "offsetWidth" | "clientWidth" | "scrollWidth", "get")` reading from a mutable `size` object, and stub `ResizeObserver` (records its callback and observed element) and `requestAnimationFrame` (runs at once) with `vi.stubGlobal`. Restore all in `afterEach`.

```ts
it("stacks when the table is wider than the card, and goes back when there is room", ...)
  // size 360/520 -> .stack exists, table null
  // size 600/600, fire the observer, await updateComplete -> table exists, .stack null
it("measures again after a config change", ...)
  // stacked at 360/520; size 360/360; card.setConfig(...) -> table
it("never switches with layout table", ...)        // 360/520 -> table
it("measures rows that appear after the first render", ...)
  // hass without the platform's devices (message shown), then the full hass at 360/520 -> .stack
it("shows the table without ResizeObserver", ...)  // stubGlobal("ResizeObserver", undefined)
it("disconnects the observer when removed", ...)   // card.remove() calls disconnect
```

- [ ] **Step 4: Wire into `card.ts`.**
- `private layoutState: LayoutState` as a reactive state property; `setConfig` is overridden to reset it to `TABLE_STATE`.
- Stacked is shown when `config.layout === "stacked"`, or when the layout is `auto`/unset and `layoutState.stacked`.
- `private measure(): void` applies `nextLayout` to `.scroll`; it does nothing unless the layout is `auto`/unset and `ResizeObserver` exists.
- `updated()` observes the current `.scroll` element (re-observing when it changed) and calls `measure()`, so data changes are measured too.
- The observer callback defers `measure()` through `requestAnimationFrame` to avoid "ResizeObserver loop" errors.
- `disconnectedCallback` disconnects; `connectedCallback` requests an update so a re-attached card observes again.

- [ ] **Step 5: Run** `npm run lint && npm run typecheck && npm test && npm run build` — all PASS, existing table tests untouched.

- [ ] **Step 6: Commit** `feat: stack the devices card when the table does not fit (HHOC-22)`

---

### Task 3: Visual editor

**Files:**

- Modify: `src/core/editor.ts`, `src/cards/generic/devices/editor.ts`, `src/core/locales/en.ts`, `src/core/locales/de.ts`
- Test: `src/cards/generic/devices/editor.test.ts`
- Build: `dist/ha-house-of-cards.js`

**Interfaces:**

- Consumes: `layoutSelector(hass, ["auto", "table", "stacked"])` from `core/editor.ts` (exists); label `editor_layout` (exists).
- Produces: `HocBaseEditor.defaultChoices: Record<string, string>` (default `{}`) — the form shows the value while the option is unset, and a value equal to it is not stored.
- Locale keys: `layout_auto` "Automatic" / "Automatisch", `layout_table` "Table" / "Tabelle", `layout_stacked` "Stacked" / "Gestapelt".

- [ ] **Step 1: Write the failing tests**, using the existing `mountPlain` and `flat` helpers.

```ts
it("offers the three layouts and shows auto while unset", async () => {
  const { form } = await mountPlain({ platform: "github_pulse" });
  const select = flat(form).find((item) => item.name === "layout")?.selector as {
    select: { options: { value: string }[] };
  };
  expect(select.select.options.map((o) => o.value)).toEqual(["auto", "table", "stacked"]);
  expect((form as unknown as { data: Record<string, unknown> }).data["layout"]).toBe("auto");
});

it("stores a chosen layout and drops auto", async () => {
  // dispatch value-changed { layout: "stacked" } -> received[0].layout === "stacked"
  // dispatch value-changed { layout: "auto" }    -> "layout" not in the received config
});
```

- [ ] **Step 2: Run** `npx vitest run src/cards/generic/devices/editor.test.ts` — FAIL.

- [ ] **Step 3: Implement.** Add `defaultChoices` to `HocBaseEditor` (apply in `formData` and `valueChanged`, next to `noneNames`). In `DevicesEditor` set `{ layout: "auto" }` and add the selector right before `max_height`, unpaired. Add the locale keys.

- [ ] **Step 4: Run** `npm run lint && npm run typecheck && npm test && npm run build` — all PASS.

- [ ] **Step 5: Commit** `feat: choose the devices card layout in the editor (HHOC-22)`

---

### Task 4: Documentation and visual check

**Files:**

- Modify: `docs/cards/hoc-devices-card.md`, `README.md`, `CHANGELOG.md`

- [ ] **Step 1: Card doc.** Add `layout` (default `auto`) to the option table. Add a section "Narrow screens" after the table's notes: what the stacked layout looks like, that `auto` follows the card width, that titles follow `column_titles`, that `align` and `device_title` have no effect when stacked, and that a stacked card goes back to the table only on resize or reconfiguration. Add `src/cards/generic/devices/stacked.ts` and `layout.ts` to the `drift:` comment.

- [ ] **Step 2: README and changelog.** One sentence in the "Devices card" section; one `### Added` bullet under `[Unreleased]`.

- [ ] **Step 3: Visual check.** Build a throwaway harness in the session scratchpad (never committed) that loads `dist/ha-house-of-cards.js` with a stub `hass` of GitHub Pulse devices. Ask the user before starting any server. Screenshot with the gstack `/browse` skill at 360 px and 1000 px, for `column_titles` `icon` and `text`, with one very long device name.

Expected: at 360 px the blocks show and `.scroll` has `scrollWidth <= clientWidth`; at 1000 px the table looks as before. Resizing across the threshold switches once, without flicker. `ha-icon` is not available in the harness; icon rendering is verified in Home Assistant.

- [ ] **Step 4: Run** `npm run lint && npm run typecheck && npm test && npm run build` — all PASS.

- [ ] **Step 5: Commit** `docs: describe the narrow layout of the devices card (HHOC-22)`
