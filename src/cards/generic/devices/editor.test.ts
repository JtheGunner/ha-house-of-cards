import { beforeAll, describe, expect, it } from "vitest";
import { fixtureHass } from "../../../../test/fixtures/hass";
import { registerCards } from "../../../registry";
import { devicesCardDefinition } from "./card";
import type { ColumnsEditor } from "./columns";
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
    const parts = [...editor.shadowRoot!.querySelectorAll("ha-form")] as unknown as ({
      schema: SchemaEntry[];
      data: Record<string, unknown>;
      computeLabel: (item: { name: string; selector: Record<string, unknown> }) => string;
    } & HTMLElement)[];
    const [first] = parts;
    /** The forms above and below the column list, seen as the one form of the card options. */
    const form = {
      schema: parts.flatMap((part) => part.schema),
      data: first!.data,
      computeLabel: first!.computeLabel,
      dispatchEvent: (event: Event) => first!.dispatchEvent(event),
    };
    return { form, received };
  }

  it("offers the three layouts and shows auto while unset", async () => {
    const { form } = await mountPlain({ platform: "github_pulse" });
    const select = flat(form).find((item) => item.name === "layout")?.selector as {
      select: { options: { value: string }[] };
    };
    expect(select.select.options.map((o) => o.value)).toEqual(["auto", "table", "stacked"]);
    expect(form.data["layout"]).toBe("auto");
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

    const dataOf = (form: { data: Record<string, unknown> }): Record<string, unknown> => form.data;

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

describe("hoc-devices-card-editor columns", () => {
  type ColumnFormElement = HTMLElement & {
    data: Record<string, unknown>;
    schema: SchemaEntry[];
    computeLabel: (item: { name: string }) => string;
    computeHelper: (item: { name: string }) => string | undefined;
  };

  async function mount(columns?: unknown[], language = "en") {
    const editor = document.createElement("hoc-devices-card-editor") as DevicesEditor;
    editor.hass = fixtureHass({
      language,
      devices: [{ id: "a", name: "alpha" }],
      entities: [
        { platform: "github_pulse", deviceId: "a", translationKey: "stars", state: "1" },
        {
          platform: "github_pulse",
          deviceId: "a",
          translationKey: "latest_release",
          state: "v1",
          attributes: { friendly_name: "alpha Latest release", published: "2026-01-02" },
        },
      ],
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
    const list = () => editor.shadowRoot!.querySelector<ColumnsEditor>("hoc-columns-editor")!;
    const settle = async () => {
      await editor.updateComplete;
      await list().updateComplete;
      await editor.updateComplete;
    };
    await settle();
    const all = (selector: string) => [
      ...list().shadowRoot!.querySelectorAll<HTMLElement>(selector),
    ];
    const click = async (action: string, index = 0) => {
      all(`[data-action="${action}"]`)[index]!.click();
      await settle();
    };
    const form = () => all("ha-form")[0] as ColumnFormElement;
    const change = async (patch: Record<string, unknown>) => {
      const value = { ...form().data, ...patch };
      form().dispatchEvent(new CustomEvent("value-changed", { detail: { value } }));
      await settle();
    };
    const labels = () => all(".column .label").map((label) => label.textContent?.trim());
    const openForms = () => editor.shadowRoot!.querySelectorAll("ha-form:not([hidden])").length;
    const columnsNow = () => received.at(-1)?.["columns"];
    return {
      editor,
      received,
      all,
      click,
      change,
      list,
      settle,
      form,
      labels,
      openForms,
      columnsNow,
    };
  }

  const number = { key: "stars", format: { type: "number" } };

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

  it("appends one column however often the new one changes", async () => {
    const { click, change, columnsNow } = await mount(["stars"]);
    await click("add");
    await change({ key: "latest_release" });
    await change({ name: "R" });
    expect(columnsNow()).toEqual(["stars", { key: "latest_release", name: "R" }]);
  });

  it("discards a new column that is left without a sensor", async () => {
    const { received, click, change, labels, form } = await mount(["stars"]);
    await click("add");
    await change({ name: "x" });
    await click("back");
    expect(received).toEqual([]);
    expect(labels()).toEqual(["Stars"]);
    await click("add");
    expect(form().data["name"]).toBeUndefined();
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

  it("lists a column by its name, else its sensor's label, else its key", async () => {
    const { labels } = await mount([
      { key: "stars", name: "Fans" },
      "stars",
      { key: "latest_release", attribute: "published" },
      "gone",
      { name: "" },
    ]);
    expect(labels()).toEqual(["Fans", "Stars", "Latest release › Published", "gone", ""]);
  });

  it("gives ha-sortable one container, a handle and translated buttons", async () => {
    const { all } = await mount(["stars"], "de");
    const [sortable] = all("ha-sortable");
    expect(sortable!.getAttribute("draggable-selector")).toBe(".column");
    expect(sortable!.getAttribute("handle-selector")).toBe(".handle");
    expect(sortable!.children).toHaveLength(1);
    expect(all(".column .handle")).toHaveLength(1);
    expect(all('[data-action="edit"]')[0]!.getAttribute("title")).toBe("Bearbeiten");
    expect(all('[data-action="delete"]')[0]!.getAttribute("title")).toBe("Löschen");
    expect(all('[data-action="add"]')[0]!.textContent?.trim()).toBe("Spalte hinzufügen");
  });

  it("labels the column form and calls the key the sensor", async () => {
    const { all, click, form } = await mount(["stars"]);
    await click("edit");
    expect(all('[data-action="back"]')[0]!.getAttribute("title")).toBe("Back");
    expect(form().computeLabel({ name: "key" })).toBe("Sensor");
    expect(form().computeLabel({ name: "format_abbreviate" })).toBe("Abbreviate (12.5k)");
  });

  it("keeps the events of the list and the column form inside", async () => {
    const { editor, click, change, all } = await mount(["stars", "gone"]);
    const escaped: string[] = [];
    for (const type of ["value-changed", "item-moved"]) {
      editor.addEventListener(type, () => escaped.push(type));
    }
    all("ha-sortable")[0]!.dispatchEvent(
      new CustomEvent("item-moved", {
        detail: { oldIndex: 0, newIndex: 1 },
        bubbles: true,
        composed: true,
      }),
    );
    await click("edit");
    await change({ name: "x" });
    expect(escaped).toEqual([]);
  });

  it("tells the form what was detected", async () => {
    const { click, all } = await mount(["stars"]);
    await click("edit");
    const form = all("ha-form")[0] as HTMLElement & {
      computeHelper: (item: { name: string }) => string | undefined;
    };
    expect(form.computeHelper({ name: "format_type" })).toBe("detected: number");
  });

  it("detects the attribute of a sensor and follows a changed sensor", async () => {
    const { click, change, form } = await mount(["latest_release:published"]);
    await click("edit");
    expect(form().computeHelper({ name: "format_type" })).toBe("detected: date");
    expect(form().computeHelper({ name: "name" })).toBeUndefined();
    await change({ key: "latest_release" });
    expect(form().computeHelper({ name: "format_type" })).toBe("detected: text");
    await change({ format_type: "text" });
    expect(form().computeHelper({ name: "format_type" })).toBeUndefined();
  });

  it("offers the separator as a text and keeps it through other edits", async () => {
    const format = { grouping: "." };
    const { click, change, form, columnsNow, editor } = await mount([{ key: "stars", format }]);
    const cardForm = editor.shadowRoot!.querySelector("ha-form") as ColumnFormElement;
    cardForm.dispatchEvent(
      new CustomEvent("value-changed", {
        detail: { value: { ...cardForm.data, name: "Repositories" } },
      }),
    );
    expect(columnsNow()).toEqual([{ key: "stars", format }]);
    await click("edit");
    const fields = form().schema.flatMap((section) => section.schema ?? []);
    expect(fields.find((field) => field.name === "format_grouping")?.selector).toEqual({
      text: {},
    });
    await change({ name: "N" });
    expect(columnsNow()).toEqual([{ key: "stars", name: "N", format }]);
  });

  it("keeps what only YAML knows through edits, moves and deletes", async () => {
    const tap = { action: "fire-dom-event", browser_mod: { service: "browser_mod.popup" } };
    const first = { key: "stars", trend: "t", format: { type: "number", custom: 1 } };
    const second = { key: "stars", tap_action: tap };
    const { click, change, columnsNow } = await mount([first, second]);
    await click("edit", 1);
    await change({ name: "N" });
    expect(columnsNow()).toEqual([first, { ...second, name: "N" }]);
    await click("back");
    await click("delete");
    expect(columnsNow()).toEqual([{ ...second, name: "N" }]);
  });

  describe("a column without a sensor", () => {
    it("shows the defaults of a number and a date in a new column", async () => {
      const { received, click, change, form, columnsNow } = await mount();
      await click("add");
      await change({ format_type: "date" });
      expect(form().data["format_style"]).toBe("short");
      await change({ format_type: "number" });
      expect(form().data["format_grouping"]).toBe("'");
      expect(received).toEqual([]);
      await change({ key: "stars" });
      expect(columnsNow()).toEqual([number]);
    });

    it("keeps an emptied separator", async () => {
      const { click, change, form, columnsNow } = await mount();
      await click("add");
      await change({ format_type: "number" });
      await change({ format_grouping: "" });
      expect(form().data["format_grouping"]).toBe("");
      await change({ key: "stars" });
      expect(columnsNow()).toEqual([{ key: "stars", format: { type: "number", grouping: "" } }]);
    });

    it("forgets abbreviate when the format changes", async () => {
      const { click, change, form, columnsNow } = await mount();
      await click("add");
      await change({ format_type: "number" });
      await change({ format_abbreviate: true });
      await change({ format_type: "text" });
      expect(form().data["format_abbreviate"]).toBe(false);
      await change({ key: "stars" });
      expect(columnsNow()).toEqual([{ key: "stars", format: { type: "text" } }]);
    });

    it("keeps the form of an existing column whose sensor was cleared", async () => {
      const column = { key: "stars", trend: "t", format: { type: "number", custom: 1 } };
      const { received, click, change, form, columnsNow } = await mount([column]);
      await click("edit");
      await change({ key: undefined });
      expect(form().data["key"]).toBeUndefined();
      await change({ name: "N" });
      await change({ format_type: "date" });
      expect(received).toEqual([]);
      expect(form().data).toMatchObject({ name: "N", format_style: "short" });
      expect(form().data["key"]).toBeUndefined();
      await change({ key: "latest_release:published" });
      expect(columnsNow()).toEqual([
        {
          key: "latest_release:published",
          trend: "t",
          name: "N",
          format: { type: "date", custom: 1 },
        },
      ]);
    });

    it("leaves the column as it was when it is closed", async () => {
      const { received, click, change, form, labels } = await mount(["stars"]);
      await click("edit");
      await change({ key: "" });
      await click("back");
      expect(received).toEqual([]);
      expect(labels()).toEqual(["Stars"]);
      await click("edit");
      expect(form().data["key"]).toBe("stars");
    });
  });

  describe("store, reload and edit again", () => {
    it("takes an emptied separator and the retyped one", async () => {
      const { click, change, form, columnsNow } = await mount([number]);
      await click("edit");
      await change({ format_grouping: "" });
      expect(columnsNow()).toEqual([{ key: "stars", format: { type: "number", grouping: "" } }]);
      expect(form().data["format_grouping"]).toBe("");
      await change({ format_grouping: "'" });
      expect(columnsNow()).toEqual([{ key: "stars", format: { type: "number", grouping: "'" } }]);
      expect(form().data["format_grouping"]).toBe("'");
    });

    it("returns from unchanged to a number with the default separator", async () => {
      const { click, change, form, columnsNow } = await mount([number]);
      await click("edit");
      await change({ format_type: "none" });
      expect(columnsNow()).toEqual([{ key: "stars" }]);
      expect(form().data["format_grouping"]).toBeUndefined();
      await change({ format_type: "number" });
      expect(columnsNow()).toEqual([number]);
      expect(form().data["format_grouping"]).toBe("'");
    });

    it.each([" ", ""])("keeps the separator %j from number to unchanged and back", async (sign) => {
      const format = { type: "number", grouping: sign };
      const { click, change, form, columnsNow } = await mount([{ key: "stars", format }]);
      await click("edit");
      await change({ format_type: "none" });
      expect(columnsNow()).toEqual([{ key: "stars", format: { grouping: sign } }]);
      await change({ format_type: "number" });
      expect(columnsNow()).toEqual([{ key: "stars", format }]);
      expect(form().data["format_grouping"]).toBe(sign);
    });
  });

  describe("a config that changes from outside", () => {
    const config = (columns: unknown[]) =>
      ({ type: "custom:hoc-devices-card", devices: ["a"], columns }) as never;

    it("returns to the list when the open column is gone", async () => {
      const { editor, click, settle, labels, openForms } = await mount(["stars", "gone"]);
      await click("edit", 1);
      editor.setConfig(config(["stars"]));
      await settle();
      expect(labels()).toEqual(["Stars"]);
      expect(openForms()).toBe(2);
    });

    it("drops the unsaved form of a column that was replaced", async () => {
      const { editor, click, change, settle, form } = await mount(["stars"]);
      await click("edit");
      await change({ key: undefined });
      editor.setConfig(config(["latest_release"]));
      await settle();
      expect(form().data["key"]).toBe("latest_release");
    });

    it("keeps the unsaved form when the same columns arrive again", async () => {
      const { editor, click, change, settle, form } = await mount(["stars"]);
      await click("edit");
      await change({ key: undefined });
      editor.setConfig(config(["stars"]));
      await settle();
      expect(form().data["key"]).toBeUndefined();
    });
  });
});
