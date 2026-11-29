# HHOC-21: Devices card — column formats and cell actions

## Intent

Values in the devices table should read the way the user wants: a count with fixed decimals, a
number as text, a date in a chosen style. A tap or hold on a cell should act on that cell's entity,
with Home Assistant's more-info dialog as the default.

## Goals

- `format` per column (YAML and visual editor): presets only, locale from Home Assistant.
- `tap_action` / `hold_action` per column, acting on the cell's own entity; a tap defaults to more-info.
- Columns without the new options behave exactly as before. Sorting keeps using the raw value.

## Non-goals

- Free-form format patterns, global defaults per integration, a card-level default for cell actions.
- Several entities per cell. A cell is one sensor (or one attribute of it).
- Other cards. The format code lives in `src/core/format.ts` so they can reuse it later.
- Percent, duration and boolean-as-text presets (they can be added as new `type` values).

## Approaches

- **A. Preset object, `Intl`-based (chosen).** Small, locale-correct, simple in the editor.
- B. Free pattern strings (`DD.MM.YYYY`). More flexible, but needs a parser and loses locale fidelity.

## Design

```yaml
columns:
  - key: stars
    format: { type: number, decimals: 2 } # 3 -> 3.00
    tap_action: { action: more-info } # default for a tap anyway
  - key: latest_release
    format: { type: date, style: relative } # short | long | relative
  - key: open_issues
    format: { type: text } # number shown as text, left-aligned
    hold_action:
      action: fire-dom-event
      browser_mod: { service: browser_mod.popup, data: { title: "{{ device_name }}" } }
```

- **Format types:** `number` (`decimals` 0–10, optional `grouping`, optional `unit` that replaces the
  entity's unit), `text` (the number as plain text, no abbreviation), `date` (`style`: `short`, `long`,
  `relative`; uses `Intl.DateTimeFormat` / `relativeTime` with the Home Assistant language).
- **Fallback:** a value the format does not fit (text under `number`, `unknown`, `unavailable`, an
  invalid date) is shown as without a format. No error.
- **Raw value** stays on the view and drives sorting. A `text` format on a number column aligns left
  unless `align` is set.
- **Cell actions:** the cell's entity is the column's sensor (`entity` in the action can still pick
  another sensor key of the device). A cell without a view has no action. As the acceptance criteria
  ask, a tap on any cell opens more-info by default; `tap_action: { action: none }` turns it off for
  a column. A hold does nothing without a `hold_action`.
- **No collisions:** each cell with an action gets its own `GestureTracker` keyed by device and column.
  The name cell and the sort handling are not touched; header sorting is unaffected.

## Global constraints

- TypeScript, Lit 3, Vitest + happy-dom. Verify with `npm test`, `npm run lint`, `npm run typecheck`,
  `npx prettier --check .`; run `npx prettier --write` on touched files before each commit.
- English identifiers and comments; user-facing strings in `src/core/locales/en.ts` and `de.ts`.
- Config options use snake_case (`tap_action`, `hold_action`, `format`). New external input
  (`format`) is validated at the boundary: unknown or malformed values are ignored, never thrown on.
- Columns without `format`, `tap_action` and `hold_action` must render exactly as before, except that
  cells with a value now open more-info on tap (acceptance criterion).
- Commits: `<type>: <description>` in English, no attribution trailers. Never push.

## Tasks

### Task 1: Column format helpers in `src/core/format.ts`

Add, with tests in `src/core/format.test.ts`:

```ts
export type ColumnFormat =
  | { type: "number"; decimals?: number; grouping?: boolean; unit?: string }
  | { type: "text" }
  | { type: "date"; style?: "short" | "long" | "relative" };

/** Reads an untrusted `format` option; anything malformed gives `undefined`. */
export function parseColumnFormat(value: unknown): ColumnFormat | undefined;

/** The formatted text, or `undefined` when the value does not fit the format. */
export function formatValue(
  format: ColumnFormat,
  raw: number | string,
  language: string,
  now?: Date,
): string | undefined;
```

- `parseColumnFormat`: `type` must be `number`, `text` or `date`. `decimals` is an integer clamped to
  0–10 (default 0); `grouping` boolean (default false); `unit` non-empty string; `style` one of the
  three (default `short`). Other keys are dropped.
- `number`: `raw` is a number, or a string that `parseNumber` accepts. Uses `Intl.NumberFormat`
  with the language, min and max fraction digits both `decimals`, `useGrouping: grouping`. Text that
  is not numeric gives `undefined`.
- `text`: a number gives `String(raw)` (no grouping, no "k" abbreviation); a string is returned as is.
- `date`: `raw` must be a string that `Date.parse` accepts and not a plain number. `short` uses
  `Intl.DateTimeFormat(language, { dateStyle: "medium" })`, `long` uses
  `{ dateStyle: "long", timeStyle: "short" }`, `relative` reuses `relativeTime(raw, now ?? new Date(), language)`.
  An invalid date gives `undefined`.
- Tests: decimals (`3` with 2 → `3.00` in `en`, `3,00` in `de`), grouping, text of number and string,
  each date style with a fixed `now`, invalid and non-fitting values, `parseColumnFormat` clamping and
  rejection.

### Task 2: Apply the format in `src/core/fields.ts`

- `FieldSpec` gains `format?: ColumnFormat`, `tap_action?: CardAction` and `hold_action?: CardAction`
  (import the type from `./actions`; the actions module must not import `fields`).
- In `buildFieldViews`, when `spec.format` parses to a format and `formatValue(format, raw,
  hass.locale.language)` returns text, that text becomes `value`. For entity values the entity's unit
  stays, unless a `number` format sets `unit`. `raw` is never changed. When `formatValue` returns
  `undefined`, the value is built exactly as before. Works for entity states and for attributes.
- `FieldView` gains `textual?: boolean`, set when a `text` format was applied.
- `parseField` keeps the new keys when it normalises an entry (object entries already pass through; add a
  test for `key: "stars:attr"` with a format).
- Tests in `src/core/fields.test.ts`: number decimals on entity and attribute, unit override, text format
  of `1500` (shows `1500`, not `1.5k`), date styles, fallback for text under `number`, `unknown` still
  dropped, `raw` unchanged, no format → identical view.

### Task 3: Cell formats and actions in the devices card

Edit `src/cards/generic/devices/card.ts`, tests in `card.test.ts`.

- `columnAlignment`: an explicit `align` still wins; otherwise a `text` format aligns left; otherwise
  as today.
- Each cell that has a view (and, for the `ci_state` status dot too) gets a tap action and a hold
  action. The effective tap action is `spec.tap_action ?? { action: "more-info" }`; the hold action is
  `spec.hold_action`. The cell's default entity is the column's own sensor key (`resolveActionEntity`
  with `defaultKey = spec.key`); an `entity` in the action still picks another sensor key of the device.
  `ActionContext` and placeholders work as for the name.
- A cell is wrapped like the name is: reuse the gesture markup of `renderName` through one shared
  private helper (no copy of the pointer / keyboard handlers). With an active tap action the wrapper is a
  focusable `role="button"`; with only a hold action it is not. Trackers are kept in a map keyed by
  device id and column id, created lazily like `tracker()`, and read the latest target when they fire.
- A cell without a view, with `tap_action: { action: none }` and no hold, or with an action that has no
  resolvable entity, renders exactly as before and does nothing.
- Tests: default tap opens more-info for the cell's own entity (event `hass-more-info` with that entity
  id), `tap_action: none` disables it, `hold_action` with `fire-dom-event` fires `ll-custom` with the
  placeholders replaced, a hold does not also tap, a missing cell does nothing, the name's actions and
  the sort order are unaffected, `text` format left-aligns a numeric column, formatted values show and
  sorting still uses the raw value.

### Task 4: Visual editor for column format and cell actions

Edit `src/core/editor.ts` (`fieldsSelectorFromOptions`, the entry conversion) and the devices editor;
tests in `src/core/editor.test.ts` and `src/cards/generic/devices/editor.test.ts`; strings in
`src/core/locales/en.ts` and `de.ts`.

- For the devices card columns (the existing `withAlign` path), the column entry form gains:
  `format_type` (dropdown: none, number, text, date), `format_decimals` (number box 0–10),
  `format_grouping` (switch), `format_unit` (text), `format_style` (dropdown: short, long, relative),
  `tap_action` and `hold_action` (dropdown: default, none, more-info, fire-dom-event).
- The stored config keeps the nested shape (`format: { type, decimals, … }`, `tap_action: { action }`).
  Convert flat form keys to nested config on change and back on load, next to `toFormEntry` /
  `cleanEntries`. `format_type: none` and `default` remove the option; keys that do not belong to the
  chosen type are dropped.
- A YAML-only `fire-dom-event` object (extra keys such as `browser_mod`) and a `format` object survive an
  editor round trip untouched when the user changes something else.
- English and German labels for every new field and option.
- Tests: load flattens, change nests, `none` removes, YAML-only action object preserved, other columns
  unaffected, device card editor (`fieldsSelector` without the column options) unchanged.

### Task 5: Docs, changelog, bundle

- `docs/cards/hoc-devices-card.md`: document `format` (all types and options, fallback behaviour),
  per-column `tap_action` / `hold_action` (default more-info, `none`, `entity`, placeholders), alignment
  of `text` columns, with one YAML example each.
- `CHANGELOG.md`: entries under Unreleased (Added), following the existing style.
- Run `npm run build` so the tracked `dist/ha-house-of-cards.js` matches the sources.
- Run the full verification (`npm test`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`).

## Review focus

- Sorting by a formatted column still uses raw numbers/ISO strings.
- A hold on a cell must not also run the tap, and must not sort the column.
- `unknown` / `unavailable` / non-numeric values never throw and never open an empty dialog.
- Columns with no new options render byte-identically to before.
