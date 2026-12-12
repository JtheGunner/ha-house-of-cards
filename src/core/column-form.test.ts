import { describe, expect, it } from "vitest";
import {
  columnFromForm,
  columnSchema,
  columnToForm,
  mergeForm,
  type ColumnForm,
} from "./column-form";
import type { FormSchemaItem } from "./editor";
import type { FieldConfig } from "./fields";
import type { ValueKind } from "./format";

const edit = (previous: FieldConfig | undefined, patch: ColumnForm) =>
  columnFromForm({ ...columnToForm(previous, "en"), ...patch }, previous, "en");

describe("columnToForm", () => {
  it("gives a new column the unchanged format and the default actions", () => {
    expect(columnToForm(undefined, "en")).toMatchObject({
      format_type: "none",
      format_style: "none",
      tap_action: "default",
      hold_action: "default",
    });
    expect(columnToForm(undefined, "en").key).toBeUndefined();
    expect(columnToForm(undefined, "en").format_grouping).toBeUndefined();
  });

  it("joins the sensor and its attribute", () => {
    expect(columnToForm("a:n", "en").key).toBe("a:n");
    expect(columnToForm({ key: "a", attribute: "n" }, "en").key).toBe("a:n");
  });

  it("flattens the format and the actions", () => {
    const column: FieldConfig = {
      key: "a",
      name: "N",
      icon: "mdi:star",
      color: "red",
      title_color: "blue",
      align: "left",
      format: { type: "number", decimals: 2, abbreviate: true, unit: "CHF" },
      tap_action: { action: "more-info" },
    };
    expect(columnToForm(column, "en")).toMatchObject({
      name: "N",
      icon: "mdi:star",
      color: "red",
      title_color: "blue",
      align: "left",
      format_type: "number",
      format_decimals: 2,
      format_abbreviate: true,
      format_unit: "CHF",
      tap_action: "more-info",
      hold_action: "default",
    });
  });

  it("prefills the separator of a number and the style of a date", () => {
    expect(columnToForm({ key: "a", format: { type: "number" } }, "en").format_grouping).toBe("'");
    expect(columnToForm({ key: "a", format: { type: "date" } }, "en").format_style).toBe("short");
  });

  it.each([
    ["en", ","],
    ["de", "."],
  ])("shows the group sign of %s for a grouping that is on", (language, sign) => {
    const column = { key: "a", format: { type: "number" as const, grouping: true } };
    expect(columnToForm(column, language).format_grouping).toBe(sign);
  });

  it("shows no separator for a grouping that is off", () => {
    const column = { key: "a", format: { type: "number" as const, grouping: false } };
    expect(columnToForm(column, "en").format_grouping).toBe("");
  });

  it("shows an unknown format type as unchanged", () => {
    const column = { key: "a", format: { type: "money" } } as unknown as FieldConfig;
    expect(columnToForm(column, "en").format_type).toBe("none");
  });
});

describe("columnFromForm", () => {
  it("returns the previous column when nothing changed", () => {
    for (const column of [
      "stars",
      { key: "a", attribute: "n", trend: "t" },
      { key: "a", format: { type: "number", grouping: true, custom: 1 } },
      { key: "a", format: { type: "money", decimals: 1 } },
      { key: "a", format: { grouping: false, abbreviate: false } },
      { key: "a", format: "number", tap_action: { entity: "b" } },
    ] as unknown as FieldConfig[]) {
      expect(edit(column, {})).toBe(column);
    }
  });

  it("needs a sensor", () => {
    expect(edit(undefined, {})).toBeUndefined();
    expect(edit(undefined, { key: "stars" })).toEqual({ key: "stars" });
    expect(edit("stars", { key: undefined })).toBeUndefined();
  });

  it("drops a separate attribute when the sensor changes", () => {
    const column = { key: "a", attribute: "n", trend: "t" };
    expect(edit(column, { key: "b" })).toEqual({ key: "b", trend: "t" });
    expect(edit(column, { name: "N" })).toEqual({ ...column, name: "N" });
  });

  it("removes an emptied field", () => {
    expect(edit({ key: "s", name: "N", icon: "mdi:star" }, { name: "" })).toEqual({
      key: "s",
      icon: "mdi:star",
    });
    const column = { key: "s", format: { type: "number" as const, decimals: 2, unit: "CHF" } };
    expect(edit(column, { format_decimals: undefined, format_unit: "" })).toEqual({
      key: "s",
      format: { type: "number" },
    });
  });

  it("keeps zero decimals", () => {
    expect(edit("s", { format_type: "number", format_decimals: 0 })).toEqual({
      key: "s",
      format: { type: "number", decimals: 0 },
    });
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

  it("stores abbreviate only while it is on", () => {
    const column = { key: "s", format: { type: "number" as const, abbreviate: true } };
    expect(edit(column, { format_abbreviate: false })).toEqual({
      key: "s",
      format: { type: "number" },
    });
  });

  it("stores a date style and removes it again when unchanged", () => {
    expect(edit("s", { format_style: "long" })).toEqual({ key: "s", format: { style: "long" } });
    expect(edit({ key: "s", format: { style: "long" } }, { format_style: "none" })).toEqual({
      key: "s",
    });
  });

  it("treats a cleared format dropdown like unchanged", () => {
    const column = { key: "s", format: { abbreviate: true } };
    expect(edit(column, { format_type: undefined })).toBe(column);
    expect(edit(column, { format_type: undefined, name: "N" })).toEqual({ ...column, name: "N" });
  });

  it("drops the keys the new type does not know", () => {
    const column = { key: "s", format: { type: "number" as const, decimals: 1, abbreviate: true } };
    expect(edit(column, { format_type: "date" })).toEqual({ key: "s", format: { type: "date" } });
    expect(edit(column, { format_type: "none" })).toEqual({ key: "s", format: { decimals: 1 } });
  });

  it("keeps format keys only YAML knows when the type changes", () => {
    const column = { key: "s", format: { type: "number", custom: 1 } } as unknown as FieldConfig;
    expect(edit(column, { format_type: "text" })).toEqual({
      key: "s",
      format: { type: "text", custom: 1 },
    });
  });

  it("drops an unknown format type once a format field changes", () => {
    const column = { key: "s", format: { type: "money", custom: 1 } } as unknown as FieldConfig;
    expect(edit(column, { name: "N" })).toEqual({ ...(column as object), name: "N" });
    expect(edit(column, { format_unit: "CHF" })).toEqual({
      key: "s",
      format: { custom: 1, unit: "CHF" },
    });
  });

  it("stores a chosen action and removes a default one", () => {
    expect(edit("s", { tap_action: "more-info", hold_action: "none" })).toEqual({
      key: "s",
      tap_action: { action: "more-info" },
      hold_action: { action: "none" },
    });
    expect(
      edit({ key: "s", tap_action: { action: "more-info" } }, { tap_action: "default" }),
    ).toEqual({ key: "s" });
  });

  it("keeps YAML-only details through an unrelated edit", () => {
    const tap = { action: "fire-dom-event", browser_mod: { service: "x" } };
    const column = { key: "s", trend: "t", tap_action: tap } as FieldConfig;
    expect(edit(column, { name: "N" })).toEqual({ ...(column as object), name: "N" });
  });

  it("does not change the previous column", () => {
    const column = { key: "s", format: { type: "number" as const, decimals: 1 } };
    edit(column, { format_type: "date", name: "N" });
    expect(column).toEqual({ key: "s", format: { type: "number", decimals: 1 } });
  });
});

describe("mergeForm", () => {
  it("writes the changed fields into a column that has no sensor yet", () => {
    const data = { ...columnToForm(undefined, "en"), name: "N", format_type: "number" };
    expect(mergeForm(data, undefined, "en")).toEqual({ name: "N", format: { type: "number" } });
  });

  it("returns the previous column when nothing changed", () => {
    expect(mergeForm(columnToForm(undefined, "en"), undefined, "en")).toBeUndefined();
  });
});

describe("columnSchema", () => {
  const sections = (data: ColumnForm, detected?: ValueKind) =>
    columnSchema(undefined, [], data, detected);
  const section = (name: string, data: ColumnForm = {}, detected?: ValueKind) =>
    sections(data, detected).find((item) => item.name === name)!;
  const fields = (data: ColumnForm, detected?: ValueKind) =>
    section("section_format", data, detected).schema!.map((item) => item.name);
  const styles = (data: ColumnForm, detected?: ValueKind) => {
    const item = section("section_format", data, detected).schema!.find(
      (field) => field.name === "format_style",
    )!;
    const { select } = item.selector as { select: { options: { value: string }[] } };
    return select.options.map((option) => option.value);
  };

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
    expect(fields({ format_type: "none", format_abbreviate: true }, "number")).toContain(
      "format_grouping",
    );
    expect(fields({ format_type: "none" }, "date")).toEqual(["format_type", "format_style"]);
    expect(fields({ format_type: "text" }, "date")).toEqual(["format_type", "format_unit"]);
    expect(fields({ format_type: "none" })).toEqual(["format_type", "format_unit"]);
  });

  it("offers an unchanged date style only for the unchanged format", () => {
    expect(styles({ format_type: "none" }, "date")).toEqual(["none", "short", "long", "relative"]);
    expect(styles({ format_type: "date" })).toEqual(["short", "long", "relative"]);
  });

  it("groups the fields into four sections", () => {
    expect(sections({}).map((item) => item.name)).toEqual([
      "section_general",
      "section_appearance",
      "section_format",
      "section_behaviour",
    ]);
    const names = (name: string) => section(name).schema!.map((item) => item.name);
    expect(names("section_general")).toEqual(["key", "name"]);
    expect(names("section_appearance")).toEqual(["icon", "color", "title_color", "align"]);
    expect(names("section_behaviour")).toEqual(["tap_action", "hold_action"]);
  });

  it("makes each section a flat expandable and opens general and format", () => {
    for (const item of sections({})) {
      expect(item).toMatchObject({ type: "expandable", flatten: true });
      // ha-form renders anything with a `selector` as a selector.
      expect(item).not.toHaveProperty("selector");
    }
    expect(sections({}).map((item) => Boolean(item.expanded))).toEqual([true, false, true, false]);
  });

  it.each([
    ["en", ["General", "Appearance", "Format", "Behaviour"]],
    ["de", ["Allgemein", "Darstellung", "Format", "Verhalten"]],
  ])("titles the sections in %s", (language, titles) => {
    const hass = { locale: { language } } as never;
    expect(columnSchema(hass, [], {}, undefined).map((item) => item.title)).toEqual(titles);
  });

  it.each(["en", "de"])(
    "calls an unchanged date style like an unchanged format in %s",
    (language) => {
      const hass = { locale: { language } } as never;
      const format = columnSchema(hass, [], { format_type: "none" }, "date")[2]!;
      const [type, style] = format.schema!.map(
        (field) =>
          (field.selector as { select: { options: { label: string }[] } }).select.options[0]!.label,
      );
      expect(style).toBe(type);
    },
  );

  it("requires a sensor and offers the given ones", () => {
    const options = [{ value: "stars", label: "Stars" }];
    const general = columnSchema(undefined, options, {}, undefined)[0] as FormSchemaItem;
    expect(general.schema![0]).toEqual({
      name: "key",
      required: true,
      selector: { select: { mode: "dropdown", custom_value: true, options } },
    });
  });

  it("offers the default action besides the other kinds", () => {
    const [tap] = section("section_behaviour").schema!;
    const { select } = tap!.selector as { select: { options: { value: string }[] } };
    expect(select.options.map((option) => option.value)).toEqual([
      "default",
      "none",
      "more-info",
      "fire-dom-event",
    ]);
  });
});
