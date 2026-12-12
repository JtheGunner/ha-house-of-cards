# HHOC-24 Column Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Edit a devices card column in its own sectioned view that shows only the format fields fitting the column's data type.

**Architecture:** Pure functions translate between a column's config and a flat `ha-form` data object and build the form schema. A new element `hoc-columns-editor` renders the column list and the sub-view. It replaces the Home Assistant object selector for `columns` in the devices editor.

**Tech Stack:** TypeScript, Lit 3, Vitest with happy-dom, Home Assistant `ha-form` / `ha-sortable`.

**Spec:** `docs/plans/HHOC-24-design.md`

## Global Constraints

- Home Assistant 2026.9.0 or later (`hacs.json`); no new dependencies.
- Existing YAML keeps working; keys only YAML knows are never lost.
- A column without `format` renders exactly as before.
- The one visible change: format `number` without `grouping` uses `'`.
- UI labels exist in `en` and `de`.
- Every task ends green: `npm test`, `npm run typecheck`, `npm run lint`,
  `npx prettier --check src docs`.
- `dist/` is committed and CI fails if it is stale: every commit that changes shipped code runs
  `npm run build` first and includes `dist/`.

## Review Focus

- Separator text such as `$&` or a space is inserted literally (Task 1).
- Abbreviating negative values and values just below a step (`-12500`, `999999`) (Task 1).
- "Unchanged" with only a separator does not round a long decimal number (Task 1).
- The first device is `unavailable`, a later one has the value: the type is still detected (Task 3).
- A column written as a plain string stays a string until something changes (Task 4).

Only checkable in a real Home Assistant: `ha-sortable` is defined for the card editor, and opened or
closed sections stay that way while editing.

---

### Task 1: Format model

**Files:** Modify `src/core/format.ts`; test `src/core/format.test.ts`

**Interfaces — produces:**

```ts
export type DateStyle = "short" | "long" | "relative";
/** A column's `format` as written in the config. */
export interface FormatConfig {
  type?: "number" | "text" | "date";
  decimals?: number;
  grouping?: boolean | string;
  abbreviate?: boolean;
  unit?: string;
  style?: DateStyle;
}
export type ColumnFormat =
  | {
      type: "number";
      decimals?: number;
      grouping: boolean | string;
      abbreviate?: true;
      unit?: string;
    }
  | { type: "text"; unit?: string }
  | { type: "date"; style: DateStyle }
  | {
      type: "auto";
      decimals?: number;
      grouping?: boolean | string;
      unit?: string;
      style?: DateStyle;
    };
export type ValueKind = "number" | "text" | "date";
export function valueKind(raw: number | string): ValueKind;
export const DEFAULT_SEPARATOR = "'";
// parseColumnFormat(value: unknown): ColumnFormat | undefined      (signature unchanged)
// formatValue(format, raw, language, now?): string | undefined     (signature unchanged)
```

Parsing rules: `grouping` `""` or `false` → `false`; a string or `true` is kept; anything else counts
as absent. Absent means `"'"` for `number` and stays absent for `auto`. `number` without
`abbreviate: true` defaults `decimals` to `0`; with it, `decimals` stays absent. A missing `type`
gives `auto` only if `decimals`, `grouping`, `unit` or `style` is valid. An unknown `type` (also
`"auto"`) gives `undefined`.

- [ ] **Step 1: Write the failing tests**

```ts
const fmt = (config: object) => parseColumnFormat(config)!;
const num = (o: object = {}) => fmt({ type: "number", ...o });

it("separates thousands with an apostrophe by default", () => {
  expect(formatValue(num(), 12500, "en")).toBe("12'500");
  expect(formatValue(num({ decimals: 2 }), 1234.5, "de")).toBe("1'234,50");
  expect(formatValue(num(), -1234567, "en")).toBe("-1'234'567");
});

it("keeps the old meaning of a boolean grouping and takes any text", () => {
  expect(formatValue(num({ grouping: true }), 12500, "en")).toBe("12,500");
  expect(formatValue(num({ grouping: false }), 12500, "en")).toBe("12500");
  expect(formatValue(num({ grouping: "" }), 12500, "en")).toBe("12500");
  expect(formatValue(num({ grouping: " " }), 12500, "en")).toBe("12 500");
  expect(formatValue(num({ grouping: "$&" }), 12500, "en")).toBe("12$&500");
  expect(formatValue(num(), 1000, "es")).toBe("1'000");
});

it("abbreviates thousands on request", () => {
  const short = num({ abbreviate: true });
  expect(formatValue(short, 12500, "en")).toBe("12.5k");
  expect(formatValue(short, 12500, "de")).toBe("12,5k");
  expect(formatValue(short, 12999, "en")).toBe("13k");
  expect(formatValue(short, -12500, "en")).toBe("-12.5k");
  expect(formatValue(short, 999999, "en")).toBe("1000k");
  expect(formatValue(short, 999, "en")).toBe("999");
  expect(formatValue(num({ abbreviate: true, decimals: 0 }), 12500, "en")).toBe("13k");
});

it("leaves a number untouched when unchanged has no number option", () => {
  expect(formatValue(fmt({ unit: "x" }), 12500, "en")).toBeUndefined();
});

it("writes a number in full when unchanged has one", () => {
  expect(formatValue(fmt({ grouping: "'" }), 1234.56789, "en")).toBe("1'234.56789");
  expect(formatValue(fmt({ decimals: 1 }), 12500, "en")).toBe("12500.0");
});

it("applies a date style when unchanged", () => {
  const iso = "2026-12-01T10:00:00Z";
  expect(formatValue(fmt({ style: "long" }), iso, "en")).toBe(
    formatValue(fmt({ type: "date", style: "long" }), iso, "en"),
  );
  expect(formatValue(fmt({ style: "long" }), "text", "en")).toBeUndefined();
});

it("ignores unknown types and an empty format", () => {
  expect(parseColumnFormat({ type: "auto", decimals: 1 })).toBeUndefined();
  expect(parseColumnFormat({})).toBeUndefined();
});

it("tells the kind of a value", () => {
  expect(valueKind("12.5")).toBe("number");
  expect(valueKind("2026-12-01")).toBe("date");
  expect(valueKind("Release 1")).toBe("text");
});
```

Adapt the old expectations that change: the number defaults now give `grouping: "'"`,
`grouping: "yes"` is a separator (use `5` for the invalid case), and the unformatted-thousands
assertion moves to `grouping: false`.

- [ ] **Step 2: Run `npx vitest run src/core/format.test.ts`** — expected: FAIL
- [ ] **Step 3: Implement.** For a text separator use `Intl.NumberFormat#formatToParts` with
      `useGrouping: true` and swap the `group` parts. "Unchanged" without `decimals` uses
      `maximumFractionDigits: 20`. `valueKind` and the date branch share one ISO test.
- [ ] **Step 4: Run the same command** — expected: PASS
- [ ] **Step 5: Build and commit** (with `dist/`) `feat: add text separator, abbreviation and unchanged adjustments to column formats`

---

### Task 2: Apply the new formats to values

**Files:** Modify `src/core/fields.ts` (`FieldSpec.format` becomes `FormatConfig`, `buildFieldViews`);
test `src/core/fields.test.ts`

**Interfaces — consumes:** `parseColumnFormat`, `formatValue`, `valueKind`.

The `unit` override applies: `number` — when the value fits; `text` — always; `auto` — when
`valueKind(raw)` is not `date`, even if the text stays as it was.

- [ ] **Step 1: Write the failing tests** (in "buildFieldViews with a column format")

```ts
it("keeps the abbreviation when unchanged only sets a unit", () => {
  const [view] = views([entity("stars", "12500")], [{ key: "stars", format: { unit: "x" } }]);
  expect(view).toMatchObject({ value: "12.5k", unit: "x" });
});

it("writes the number in full once unchanged sets a separator", () => {
  const [view] = views([entity("stars", "12500")], [{ key: "stars", format: { grouping: "'" } }]);
  expect(view?.value).toBe("12'500");
});

it("overrides the unit of a text format", () => {
  const [view] = views(
    [entity("stars", "7", { unit_of_measurement: "d" })],
    [{ key: "stars", format: { type: "text", unit: "days" } }],
  );
  expect(view?.unit).toBe("days");
});

it("ignores a unit for a date left unchanged", () => {
  const [view] = views(
    [entity("latest_release", "2026-12-01")],
    [{ key: "latest_release", format: { unit: "x" } }],
  );
  expect(view?.unit).toBeUndefined();
});
```

- [ ] **Step 2: Run `npx vitest run src/core/fields.test.ts`** — expected: FAIL
- [ ] **Step 3: Implement** the unit rule in `buildFieldViews`
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected: PASS
- [ ] **Step 5: Build and commit** (with `dist/`) `feat: apply unit and unchanged adjustments to column values`

---

### Task 3: Type detection for a column

**Files:** Modify `src/core/fields.ts`; test `src/core/fields.test.ts`

**Interfaces — produces:**

```ts
export function detectColumnKind(
  hass: HomeAssistant,
  deviceIds: string[],
  key: string,
  attribute?: string,
): ValueKind | undefined;
```

Order as in the spec: first device with a non-missing value (`valueKind`; a non-string, non-number
attribute is `text`). Without any value, for a state only: device class `timestamp` or `date` →
`date`; `unit_of_measurement` or `state_class` → `number`; otherwise `undefined`.

- [ ] **Step 1: Write the failing tests**

```ts
describe("detectColumnKind", () => {
  const twoDevices = (a: string, b: string, attributes: Record<string, unknown> = {}) =>
    fixtureHass({
      devices: [
        { id: "a", name: "a" },
        { id: "b", name: "b" },
      ],
      entities: [
        { platform: "x", deviceId: "a", translationKey: "s", state: a, attributes },
        { platform: "x", deviceId: "b", translationKey: "s", state: b, attributes },
      ],
    });
  const kind = (hass: HomeAssistant, attribute?: string) =>
    detectColumnKind(hass, ["a", "b"], "s", attribute);

  it("takes the first device that has a value", () => {
    expect(kind(twoDevices("unavailable", "12"))).toBe("number");
    expect(kind(twoDevices("2026-12-01", "x"))).toBe("date");
    expect(kind(twoDevices("passing", "1"))).toBe("text");
  });

  it("looks at the attribute", () => {
    expect(kind(twoDevices("x", "x", { n: 3 }), "n")).toBe("number");
    expect(kind(twoDevices("x", "x"), "n")).toBeUndefined();
  });

  it("falls back to what the sensor declares", () => {
    const missing = (attributes: Record<string, unknown>) =>
      kind(twoDevices("unavailable", "unknown", attributes));
    expect(missing({ device_class: "timestamp" })).toBe("date");
    expect(missing({ unit_of_measurement: "d" })).toBe("number");
    expect(missing({})).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run `npx vitest run src/core/fields.test.ts`** — expected: FAIL
- [ ] **Step 3: Implement** with `resolveDeviceEntities` per device
- [ ] **Step 4: Run the same command** — expected: PASS
- [ ] **Step 5: Build and commit** (with `dist/`) `feat: detect the data type of a column`

---

### Task 4: Column form data and schema

**Files:** Create `src/core/column-form.ts`, `src/core/column-form.test.ts`; modify
`src/core/editor.ts` (`FormSchemaItem` gets `type?: "grid" | "expandable"`, `flatten?`, `expanded?`,
`title?`), `src/core/i18n.ts`, `src/core/locales/en.ts`, `de.ts`

**Interfaces — consumes:** `FormatConfig`, `ValueKind`, `DEFAULT_SEPARATOR`, `choiceSelector`,
`editorLabel`. **Produces:**

```ts
export type ColumnForm = Record<string, unknown>;
export function columnToForm(entry: FieldConfig | undefined, language: string): ColumnForm;
export function columnFromForm(
  data: ColumnForm,
  previous: FieldConfig | undefined,
  language: string,
): FieldConfig | undefined; // undefined: no sensor yet
export function columnSchema(
  hass: HomeAssistant | undefined,
  options: FieldOption[],
  data: ColumnForm,
  detected: ValueKind | undefined,
): FormSchemaItem[];
```

Form keys: `key` (`sensor` or `sensor:attribute`), `name`, `icon`, `color`, `title_color`, `align`,
`format_type` (`none|number|text|date`), `format_decimals`, `format_abbreviate`, `format_grouping`,
`format_unit`, `format_style` (`none|short|long|relative`), `tap_action`, `hold_action`
(`default|none|more-info|fire-dom-event`).

`columnToForm` prefills `format_grouping` with `'` for `number`, `format_style` with `short` for
`date` and `none` for "unchanged"; `grouping: true` shows the language's group sign, `false` shows
empty.

`columnFromForm` starts from `previous` and writes only fields that differ from
`columnToForm(previous)`, so untouched values keep their exact raw form (including `true` / `false`,
an absent default or a string entry). A changed, emptied field is removed, except the separator of a
`number` format, which becomes `""`. When the type changes, format keys the new type does not know
are removed: number `decimals, grouping, abbreviate, unit`; text `unit`; date `style`; unchanged
`decimals, grouping, unit, style`. A format without any key is removed. `abbreviate` is stored only
as `true`. An action is stored as `{ action }`; an unchanged kind keeps the previous object; `default`
removes it.

Schema: four `expandable` items with `flatten: true` and translated `title`:
`section_general` (expanded: `key`, `name`), `section_appearance` (`icon`, `color`, `title_color`,
`align`), `section_format` (expanded: `format_type` and the fields of the spec's table),
`section_behaviour` (`tap_action`, `hold_action`). The kind is `format_type`, or `detected` when it is
`none`. `format_style` offers `none` only for "unchanged".

Labels (`en` / `de`): `editor_section_general` General / Allgemein, `editor_section_appearance`
Appearance / Darstellung, `editor_section_format` Format / Format, `editor_section_behaviour`
Behaviour / Verhalten, `editor_format_abbreviate` Abbreviate (12.5k) / Abkürzen (12.5k),
`format_style_none` Unchanged / Unverändert, `format_detected_number` detected: number / erkannt:
Zahl, `format_detected_text` detected: text / erkannt: Text, `format_detected_date` detected: date /
erkannt: Datum, `format_detected_unknown` type not detected / Typ nicht erkannt, `column_title` Column
/ Spalte, `column_add` Add column / Spalte hinzufügen, `column_edit` Edit / Bearbeiten,
`column_delete` Delete / Löschen, `column_back` Back / Zurück.

- [ ] **Step 1: Write the failing tests**

```ts
const edit = (previous: FieldConfig | undefined, patch: ColumnForm) =>
  columnFromForm({ ...columnToForm(previous, "en"), ...patch }, previous, "en");

it("returns the previous column when nothing changed", () => {
  for (const column of [
    "stars",
    { key: "a", attribute: "n", trend: "t" },
    { key: "a", format: { type: "number", grouping: true, custom: 1 } },
  ] as FieldConfig[]) {
    expect(edit(column, {})).toBe(column);
  }
});

it("needs a sensor", () => {
  expect(edit(undefined, {})).toBeUndefined();
  expect(edit(undefined, { key: "stars" })).toEqual({ key: "stars" });
});

it("leaves the default separator out of the config", () => {
  expect(edit("s", { format_type: "number" })).toEqual({ key: "s", format: { type: "number" } });
});

it("stores an emptied separator of a number as empty", () => {
  const column = { key: "s", format: { type: "number" as const } };
  expect(edit(column, { format_grouping: undefined })).toEqual({
    key: "s",
    format: { type: "number", grouping: "" },
  });
  expect(edit(column, { format_grouping: " " })).toMatchObject({ format: { grouping: " " } });
});

it("removes an emptied separator when unchanged", () => {
  expect(edit({ key: "s", format: { grouping: "." } }, { format_grouping: undefined })).toEqual({
    key: "s",
  });
});

it("drops the keys the new type does not know", () => {
  const column = { key: "s", format: { type: "number" as const, decimals: 1, abbreviate: true } };
  expect(edit(column, { format_type: "date" })).toEqual({ key: "s", format: { type: "date" } });
  expect(edit(column, { format_type: "none" })).toEqual({ key: "s", format: { decimals: 1 } });
});

it("keeps YAML-only details through an unrelated edit", () => {
  const tap = { action: "fire-dom-event", browser_mod: { service: "x" } };
  const column = { key: "s", trend: "t", tap_action: tap };
  expect(edit(column, { name: "N" })).toEqual({ ...column, name: "N" });
});

const fields = (data: ColumnForm, detected?: ValueKind) =>
  columnSchema(undefined, [], data, detected)
    .find((s) => s.name === "section_format")!
    .schema!.map((s) => s.name);

it("shows the format fields of the chosen or detected type", () => {
  expect(fields({ format_type: "none" }, "number")).toEqual([
    "format_type",
    "format_decimals",
    "format_grouping",
    "format_unit",
  ]);
  expect(fields({ format_type: "number" })).toEqual([
    "format_type",
    "format_decimals",
    "format_abbreviate",
    "format_grouping",
    "format_unit",
  ]);
  expect(fields({ format_type: "number", format_abbreviate: true })).not.toContain(
    "format_grouping",
  );
  expect(fields({ format_type: "none" }, "date")).toEqual(["format_type", "format_style"]);
  expect(fields({ format_type: "text" }, "date")).toEqual(["format_type", "format_unit"]);
  expect(fields({ format_type: "none" })).toEqual(["format_type", "format_unit"]);
});

it("groups the fields into four sections", () => {
  expect(columnSchema(undefined, [], {}, undefined).map((s) => s.name)).toEqual([
    "section_general",
    "section_appearance",
    "section_format",
    "section_behaviour",
  ]);
});
```

- [ ] **Step 2: Run `npx vitest run src/core/column-form.test.ts`** — expected: FAIL
- [ ] **Step 3: Implement** the three functions and add the labels
- [ ] **Step 4: Run** `npm test && npm run typecheck` — expected: PASS
- [ ] **Step 5: Build and commit** (with `dist/`) `feat: add column form data and schema`

---

### Task 5: Column list and sub-view

**Files:** Create `src/cards/generic/devices/columns.ts` (element `hoc-columns-editor`); modify
`src/cards/generic/devices/editor.ts` and `editor.test.ts`, `src/core/editor.ts` and `editor.test.ts`

**Interfaces — consumes:** Task 3 and Task 4. **Produces:**

```ts
// class ColumnsEditor, <hoc-columns-editor .hass .columns: FieldConfig[] .options: FieldOption[] .deviceIds: string[]>
// event "columns-changed" { columns: FieldConfig[] }
// event "column-view"     { open: boolean }
```

Behaviour:

- List: one `.column` per entry inside `ha-sortable` (`draggable-selector=".column"`,
  `handle-selector=".handle"`, `item-moved` with `{ oldIndex, newIndex }`). Label: `name`, else the
  option label of its sensor, else the key. Buttons carry `data-action` `edit`, `delete`, `add`,
  `back` and a translated label.
- Sub-view: `ha-form` with `columnSchema`, data `columnToForm`, `computeLabel` (`key` is labelled
  "sensor") and `computeHelper` (the `format_detected_*` text on `format_type` while it is `none`).
  Stop `value-changed` from leaving the element.
- A new column lives in the element until `columnFromForm` returns a value.
- After emitting, set `this.columns` to the emitted list. A config change that removes the open index
  returns to the list.
- Devices editor: render the form in two parts around the element, hide both forms while a column is
  open, drop `columns` from the config when empty.
- Core editor: delete `columnListNames`, `flattenColumn`, `nestColumn`, `columnIdentity`,
  `matchPreviousColumns`, `nestColumns` and the `withAlign` parameter with its fields.

- [ ] **Step 1: Write the failing tests.** Replace the describe block "column format and cell
      actions"; its cases are now covered by `column-form.test.ts`. Delete the `withAlign` test in
      `src/core/editor.test.ts`. Let `mountPlain` read the schema of both forms (concatenated).

```ts
describe("hoc-devices-card-editor columns", () => {
  async function mount(columns?: unknown[]) {
    const editor = document.createElement("hoc-devices-card-editor") as DevicesEditor;
    editor.hass = fixtureHass({
      devices: [{ id: "a", name: "alpha" }],
      entities: [{ platform: "github_pulse", deviceId: "a", translationKey: "stars", state: "1" }],
    });
    editor.setConfig({ type: "custom:hoc-devices-card", devices: ["a"], columns } as never);
    const received: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (e: Event) => {
      const { config } = (e as CustomEvent).detail;
      received.push(config);
      editor.setConfig(config);
    });
    document.body.append(editor);
    await editor.updateComplete;
    const list = () => editor.shadowRoot!.querySelector("hoc-columns-editor") as ColumnsEditor;
    const settle = async () => {
      await editor.updateComplete;
      await list().updateComplete;
    };
    await settle();
    const all = (selector: string) => [
      ...list().shadowRoot!.querySelectorAll<HTMLElement>(selector),
    ];
    const click = async (action: string, index = 0) => {
      all(`[data-action="${action}"]`)[index]!.click();
      await settle();
    };
    const form = () => all("ha-form")[0] as HTMLElement & { data: Record<string, unknown> };
    const change = async (patch: Record<string, unknown>) => {
      const value = { ...form().data, ...patch };
      form().dispatchEvent(new CustomEvent("value-changed", { detail: { value } }));
      await settle();
    };
    return { editor, received, all, click, change, list, settle };
  }

  it("adds a column only once it has a sensor", async () => {
    const { received, click, change, all } = await mount();
    await click("add");
    await change({ name: "x" });
    expect(received).toEqual([]);
    await change({ key: "stars" });
    expect(received.at(-1)?.["columns"]).toEqual([{ key: "stars", name: "x" }]);
    await click("back");
    expect(all(".column")).toHaveLength(1);
  });

  it("hides the card options while a column is open", async () => {
    const { editor, click } = await mount(["stars"]);
    await click("edit");
    expect(editor.shadowRoot!.querySelectorAll("ha-form:not([hidden])")).toHaveLength(0);
    await click("back");
    expect(editor.shadowRoot!.querySelectorAll("ha-form:not([hidden])")).toHaveLength(2);
  });

  it("reorders and deletes", async () => {
    const { received, click, all, settle } = await mount(["a", "b"]);
    all("ha-sortable")[0]!.dispatchEvent(
      new CustomEvent("item-moved", { detail: { oldIndex: 0, newIndex: 1 } }),
    );
    await settle();
    expect(received.at(-1)?.["columns"]).toEqual(["b", "a"]);
    await click("delete");
    await click("delete");
    expect(received.at(-1)).not.toHaveProperty("columns");
  });

  it("tells the form what was detected", async () => {
    const { click, all } = await mount(["stars"]);
    await click("edit");
    const form = all("ha-form")[0] as HTMLElement & {
      computeHelper: (item: { name: string }) => string | undefined;
    };
    expect(form.computeHelper({ name: "format_type" })).toBe("detected: number");
  });
});
```

- [ ] **Step 2: Run `npx vitest run src/cards/generic/devices/editor.test.ts`** — expected: FAIL
- [ ] **Step 3: Implement** the element, wire it into the devices editor, remove the old code
- [ ] **Step 4: Run** `npm test && npm run typecheck && npm run lint && npm run build` — expected: PASS
- [ ] **Step 5: Build and commit** (with `dist/`) `feat: edit devices card columns in a sectioned sub-view`

---

### Task 6: Documentation

**Files:** Modify `docs/cards/hoc-devices-card.md`, `CHANGELOG.md`

- [ ] **Step 1: Card doc.** In "Formats", add the `number` options `grouping` (text or `true` /
      `false`, default `'`) and `abbreviate`, `unit` for `text`, and the format without `type`; extend the
      YAML example. Describe the column view of the visual editor.
- [ ] **Step 2: Changelog** under `[Unreleased]`: "Added" for abbreviation, free separator and
      adjustments without `type`; "Changed" for the column view and, explicitly, that number columns
      without `grouping` now show `'`.
- [ ] **Step 3: Run** `npm test && npx prettier --check src docs` — expected: PASS
- [ ] **Step 4: Commit** `docs: describe the column view and the new format options`
