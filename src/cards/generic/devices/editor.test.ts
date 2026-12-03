import { beforeAll, describe, expect, it } from "vitest";
import { fixtureHass } from "../../../../test/fixtures/hass";
import { registerCards } from "../../../registry";
import { devicesCardDefinition } from "./card";
import type { DevicesEditor } from "./editor";

beforeAll(() => registerCards([devicesCardDefinition]));

interface SchemaEntry {
  name: string;
  selector: Record<string, unknown>;
  schema?: SchemaEntry[];
}

/** The schema without its rows, so a test finds an option wherever it is placed. */
const flat = (form: { schema: SchemaEntry[] }): SchemaEntry[] =>
  form.schema.flatMap((item) => item.schema ?? [item]);

describe("hoc-devices-card-editor", () => {
  it("never stores the same repository twice", async () => {
    const editor = document.createElement("hoc-devices-card-editor") as DevicesEditor;
    editor.hass = fixtureHass();
    editor.setConfig({ type: "custom:hoc-devices-card", devices: ["a"] });
    const received: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (e: Event) =>
      received.push((e as CustomEvent).detail.config),
    );
    document.body.append(editor);
    await editor.updateComplete;
    const form = editor.shadowRoot?.querySelector("ha-form") as HTMLElement;
    form.dispatchEvent(
      new CustomEvent("value-changed", { detail: { value: { devices: ["a", "b", "a"] } } }),
    );
    expect(received[0]?.devices).toEqual(["a", "b"]);
  });

  async function mountPlain(config: Record<string, unknown>, deviceName = "alpha") {
    const editor = document.createElement("hoc-devices-card-editor") as DevicesEditor;
    editor.hass = fixtureHass({
      devices: [{ id: "a", name: deviceName, configuration_url: "https://github.com/o/a" }],
      entities: [
        { platform: "github_pulse", deviceId: "a", translationKey: "stars", state: "1" },
        { platform: "youtrack", deviceId: "a", translationKey: "issues_open", state: "2" },
      ],
    });
    editor.setConfig({ type: "custom:hoc-devices-card", ...config });
    const received: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (e: Event) =>
      received.push((e as CustomEvent).detail.config),
    );
    document.body.append(editor);
    await editor.updateComplete;
    const form = editor.shadowRoot?.querySelector("ha-form") as unknown as {
      schema: SchemaEntry[];
      computeLabel: (item: { name: string; selector: Record<string, unknown> }) => string;
    } & HTMLElement;
    return { form, received };
  }

  it("offers the three layouts and shows auto while unset", async () => {
    const { form } = await mountPlain({ platform: "github_pulse" });
    const select = flat(form).find((item) => item.name === "layout")?.selector as {
      select: { options: { value: string }[] };
    };
    expect(select.select.options.map((o) => o.value)).toEqual(["auto", "table", "stacked"]);
    expect((form as unknown as { data: Record<string, unknown> }).data["layout"]).toBe("auto");
  });

  it("stores a chosen layout and drops auto", async () => {
    const { form, received } = await mountPlain({ platform: "github_pulse" });
    const choose = (layout: string) =>
      form.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { layout } } }));
    choose("stacked");
    choose("auto");
    expect(received[0]?.["layout"]).toBe("stacked");
    expect(received[1]).not.toHaveProperty("layout");
  });

  it("offers the integrations that own devices, plus a choice for none", async () => {
    const { form } = await mountPlain({});
    const select = flat(form).find((item) => item.name === "platform")?.selector as {
      select: { options: { value: string; label: string }[] };
    };
    expect(select.select.options.map((o) => o.value)).toEqual(["none", "github_pulse", "youtrack"]);
    expect(select.select.options[1]?.label).toBe("GitHub Pulse");
  });

  it("places related options side by side", async () => {
    const { form } = await mountPlain({ platform: "github_pulse" }, "owner/alpha");
    const rows = form.schema
      .filter((item) => item.schema)
      .map((item) => item.schema?.map((entry) => entry.name));
    expect(rows).toEqual([
      ["name", "device_title"],
      ["sort_by", "sort_order"],
      ["link", "shorten_names"],
      ["tap_action", "hold_action"],
    ]);
  });

  it("builds rows as plain grids without a selector", async () => {
    const { form } = await mountPlain({ platform: "github_pulse" });
    const grid = form.schema.find((item) => item.schema) as unknown as Record<string, unknown>;
    expect(grid["type"]).toBe("grid");
    expect(grid).not.toHaveProperty("selector");
  });

  it("keeps an option alone when its partner is not offered", async () => {
    const { form } = await mountPlain({ platform: "github_pulse" });
    const rows = form.schema.filter((item) => item.schema).length;
    expect(rows).toBe(3);
    expect(flat(form).map((item) => item.name)).toContain("link");
  });

  it("offers a title and a title for the name column", async () => {
    const { form } = await mountPlain({ platform: "github_pulse" });
    const names = flat(form).map((item) => item.name);
    expect(names).toContain("name");
    expect(names).toContain("device_title");
    expect(names.indexOf("device_title")).toBe(names.indexOf("name") + 1);
    const labelOf = (name: string) => form.computeLabel({ name, selector: {} });
    expect(labelOf("name")).toBe("Title");
  });

  it("offers shorten_names only when a listed name contains a slash", async () => {
    const plain = await mountPlain({ platform: "github_pulse" });
    expect(flat(plain.form).map((item) => item.name)).not.toContain("shorten_names");
    const slashed = await mountPlain({ platform: "github_pulse" }, "owner/alpha");
    expect(flat(slashed.form).map((item) => item.name)).toContain("shorten_names");
  });

  it("stores no platform when none is chosen", async () => {
    const { form, received } = await mountPlain({ platform: "youtrack" });
    form.dispatchEvent(
      new CustomEvent("value-changed", { detail: { value: { platform: "none" } } }),
    );
    expect(received[0]).not.toHaveProperty("platform");
  });

  it("shows the status rules only while the status dot is on", async () => {
    const off = await mountPlain({ platform: "github_pulse" });
    expect(flat(off.form).map((item) => item.name)).not.toContain("status");
    const on = await mountPlain({ platform: "github_pulse", show_status: true });
    expect(flat(on.form).map((item) => item.name)).toContain("status");
  });

  it("limits the device picker to the chosen integration", async () => {
    const { form } = await mountPlain({ platform: "youtrack" });
    const devices = flat(form).find((item) => item.name === "devices")?.selector as {
      device: { integration?: string; multiple: boolean };
    };
    expect(devices.device).toEqual({ multiple: true, integration: "youtrack" });
  });

  it("offers the device page as a link source", async () => {
    const { form } = await mountPlain({ platform: "github_pulse" });
    const link = flat(form).find((item) => item.name === "link")?.selector as {
      select: { options: { value: string }[] };
    };
    expect(link.select.options.map((o) => o.value)).toEqual(["none", "device"]);
  });

  describe("actions", () => {
    const optionsOf = (form: { schema: SchemaEntry[] }, name: string): string[] =>
      (
        flat(form).find((item) => item.name === name)?.selector as {
          select: { options: { value: string }[] };
        }
      ).select.options.map((o) => o.value);

    const dataOf = (form: HTMLElement): Record<string, unknown> =>
      (form as unknown as { data: Record<string, unknown> }).data;

    it("offers none and more-info for both gestures", async () => {
      const { form } = await mountPlain({ platform: "github_pulse" });
      expect(optionsOf(form, "tap_action")).toEqual(["none", "more-info"]);
      expect(optionsOf(form, "hold_action")).toEqual(["none", "more-info"]);
      expect(form.computeLabel({ name: "tap_action", selector: {} })).toBe("Tap action");
      expect(form.computeLabel({ name: "hold_action", selector: {} })).toBe("Hold action");
    });

    it("shows an action object as its kind and none when unset", async () => {
      const { form } = await mountPlain({
        platform: "github_pulse",
        tap_action: { action: "more-info", entity: "stars" },
      });
      expect(dataOf(form)["tap_action"]).toBe("more-info");
      expect(dataOf(form)["hold_action"]).toBe("none");
    });

    it("keeps the entity of an unchanged action and stores a new kind as an object", async () => {
      const { form, received } = await mountPlain({
        platform: "github_pulse",
        tap_action: { action: "more-info", entity: "stars" },
      });
      form.dispatchEvent(
        new CustomEvent("value-changed", {
          detail: { value: { tap_action: "more-info", hold_action: "more-info" } },
        }),
      );
      expect(received[0]?.["tap_action"]).toEqual({ action: "more-info", entity: "stars" });
      expect(received[0]?.["hold_action"]).toEqual({ action: "more-info" });
    });

    it("removes an action that is set to none", async () => {
      const { form, received } = await mountPlain({
        platform: "github_pulse",
        tap_action: { action: "more-info" },
      });
      form.dispatchEvent(
        new CustomEvent("value-changed", { detail: { value: { tap_action: "none" } } }),
      );
      expect(received[0]).not.toHaveProperty("tap_action");
    });

    it("leaves a YAML fire-dom-event action untouched by other edits", async () => {
      const hold = {
        action: "fire-dom-event",
        browser_mod: { service: "browser_mod.popup", data: { title: "{{ device_name }}" } },
      };
      const { form, received } = await mountPlain({ platform: "github_pulse", hold_action: hold });
      expect(optionsOf(form, "hold_action")).toEqual(["none", "more-info", "fire-dom-event"]);
      form.dispatchEvent(
        new CustomEvent("value-changed", {
          detail: { value: { hold_action: "fire-dom-event", max_height: 300 } },
        }),
      );
      expect(received[0]?.["hold_action"]).toEqual(hold);
      expect(received[0]?.["max_height"]).toBe(300);
    });
  });
});

describe("hoc-devices-card-editor filter", () => {
  const rule = { field: "stars", operator: ">", value: "1" };

  async function mountFilter(config: Record<string, unknown>) {
    const editor = document.createElement("hoc-devices-card-editor") as DevicesEditor;
    editor.hass = fixtureHass({
      devices: [
        { id: "a", name: "alpha" },
        { id: "b", name: "bravo" },
      ],
      entities: [
        { platform: "github_pulse", deviceId: "a", translationKey: "stars", state: "1" },
        { platform: "github_pulse", deviceId: "b", translationKey: "forks", state: "2" },
      ],
    });
    editor.setConfig({ type: "custom:hoc-devices-card", ...config } as never);
    const received: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (e: Event) =>
      received.push((e as CustomEvent).detail.config),
    );
    document.body.append(editor);
    await editor.updateComplete;
    const form = editor.shadowRoot?.querySelector("ha-form") as unknown as {
      data: Record<string, unknown>;
      schema: SchemaEntry[];
      computeLabel: (item: { name: string; selector: Record<string, unknown> }) => string;
    } & HTMLElement;
    const names = () => flat(form).map((item) => item.name);
    /** Submits the whole form data with changes, as ha-form does, and feeds the result back. */
    const change = async (next: Record<string, unknown>) => {
      form.dispatchEvent(
        new CustomEvent("value-changed", { detail: { value: { ...form.data, ...next } } }),
      );
      editor.setConfig(received.at(-1) as never);
      await editor.updateComplete;
      return received.at(-1) as Record<string, unknown>;
    };
    return { form, names, change };
  }

  it("offers the switch only with an integration", async () => {
    const without = await mountFilter({});
    expect(without.names()).not.toContain("selection");
    expect(without.names()).toContain("devices");
    const withPlatform = await mountFilter({ platform: "github_pulse" });
    expect(withPlatform.names()).toContain("selection");
    expect(withPlatform.names()).toContain("devices");
    expect(withPlatform.names()).not.toContain("filter");
    expect(withPlatform.form.data["selection"]).toBe("devices");
  });

  it("shows the rules instead of the devices for a configured filter", async () => {
    const { form, names } = await mountFilter({ platform: "github_pulse", filter: [rule] });
    expect(form.data["selection"]).toBe("filter");
    expect(form.data["filter_match"]).toBe("all");
    expect(names()).toContain("filter");
    expect(names()).toContain("filter_match");
    expect(names()).not.toContain("devices");
  });

  it("shows the devices when YAML holds both", async () => {
    const { form, names } = await mountFilter({
      platform: "github_pulse",
      devices: ["a"],
      filter: [rule],
    });
    expect(form.data["selection"]).toBe("devices");
    expect(names()).not.toContain("filter");
  });

  it("stays on filtering while no rule is entered and never stores the switch", async () => {
    const { form, names, change } = await mountFilter({
      platform: "github_pulse",
      devices: ["a"],
    });
    const config = await change({ selection: "filter" });
    expect(config).not.toHaveProperty("devices");
    expect(config).not.toHaveProperty("selection");
    expect(config).not.toHaveProperty("filter_match");
    expect(form.data["selection"]).toBe("filter");
    expect(names()).toContain("filter");
    const after = await change({ filter: [{}] });
    expect(after).not.toHaveProperty("filter");
    expect(form.data["selection"]).toBe("filter");
  });

  it("stays on filtering when the last configured rule is removed", async () => {
    const { form, change } = await mountFilter({ platform: "github_pulse", filter: [rule] });
    const config = await change({ filter: [] });
    expect(config).not.toHaveProperty("filter");
    expect(form.data["selection"]).toBe("filter");
  });

  it("stores rules and any, and omits all", async () => {
    const { change } = await mountFilter({ platform: "github_pulse", filter: [rule] });
    const any = await change({ filter_match: "any" });
    expect(any["filter"]).toEqual([rule]);
    expect(any["filter_match"]).toBe("any");
    const all = await change({ filter_match: "all" });
    expect(all).not.toHaveProperty("filter_match");
  });

  it("removes the filter when switching to devices", async () => {
    const { form, change } = await mountFilter({
      platform: "github_pulse",
      filter: [rule],
      filter_match: "any",
    });
    const config = await change({ selection: "devices" });
    expect(config).not.toHaveProperty("filter");
    expect(config).not.toHaveProperty("filter_match");
    expect(form.data["selection"]).toBe("devices");
  });

  it("removes the filter with the integration", async () => {
    const { change } = await mountFilter({
      platform: "github_pulse",
      filter: [rule],
      filter_match: "any",
    });
    const config = await change({ platform: "none" });
    expect(config).not.toHaveProperty("filter");
    expect(config).not.toHaveProperty("filter_match");
  });

  it("offers the sensors of every device and no status in a rule", async () => {
    const { form } = await mountFilter({ platform: "github_pulse", filter: [rule] });
    const fields = (
      flat(form).find((item) => item.name === "filter")?.selector as {
        object: { fields: Record<string, { selector: { select?: { options: unknown[] } } }> };
      }
    ).object.fields;
    expect(Object.keys(fields)).toEqual(["field", "operator", "value"]);
    expect(fields["field"]?.selector.select?.options).toMatchObject([
      { value: "stars" },
      { value: "forks" },
    ]);
  });

  it("labels the filter options", async () => {
    const { form } = await mountFilter({ platform: "github_pulse", filter: [rule] });
    const labelOf = (name: string) => form.computeLabel({ name, selector: {} });
    expect(labelOf("selection")).toBe("Listed devices");
    expect(labelOf("filter")).toBe("Filter rules");
    expect(labelOf("filter_match")).toBe("A device has to match");
  });
});

describe("hoc-devices-card-editor column format and cell actions", () => {
  async function mountColumns(columns: unknown[]) {
    const editor = document.createElement("hoc-devices-card-editor") as DevicesEditor;
    editor.hass = fixtureHass({
      devices: [{ id: "a", name: "alpha" }],
      entities: [{ platform: "github_pulse", deviceId: "a", translationKey: "stars", state: "1" }],
    });
    editor.setConfig({ type: "custom:hoc-devices-card", devices: ["a"], columns } as never);
    const received: Record<string, unknown>[] = [];
    editor.addEventListener("config-changed", (e: Event) =>
      received.push((e as CustomEvent).detail.config),
    );
    document.body.append(editor);
    await editor.updateComplete;
    const form = editor.shadowRoot?.querySelector("ha-form") as unknown as {
      data: { columns: Record<string, unknown>[] };
      schema: SchemaEntry[];
    } & HTMLElement;
    const change = (next: Record<string, unknown>[]) =>
      form.dispatchEvent(
        new CustomEvent("value-changed", { detail: { value: { columns: next } } }),
      );
    return { form, received, change };
  }

  it("flattens format and actions into form keys on load", async () => {
    const { form } = await mountColumns([
      {
        key: "stars",
        format: { type: "number", decimals: 2, grouping: true, unit: "k" },
        tap_action: { action: "more-info" },
        hold_action: { action: "none" },
      },
      { key: "created", format: { type: "date", style: "long" } },
      { key: "plain" },
    ]);
    expect(form.data.columns).toEqual([
      {
        key: "stars",
        format_type: "number",
        format_decimals: 2,
        format_grouping: true,
        format_unit: "k",
        tap_action: "more-info",
        hold_action: "none",
      },
      {
        key: "created",
        format_type: "date",
        format_style: "long",
        tap_action: "default",
        hold_action: "default",
      },
      { key: "plain", format_type: "none", tap_action: "default", hold_action: "default" },
    ]);
  });

  it("nests the form keys into the config", async () => {
    const { change, received } = await mountColumns([{ key: "stars" }]);
    change([
      {
        key: "stars",
        format_type: "number",
        format_decimals: 1,
        format_grouping: true,
        format_unit: "",
        format_style: "long",
        tap_action: "more-info",
        hold_action: "none",
      },
    ]);
    expect(received[0]?.columns).toEqual([
      {
        key: "stars",
        format: { type: "number", decimals: 1, grouping: true },
        tap_action: { action: "more-info" },
        hold_action: { action: "none" },
      },
    ]);
  });

  it("removes format and actions that are set to none or default", async () => {
    const { change, received } = await mountColumns([
      { key: "stars", format: { type: "text" }, tap_action: { action: "more-info" } },
    ]);
    change([{ key: "stars", format_type: "none", tap_action: "default", hold_action: "default" }]);
    expect(received[0]?.columns).toEqual([{ key: "stars" }]);
  });

  it("keeps the keys of the chosen type only", async () => {
    const { change, received } = await mountColumns([{ key: "created" }]);
    change([{ key: "created", format_type: "date", format_style: "relative", format_decimals: 3 }]);
    expect(received[0]?.columns).toEqual([
      { key: "created", format: { type: "date", style: "relative" } },
    ]);
  });

  it("keeps a YAML action object and unrelated format keys on other edits", async () => {
    const tap = { action: "fire-dom-event", browser_mod: { service: "browser_mod.popup" } };
    const format = { type: "number", decimals: 1, custom: "kept" };
    const { change, received } = await mountColumns([
      { key: "stars", format, tap_action: tap },
      { key: "other", name: "Other" },
    ]);
    change([
      {
        key: "stars",
        name: "Stars",
        format_type: "number",
        format_decimals: 1,
        tap_action: "fire-dom-event",
        hold_action: "default",
      },
      { key: "other", name: "Other" },
    ]);
    expect(received[0]?.columns).toEqual([
      { key: "stars", name: "Stars", format, tap_action: tap },
      { key: "other", name: "Other" },
    ]);
  });

  describe("matching a column to its previous entry", () => {
    const popup = (name: string) => ({
      action: "fire-dom-event",
      browser_mod: { service: "browser_mod.popup", data: { title: name } },
    });
    const form = (key: string, extra: Record<string, unknown> = {}) => ({
      key,
      format_type: "none",
      tap_action: "default",
      hold_action: "default",
      ...extra,
    });

    it("keeps the details of the remaining column when the first one is deleted", async () => {
      const { change, received } = await mountColumns([
        { key: "a", tap_action: popup("A") },
        { key: "b", tap_action: popup("B") },
      ]);
      change([form("b", { tap_action: "fire-dom-event" })]);
      expect(received[0]?.columns).toEqual([{ key: "b", tap_action: popup("B") }]);
    });

    it("does not drop details when the previous column had another action kind", async () => {
      const { change, received } = await mountColumns([
        { key: "a", tap_action: { action: "more-info", entity: "x" } },
        { key: "b", tap_action: popup("B") },
      ]);
      change([form("b", { tap_action: "fire-dom-event" })]);
      expect(received[0]?.columns).toEqual([{ key: "b", tap_action: popup("B") }]);
    });

    it("keeps format keys only YAML knows on the right column after a delete", async () => {
      const { change, received } = await mountColumns([
        { key: "a", format: { type: "number", custom: "A" } },
        { key: "b", format: { type: "number", custom: "B" } },
      ]);
      change([form("b", { format_type: "number" })]);
      expect(received[0]?.columns).toEqual([{ key: "b", format: { type: "number", custom: "B" } }]);
    });

    it("follows the columns when they are reordered", async () => {
      const { change, received } = await mountColumns([
        { key: "a", tap_action: popup("A") },
        { key: "b:attr", tap_action: popup("B") },
      ]);
      change([
        form("b:attr", { tap_action: "fire-dom-event" }),
        form("a", { tap_action: "fire-dom-event" }),
      ]);
      expect(received[0]?.columns).toEqual([
        { key: "b:attr", tap_action: popup("B") },
        { key: "a", tap_action: popup("A") },
      ]);
    });

    it("keeps the details when the sensor of a column is changed in place", async () => {
      const { change, received } = await mountColumns([
        { key: "a", tap_action: popup("A") },
        { key: "b" },
      ]);
      change([form("c", { tap_action: "fire-dom-event" }), form("b")]);
      expect(received[0]?.columns).toEqual([{ key: "c", tap_action: popup("A") }, { key: "b" }]);
    });

    it("matches repeated keys by their order", async () => {
      const { change, received } = await mountColumns([
        { key: "a", tap_action: popup("first") },
        { key: "a", tap_action: popup("second") },
      ]);
      change([form("a", { tap_action: "fire-dom-event" })]);
      expect(received[0]?.columns).toEqual([{ key: "a", tap_action: popup("first") }]);
      change([
        form("a", { tap_action: "fire-dom-event" }),
        form("a", { tap_action: "fire-dom-event" }),
      ]);
      expect(received[1]?.columns).toEqual([
        { key: "a", tap_action: popup("first") },
        { key: "a", tap_action: popup("second") },
      ]);
    });
  });

  it("replaces a format when its type changes and an action when its kind changes", async () => {
    const { change, received } = await mountColumns([
      {
        key: "stars",
        format: { type: "number", decimals: 1, custom: "x" },
        tap_action: { action: "more-info", entity: "e" },
      },
    ]);
    change([{ key: "stars", format_type: "text", format_decimals: 1, tap_action: "none" }]);
    expect(received[0]?.columns).toEqual([
      { key: "stars", format: { type: "text" }, tap_action: { action: "none" } },
    ]);
  });

  it("offers the format and action choices in the column form", async () => {
    const { form } = await mountColumns([]);
    const columns = form.schema.find((item) => item.name === "columns");
    const fields = (
      columns?.selector as {
        object: {
          fields: Record<string, { selector: { select?: { options: { value: string }[] } } }>;
        };
      }
    ).object.fields;
    const values = (name: string) => fields[name]?.selector.select?.options.map((o) => o.value);
    expect(values("format_type")).toEqual(["none", "number", "text", "date"]);
    expect(values("format_style")).toEqual(["short", "long", "relative"]);
    expect(values("tap_action")).toEqual(["default", "none", "more-info", "fire-dom-event"]);
    expect(values("hold_action")).toEqual(["default", "none", "more-info", "fire-dom-event"]);
  });
});
