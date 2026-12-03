# HHOC-22 Icon Lines Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The stacked layout of `hoc-devices-card` shows each device as its name plus a wrapping line of icons and values, explained by one legend, so it stays compact even at half a phone's width.

**Architecture:** `renderStacked` is rewritten in place: it draws one flex line per device instead of a grid of labelled values. A second export draws the legend, which the card places above the scroll area. The table and the automatic switching are not touched.

**Tech Stack:** TypeScript, Lit 3, Vitest with happy-dom, Vite.

**Spec:** `docs/plans/HHOC-22-design.md`

## Global Constraints

- Items always show the icon, whatever `column_titles` says; that option applies to the table only.
- A value that does not exist is left out; a column no device has a value for is in neither legend nor lines. `0` is a value.
- The table markup and its existing tests stay unchanged.
- No horizontal scrolling, neither at a 360 px wide view nor with two cards side by side in it.
- Identifiers, comments, docs and commits in English.
- `dist/` is tracked and CI fails when it is stale: every task that changes `src/` runs `npm run build` and commits `dist/ha-house-of-cards.js`.
- Before every commit: `npm run lint && npm run typecheck && npm test && npm run build`, and `npx prettier --write` on the touched files.
- Commit subjects end with `(HHOC-22)`; no attribution trailers.
- No push, no pull request, no release.

## Review Focus

- A long value such as a full date or a long version string must wrap inside its card (Task 2 styles, Task 4 check).
- Hidden titles must not lengthen the page or the scroll area (Task 2 styles, Task 4 check).
- A device with no value at all shows only its name (Task 2).
- A device filter that hides every device still shows the "no matching devices" message, without a legend (Task 2).

---

### Task 1: Merge `main`

**Files:**

- Modify: `README.md` (conflict), `dist/ha-house-of-cards.js` (conflict), files merged automatically

**Interfaces:**

- Produces: a branch that contains the device filter of HHOC-23.

- [ ] **Step 1:** `git fetch origin main`, then `git merge --no-commit origin/main`. Expected: conflicts in `README.md` and `dist/ha-house-of-cards.js` only.
- [ ] **Step 2:** Resolve `README.md` so that it names both the filter and the narrow layout. Resolve `dist/` by running `npm run build`.
- [ ] **Step 3:** Run `npm run lint && npm run typecheck && npm test && npm run build`. Expected: all pass, including the tests of both features.
- [ ] **Step 4:** Commit as `chore: merge main into the narrow layout branch (HHOC-22)`.

---

### Task 2: Lines of icons with a legend

**Files:**

- Modify: `src/cards/generic/devices/stacked.ts`, `src/cards/generic/devices/card.ts`
- Test: `src/cards/generic/devices/card.test.ts`
- Build: `dist/ha-house-of-cards.js`

**Interfaces:**

- Produces in `stacked.ts` (`ColumnTitles` and `StackedColumn` stay as they are):

```ts
export interface StackedRow {
  name: unknown;
  /** One entry per column, in column order; `undefined` when the device has no value. */
  values: unknown[];
}
export function renderStackedLegend(columns: StackedColumn[]): TemplateResult | typeof nothing;
export function renderStacked(rows: StackedRow[], columns: StackedColumn[]): TemplateResult;
```

Both skip a column whose `icon` is `nothing`.

- Markup:

```text
ul.stack__legend > li.stack__key[style=color]        icon, then the title
ul.stack > li.stack__row > div.stack__name
                         + dl.stack__values > div.stack__item[title]
                                                 > dt.stack__icon[style=color]  icon, span.visually-hidden
                                                 + dd.stack__value
```

- [ ] **Step 1: Write the failing tests.** In `describe("hoc-devices-card stacked layout")` replace the five tests about labels and `column_titles` ("labels each value…", "shows an icon with tooltip…", "shows icon and text…", "falls back…", "puts the icon beside…") with:

```ts
const starred = [{ key: "stars", icon: "mdi:star", title_color: "pink" }];

it.each(["text", "icon", "icon_text"])("shows icon and value for %s titles", async (titles) => {
  const { root } = await stacked({ column_titles: titles, columns: starred });
  const item = root.querySelector(".stack__item");
  expect(item?.getAttribute("title")).toBe("Stars");
  expect(item?.querySelector(".stack__icon ha-icon")?.getAttribute("icon")).toBe("mdi:star");
  expect(item?.querySelector(".visually-hidden")?.textContent).toBe("Stars");
  expect(item?.querySelector(".stack__icon")?.getAttribute("style")).toContain("var(--pink-color)");
  expect(item?.querySelector(".stack__value")?.textContent?.trim()).toBe("50");
});

it("names every icon once in a legend above the scroll area", async () => {
  const { root } = await stacked({ columns: starred });
  const keys = [...root.querySelectorAll(".stack__key")];
  expect(keys.map((key) => key.textContent?.trim())).toEqual(["Stars"]);
  expect(keys[0]?.querySelector("ha-icon")?.getAttribute("icon")).toBe("mdi:star");
  expect(root.querySelector(".scroll .stack__legend")).toBeNull();
});

it("leaves out a value that does not exist, but keeps zero", async () => {
  const repos: Repo[] = [
    { id: "r1", name: "alpha", stars: "0" },
    { id: "r2", name: "bravo", stars: "unavailable" },
  ];
  const { root } = await mount(repos, { layout: "stacked", columns: ["stars"] });
  const rows = [...root.querySelectorAll(".stack__row")];
  expect(rows.map((row) => row.querySelectorAll(".stack__item").length)).toEqual([1, 0]);
  expect(rows[0]?.querySelector(".stack__value")?.textContent?.trim()).toBe("0");
  expect(root.querySelector(".stack")?.textContent).not.toContain("—");
});

it("leaves a column without any value out of legend and lines", async () => {
  const { root } = await stacked({ columns: ["nope"] });
  expect(root.querySelector(".stack__legend")).toBeNull();
  expect(root.querySelector(".stack__item")).toBeNull();
  expect(root.querySelectorAll(".stack__row")).toHaveLength(3);
});
```

In "keeps the table for layout table" also expect `.stack__legend` to be `null`. After the merge, add to the same `describe` a test that a `filter` matching no device shows the message and no `.stack__legend` (use the filter syntax of the HHOC-23 tests).

- [ ] **Step 2:** Run `npx vitest run src/cards/generic/devices/card.test.ts`. Expected: the new tests FAIL (no `.stack__icon`, no legend).
- [ ] **Step 3: Implement.** In `stacked.ts` replace `isIconOnly`, `renderLabel`, `renderStacked` and `stackedStyles`. Styles: legend and `.stack__values` are wrapping flex rows (`gap: 2px 12px`); an item is a flex row with `position: relative`, `min-width: 0`, `max-width: 100%`; icons are 16 px (`--mdc-icon-size`) and do not shrink; values, names and legend titles use `overflow-wrap: anywhere`; keep the rules that wrap unit and trend before a number breaks, and `.visually-hidden`. In `card.ts` pass `undefined` for a missing view, render `renderStackedLegend(headers)` before `div.scroll` when stacked, and call `renderStacked` without the titles argument.
- [ ] **Step 4:** Run `npm run lint && npm run typecheck && npm test && npm run build`. Expected: all pass.
- [ ] **Step 5:** Commit as `feat: show stacked devices as lines of icons with a legend (HHOC-22)`.

---

### Task 3: Documentation

**Files:**

- Modify: `docs/cards/hoc-devices-card.md` ("Narrow screens"), `CHANGELOG.md` ([Unreleased]), `README.md` if it describes the blocks

- [ ] **Step 1:** Rewrite the "Narrow screens" text: one line of icons and values per device; the legend; `column_titles` applies to the table only; missing values are left out; `icon` per column tells two similar icons apart; `format` shortens long dates. Keep the paragraphs about `auto`.
- [ ] **Step 2:** Update the changelog entry to describe the lines and the legend.
- [ ] **Step 3:** `npx prettier --check docs README.md CHANGELOG.md`. Expected: pass.
- [ ] **Step 4:** Commit as `docs: describe the icon lines of the devices card (HHOC-22)`.

---

### Task 4: Check in a browser and hand over for testing

- [ ] **Step 1:** Extend the throwaway harness in the scratchpad: GitHub-like stub data with a date, a long version string and missing values. Measure with gstack `browse` at 360 px with one card, at 400 px with two cards side by side, and at 1000 px. Expected: stacked at both phone widths with `scrollWidth <= clientWidth` for every card, no page scrolling caused by hidden titles, the table at 1000 px. Look at the screenshots.
- [ ] **Step 2:** Put the build on the user's Home Assistant for testing: copy `.js` and `.js.gz` over the card files, set a new query marker on the dashboard resource, compare checksums. Keep the existing backup in `/config/hhoc22-backup/` untouched, it holds v0.4.0.
- [ ] **Step 3:** Report what was measured, what only the user can check (real icons, whether the legend is enough, touch), and how to revert.
