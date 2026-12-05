import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { fixtureHass, type FixtureEntity } from "../../../../test/fixtures/hass";
import { registerCards } from "../../../registry";
import { DevicesCard, devicesCardDefinition } from "./card";

beforeAll(() => registerCards([devicesCardDefinition]));

const P = "github_pulse";
interface Repo {
  id: string;
  name: string;
  stars?: string;
  ci?: string;
  commits?: string;
  release?: string;
  url?: string;
}

function repoEntities(repo: Repo): FixtureEntity[] {
  const make = (translationKey: string, state?: string): FixtureEntity => ({
    platform: P,
    deviceId: repo.id,
    translationKey,
    state,
  });
  return [
    make("stars", repo.stars),
    make("ci_state", repo.ci),
    make("commits_this_month", repo.commits),
    make("latest_release", repo.release),
  ];
}

async function mount(repos: Repo[], config: Record<string, unknown> = {}) {
  const hass = fixtureHass({
    devices: [
      { id: "account", name: "GitHub octocat" },
      ...repos.map((repo) => ({ id: repo.id, name: repo.name, configuration_url: repo.url })),
    ],
    entities: [
      { platform: P, deviceId: "account", translationKey: "contributions_this_month", state: "9" },
      ...repos.flatMap(repoEntities),
    ],
  });
  const card = document.createElement("hoc-devices-card") as DevicesCard;
  card.setConfig({
    type: "custom:hoc-devices-card",
    ...("devices" in config ? {} : { platform: P }),
    ...config,
  } as never);
  card.hass = hass;
  document.body.append(card);
  await card.updateComplete;
  const root = card.shadowRoot as ShadowRoot;
  const names = [...root.querySelectorAll("tbody tr .name")].map((el) => el.textContent?.trim());
  return { root, card, hass, names, text: root.textContent?.replace(/\s+/g, " ") ?? "" };
}

const REPOS: Repo[] = [
  { id: "r1", name: "bravo", stars: "5", ci: "success", commits: "10", release: "v1" },
  { id: "r2", name: "alpha", stars: "50", ci: "failure", commits: "2", release: "v2" },
  { id: "r3", name: "charlie", stars: "unavailable", ci: "pending", commits: "30", release: "v3" },
];

describe("hoc-devices-card filter", () => {
  const active = { field: "commits_this_month", operator: ">", value: 5 };
  const failing = { field: "ci_state", value: "failure" };

  it("lists only the devices of the integration that match", async () => {
    const { names } = await mount(REPOS, { filter: [active] });
    expect(names).toEqual(["bravo", "charlie"]);
  });

  it("requires every rule by default and one with filter_match any", async () => {
    const all = await mount(REPOS, { filter: [active, failing] });
    expect(all.names).toEqual([]);
    const any = await mount(REPOS, { filter: [active, failing], filter_match: "any" });
    expect(any.names).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("keeps the account device hidden even when it matches", async () => {
    const { names } = await mount(REPOS, {
      filter: [{ field: "contributions_this_month", operator: ">", value: 0 }],
    });
    expect(names).toEqual([]);
  });

  it("leaves out a device whose value is unavailable", async () => {
    const { names } = await mount(REPOS, {
      filter: [{ field: "stars", operator: "!=", value: "1" }],
    });
    expect(names).toEqual(["alpha", "bravo"]);
  });

  it("ignores the filter while devices are chosen", async () => {
    const { names } = await mount(REPOS, { devices: ["r2"], platform: P, filter: [active] });
    expect(names).toEqual(["alpha"]);
  });

  it("applies the filter when the devices list is empty", async () => {
    const { names } = await mount(REPOS, { devices: [], platform: P, filter: [active] });
    expect(names).toEqual(["bravo", "charlie"]);
  });

  it("ignores the filter without a platform", async () => {
    const { text } = await mount(REPOS, { devices: [], filter: [active] });
    expect(text).toContain("Choose devices or an integration");
  });

  it("lists every device for an empty filter or rules without a field", async () => {
    for (const filter of [[], [{ value: 1 }], "commits_this_month"]) {
      const { names } = await mount(REPOS, { filter });
      expect(names).toEqual(["alpha", "bravo", "charlie"]);
    }
  });

  it("says that no device matches the filter", async () => {
    const { text } = await mount(REPOS, {
      filter: [{ field: "stars", operator: ">", value: 1000 }],
    });
    expect(text).toContain("No device matches the filter");
  });

  it("says there are no devices when the integration has none", async () => {
    const { text } = await mount([], { filter: [active] });
    expect(text).toContain("No devices");
  });

  it("adds and removes rows as values change", async () => {
    const { root, card, hass } = await mount(REPOS, { filter: [active] });
    const id = "sensor.github_pulse_r2_commits_this_month";
    card.hass = {
      ...hass,
      states: { ...hass.states, [id]: { entity_id: id, state: "99", attributes: {} } },
    };
    await card.updateComplete;
    const names = [...root.querySelectorAll("tbody tr .name")].map((el) => el.textContent?.trim());
    expect(names).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("takes the default columns of an unknown integration from the unfiltered devices", async () => {
    const hass = fixtureHass({
      devices: [
        { id: "a", name: "alpha" },
        { id: "b", name: "bravo" },
      ],
      entities: [
        { platform: "other", deviceId: "a", translationKey: "first", state: "0" },
        { platform: "other", deviceId: "b", translationKey: "first", state: "1" },
        { platform: "other", deviceId: "b", translationKey: "second", state: "2" },
      ],
    });
    const card = document.createElement("hoc-devices-card") as DevicesCard;
    card.setConfig({
      type: "custom:hoc-devices-card",
      platform: "other",
      filter: [{ field: "first", value: 1 }],
    } as never);
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    const headers = card.shadowRoot?.querySelectorAll("thead th");
    expect(headers).toHaveLength(2);
  });
});

describe("hoc-devices-card", () => {
  it("all lists every repository device but not the account device", async () => {
    const { names } = await mount(REPOS);
    expect(names).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("an explicit list restricts the rows and skips unknown devices", async () => {
    const { names } = await mount(REPOS, { devices: ["r2", "gone"] });
    expect(names).toEqual(["alpha"]);
  });

  it("treats an empty devices list as every device of the platform", async () => {
    const { names } = await mount(REPOS, { devices: [], platform: P });
    expect(names).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("applies the default columns", async () => {
    const { root } = await mount(REPOS);
    const headers = [...root.querySelectorAll("thead th")].map((th) => th.textContent?.trim());
    expect(headers).toEqual(["Device", "CI", "Stars", "Commits this month", "Release"]);
  });

  describe("with localized entity names", () => {
    const Y = "youtrack";
    async function mountYouTrack(columns?: unknown[], sortBy?: string) {
      const hass = fixtureHass({
        language: "de",
        devices: [
          { id: "p1", name: "Alpha" },
          { id: "p2", name: "Beta" },
        ],
        entities: [
          {
            platform: Y,
            deviceId: "p1",
            translationKey: "issues_open",
            state: "9",
            attributes: { friendly_name: "Alpha Offene Issues" },
          },
          {
            platform: Y,
            deviceId: "p2",
            translationKey: "issues_open",
            state: "2",
            attributes: { friendly_name: "Beta Offene Issues" },
          },
        ],
      });
      const card = document.createElement("hoc-devices-card") as DevicesCard;
      card.setConfig({
        type: "custom:hoc-devices-card",
        platform: Y,
        ...(columns ? { columns } : {}),
        ...(sortBy ? { sort_by: sortBy, sort_order: "asc" } : {}),
      } as never);
      card.hass = hass;
      document.body.append(card);
      await card.updateComplete;
      const root = card.shadowRoot as ShadowRoot;
      return {
        headers: [...root.querySelectorAll("thead th")].map((th) => th.textContent?.trim()),
        names: [...root.querySelectorAll("tbody tr .name")].map((el) => el.textContent?.trim()),
      };
    }

    it("titles a column with the Home Assistant entity name, not the short label", async () => {
      const { headers } = await mountYouTrack(["issues_open"]);
      expect(headers).toEqual(["Gerät", "Offene Issues"]);
    });

    it("lets a configured column name win", async () => {
      const { headers } = await mountYouTrack([{ key: "issues_open", name: "Offen" }]);
      expect(headers).toEqual(["Gerät", "Offen"]);
    });

    it("still sorts by the stored English key", async () => {
      const { names } = await mountYouTrack(["issues_open"], "issues_open");
      expect(names).toEqual(["Beta", "Alpha"]);
    });
  });

  it("sorts by a column ascending and descending", async () => {
    const asc = await mount(REPOS, { sort_by: "commits_this_month", sort_order: "asc" });
    expect(asc.names).toEqual(["alpha", "bravo", "charlie"]);
    const desc = await mount(REPOS, { sort_by: "commits_this_month", sort_order: "desc" });
    expect(desc.names).toEqual(["charlie", "bravo", "alpha"]);
  });

  it("sorts non-numeric values last in both directions", async () => {
    const asc = await mount(REPOS, { sort_by: "stars", sort_order: "asc" });
    expect(asc.names).toEqual(["bravo", "alpha", "charlie"]);
    const desc = await mount(REPOS, { sort_by: "stars", sort_order: "desc" });
    expect(desc.names).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("shows an empty message without devices", async () => {
    const { text } = await mount([]);
    expect(text).toContain("No devices");
  });

  it("renders 50 repositories inside a scroll container", async () => {
    const many = Array.from({ length: 50 }, (_, i) => ({
      id: `m${i}`,
      name: `repo-${i}`,
      stars: "1",
    }));
    const { root, names } = await mount(many);
    expect(names).toHaveLength(50);
    expect(root.querySelector(".scroll tbody")).not.toBeNull();
  });

  it("renders a column without a sensor as an em dash", async () => {
    const { text } = await mount([{ id: "r9", name: "solo" }], { columns: ["stars"] });
    expect(text).toContain("—");
  });

  it("works from the card picker with the stub config", async () => {
    const hass = fixtureHass({
      devices: REPOS.map((repo) => ({ id: repo.id, name: repo.name })),
      entities: REPOS.flatMap(repoEntities),
    });
    expect(DevicesCard.getStubConfig(hass)).toEqual({ platform: P });
    expect(DevicesCard.getStubConfig(fixtureHass())).toEqual({});
    const { names } = await mount(REPOS, DevicesCard.getStubConfig(hass));
    expect(names).toEqual(["alpha", "bravo", "charlie"]);
  });

  it("asks for devices or an integration when neither is set", async () => {
    const { text } = await mount(REPOS, { devices: undefined });
    expect(text).toContain("Choose devices or an integration");
  });

  it("excludes every account device, not only the first", async () => {
    const hass = fixtureHass({
      devices: [
        { id: "acc1", name: "GitHub one" },
        { id: "acc2", name: "GitHub two" },
        { id: "r1", name: "alpha" },
      ],
      entities: [
        { platform: P, deviceId: "acc1", translationKey: "contributions_this_month", state: "1" },
        { platform: P, deviceId: "acc2", translationKey: "contributions_this_month", state: "2" },
        ...repoEntities({ id: "r1", name: "alpha", stars: "1" }),
      ],
    });
    const card = document.createElement("hoc-devices-card") as DevicesCard;
    card.setConfig({ type: "custom:hoc-devices-card", platform: P } as never);
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    const names = [...(card.shadowRoot as ShadowRoot).querySelectorAll("tbody tr .name")].map(
      (el) => el.textContent?.trim(),
    );
    expect(names).toEqual(["alpha"]);
  });

  it("shows any sensor or attribute as a column and sorts by it", async () => {
    const hass = fixtureHass({
      devices: [
        { id: "a", name: "alpha" },
        { id: "b", name: "bravo" },
      ],
      entities: [
        {
          platform: P,
          deviceId: "a",
          translationKey: "latest_release",
          state: "v1",
          attributes: { downloads: 5 },
        },
        {
          platform: P,
          deviceId: "b",
          translationKey: "latest_release",
          state: "v2",
          attributes: { downloads: 50 },
        },
        { platform: P, deviceId: "a", translationKey: "forks", state: "7" },
        { platform: P, deviceId: "b", translationKey: "forks", state: "3" },
      ],
    });
    const card = document.createElement("hoc-devices-card") as DevicesCard;
    card.setConfig({
      type: "custom:hoc-devices-card",
      platform: P,
      columns: ["forks", "latest_release:downloads"],
      sort_by: "latest_release:downloads",
      sort_order: "desc",
    } as never);
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    const root = card.shadowRoot as ShadowRoot;
    const names = [...root.querySelectorAll("tbody tr .name")].map((el) => el.textContent?.trim());
    const headers = [...root.querySelectorAll("thead th")].map((th) => th.textContent?.trim());
    expect(names).toEqual(["bravo", "alpha"]);
    expect(headers).toEqual(["Device", "Forks", "Release › Downloads"]);
  });

  it("shows the repository name without the owner when shorten_names is on", async () => {
    const repos = [{ id: "a", name: "JtheGunner/bullseye-eye", stars: "1" }];
    const off = await mount(repos);
    expect(off.root.querySelector("tbody .name")?.textContent?.trim()).toBe(
      "JtheGunner/bullseye-eye",
    );
    const on = await mount(repos, { shorten_names: true });
    expect(on.root.querySelector("tbody .name")?.textContent?.trim()).toBe("bullseye-eye");
  });

  it("keeps names without an owner as they are", async () => {
    const { root } = await mount([{ id: "a", name: "plain", stars: "1" }], { shorten_names: true });
    expect(root.querySelector("tbody .name")?.textContent?.trim()).toBe("plain");
  });

  it("overrides a column's label, icon and colour", async () => {
    const { root } = await mount([{ id: "a", name: "o/a", stars: "5" }], {
      column_titles: "icon_text",
      columns: [{ key: "stars", name: "Fans", icon: "mdi:heart", color: "pink" }],
    });
    const header = root.querySelector("thead th:nth-child(2)");
    expect(header?.textContent).toContain("Fans");
    expect(header?.querySelector("ha-icon")?.getAttribute("icon")).toBe("mdi:heart");
    expect(root.querySelector("tbody .cell")?.getAttribute("style")).toContain("var(--pink-color)");
    expect(root.querySelector("tbody .cell")?.className).toContain("cell--tone");
  });

  it("shows column titles as text by default", async () => {
    const { root } = await mount(REPOS);
    expect(root.querySelector("thead th:nth-child(3)")?.textContent).toContain("Stars");
    expect(root.querySelector("thead th ha-icon, thead th ha-state-icon")).toBeNull();
  });

  it("shows column titles as icon only, with the title as tooltip", async () => {
    const { root } = await mount(REPOS, {
      column_titles: "icon",
      columns: [{ key: "stars", icon: "mdi:star" }],
    });
    const th = root.querySelector("thead th:nth-child(2)");
    expect(th?.querySelector("ha-icon")?.getAttribute("icon")).toBe("mdi:star");
    expect(th?.textContent?.trim()).toBe("");
    expect(th?.getAttribute("title")).toBe("Stars");
  });

  it("shows column titles as icon and text, using the sensor icon without an override", async () => {
    const { root } = await mount(REPOS, { column_titles: "icon_text", columns: ["stars"] });
    const th = root.querySelector("thead th:nth-child(2)");
    expect(th?.querySelector("ha-state-icon")).not.toBeNull();
    expect(th?.textContent).toContain("Stars");
  });

  it("shows a green dot for repositories with commits this month and a grey one otherwise", async () => {
    const { root } = await mount(
      [
        { id: "a", name: "active", commits: "4" },
        { id: "b", name: "idle", commits: "0" },
      ],
      { show_status: true },
    );
    const dots = [...root.querySelectorAll("tbody tr .name .dot")].map((d) => d.className);
    expect(dots).toEqual(["dot", "dot dot--neutral"]);
    expect(root.querySelector("tbody tr .name .dot")?.getAttribute("style")).toContain(
      "--success-color",
    );
  });

  it("shows no activity dots by default", async () => {
    const { root } = await mount(REPOS);
    expect(root.querySelector("tbody .name .dot")).toBeNull();
  });

  it("lists a repository once even when it is selected twice", async () => {
    const { names } = await mount(REPOS, { devices: ["r1", "r1", "r2"] });
    expect(names).toEqual(["alpha", "bravo"]);
  });

  it("keeps the activity dot apart from the name text", async () => {
    const { root } = await mount([{ id: "a", name: "o/a", commits: "4" }], { show_status: true });
    const cell = root.querySelector("tbody .name");
    expect(cell?.querySelector(".name__content .dot")).not.toBeNull();
    expect(cell?.querySelector(".name__content .name__text")?.textContent?.trim()).toBe("o/a");
  });

  it("aligns number columns right and text columns left by default, in header and cells", async () => {
    const { root } = await mount(REPOS, { columns: ["stars", "latest_release"] });
    const align = (selector: string) =>
      (root.querySelector(selector) as HTMLElement).style.textAlign;
    expect(align("thead th:nth-child(2)")).toBe("right");
    expect(align("tbody tr td:nth-child(2)")).toBe("right");
    expect(align("thead th:nth-child(3)")).toBe("left");
    expect(align("tbody tr td:nth-child(3)")).toBe("left");
  });

  it("lets a column set its own alignment", async () => {
    const { root } = await mount(REPOS, { columns: [{ key: "stars", align: "center" }] });
    expect((root.querySelector("tbody td:nth-child(2)") as HTMLElement).style.textAlign).toBe(
      "center",
    );
    expect((root.querySelector("thead th:nth-child(2)") as HTMLElement).style.textAlign).toBe(
      "center",
    );
  });

  it("aligns icon-only titles like the column content", async () => {
    const { root } = await mount(REPOS, { column_titles: "icon", columns: ["stars"] });
    expect((root.querySelector("thead th:nth-child(2)") as HTMLElement).style.textAlign).toBe(
      "right",
    );
    expect((root.querySelector("tbody td:nth-child(2)") as HTMLElement).style.textAlign).toBe(
      "right",
    );
  });

  it("treats a column with any non-numeric value as text", async () => {
    const mixed = [
      { id: "a", name: "a", stars: "5" },
      { id: "b", name: "b", stars: "n/a" },
    ];
    const { root } = await mount(mixed, { columns: ["stars"] });
    expect((root.querySelector("tbody td:nth-child(2)") as HTMLElement).style.textAlign).toBe(
      "left",
    );
  });

  it("colours a column title with title_color, independent of the value colour", async () => {
    const { root } = await mount(REPOS, {
      columns: [
        { key: "stars", title_color: "purple" },
        { key: "commits_this_month", color: "pink" },
        { key: "latest_release", title_color: "#ff0000" },
      ],
    });
    const style = (n: number) =>
      root.querySelector(`thead th:nth-child(${n})`)?.getAttribute("style");
    expect(style(2)).toContain("color: var(--purple-color)");
    expect(style(3)).not.toContain("color:");
    expect(style(4)).toContain("color: #ff0000");
    expect(root.querySelector("tbody td:nth-child(2) .cell")?.className).not.toContain(
      "cell--tone",
    );
  });

  it("links the name to the device page only when link is device and the url is https", async () => {
    const repos = [
      { id: "a", name: "o/a", url: "https://github.com/o/a" },
      { id: "b", name: "o/b", url: "javascript:alert(1)" },
      { id: "c", name: "o/c" },
    ];
    const off = await mount(repos);
    expect(off.root.querySelector("tbody .name a")).toBeNull();
    for (const link of ["device", true]) {
      const on = await mount(repos, { link });
      const anchors = [...on.root.querySelectorAll("tbody .name a")];
      expect(anchors).toHaveLength(1);
      expect(anchors[0]?.getAttribute("href")).toBe("https://github.com/o/a");
      expect(anchors[0]?.getAttribute("rel")).toContain("noopener");
      expect(anchors[0]?.textContent?.trim()).toBe("o/a");
    }
  });
});

describe("hoc-devices-card with other integrations", () => {
  const T = "youtrack";
  const sensor = (deviceId: string, translationKey: string, state: string, attributes = {}) => ({
    platform: T,
    deviceId,
    translationKey,
    state,
    attributes,
  });

  async function mountTable(config: Record<string, unknown>, extra: FixtureEntity[] = []) {
    const hass = fixtureHass({
      devices: [
        { id: "p1", name: "HHOC" },
        { id: "p2", name: "DEV" },
        { id: "x1", name: "Other thing" },
        { id: "p3", name: "ZED" },
      ],
      entities: [
        sensor("p1", "issues_open", "14"),
        sensor("p1", "issues_overdue", "2"),
        sensor("p1", "issues_critical_open", "0"),
        sensor("p1", "has_overdue", "on"),
        sensor("p2", "issues_open", "3"),
        sensor("p2", "issues_overdue", "0"),
        sensor("p2", "issues_critical_open", "0"),
        sensor("p2", "has_overdue", "off"),
        { platform: "other", deviceId: "x1", translationKey: "temp", state: "21" },
        { platform: "other", deviceId: "x1", translationKey: "humidity", state: "40" },
        ...extra,
      ],
    });
    const card = document.createElement("hoc-devices-card") as DevicesCard;
    card.setConfig({ type: "custom:hoc-devices-card", ...config } as never);
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    const root = card.shadowRoot as ShadowRoot;
    return {
      root,
      names: [...root.querySelectorAll("tbody tr .name")].map((el) => el.textContent?.trim()),
      headers: [...root.querySelectorAll("thead th")].map((th) => th.textContent?.trim()),
    };
  }

  it("uses the columns of the integration's preset", async () => {
    const { names, headers } = await mountTable({ platform: T });
    expect(names).toEqual(["DEV", "HHOC"]);
    expect(headers).toEqual(["Device", "Open", "Overdue", "Critical"]);
  });

  it("lists chosen devices of any integration with the first sensors as columns", async () => {
    const { names, headers } = await mountTable({ devices: ["x1"] });
    expect(names).toEqual(["Other thing"]);
    expect(headers).toEqual(["Device", "Temp", "Humidity"]);
  });

  it("lists devices of different integrations together", async () => {
    const { names } = await mountTable({ devices: ["p1", "x1"], columns: ["issues_open"] });
    expect(names).toEqual(["HHOC", "Other thing"]);
  });

  it("uses the preset's default status per row", async () => {
    const { root } = await mountTable({ platform: T, show_status: true });
    const dots = [...root.querySelectorAll("tbody tr .name .dot")];
    expect(dots[0]?.className).toBe("dot dot--neutral");
    expect(dots[1]?.getAttribute("style")).toContain("--error-color");
  });

  it("lets status rules replace the preset's default", async () => {
    const { root } = await mountTable({
      platform: T,
      show_status: true,
      status: [{ field: "issues_open", operator: ">", value: 10, state: "pending" }],
    });
    const dots = [...root.querySelectorAll("tbody tr .name .dot")];
    expect(dots[0]?.className).toBe("dot dot--neutral");
    expect(dots[1]?.getAttribute("style")).toContain("--warning-color");
  });

  it("shows no dots without show_status", async () => {
    const { root } = await mountTable({ platform: T });
    expect(root.querySelector("tbody .name .dot")).toBeNull();
  });

  it("links the name to a URL held in an attribute, skipping devices without one", async () => {
    const { root } = await mountTable({ platform: T, link: "issues_open:url" }, []);
    expect(root.querySelector("tbody .name a")).toBeNull();
    const withUrl = await mountTable(
      { devices: ["p3"], columns: ["issues_open"], link: "issues_open:url" },
      [sensor("p3", "issues_open", "1", { url: "https://tracker.example/p3" })],
    );
    expect(withUrl.root.querySelector("tbody .name a")?.getAttribute("href")).toBe(
      "https://tracker.example/p3",
    );
  });

  it("shows the shortened name for any integration with shorten_names", async () => {
    const { names } = await mountTable({ platform: T, shorten_names: true });
    expect(names).toEqual(["DEV", "HHOC"]);
  });

  it("shows no header without a title and one with it", async () => {
    const plain = await mount(REPOS, { platform: P });
    expect(plain.root.querySelector(".header")).toBeNull();
    const titled = await mount(REPOS, { platform: P, name: "My repos" });
    expect(titled.root.querySelector(".header .name")?.textContent?.trim()).toBe("My repos");
  });

  it("lets device_title replace the title of the name column", async () => {
    const { root } = await mount(REPOS, { platform: P, device_title: "Repository" });
    expect(root.querySelector("thead th")?.textContent?.trim()).toBe("Repository");
  });
});

function collect(root: ShadowRoot, type: string): CustomEvent[] {
  const received: CustomEvent[] = [];
  root.host.addEventListener(type, (event) => received.push(event as CustomEvent));
  return received;
}

function press(title: HTMLElement, ms: number): void {
  title.dispatchEvent(new Event("pointerdown"));
  vi.advanceTimersByTime(ms);
  title.dispatchEvent(new Event("pointerup"));
  title.click();
}

describe("hoc-devices-card actions", () => {
  const linked: Repo[] = REPOS.map((repo) => ({ ...repo, url: `https://example.com/${repo.id}` }));

  function titleOf(root: ShadowRoot, name: string): HTMLElement {
    const rows = [...root.querySelectorAll("tbody tr")];
    const row = rows.find(
      (candidate) => candidate.querySelector(".name")?.textContent?.trim() === name,
    );
    return row?.querySelector(".name .action") as HTMLElement;
  }

  it("opens more-info of the first column's entity on tap and drops the link", async () => {
    const { root } = await mount(linked, { link: "device", tap_action: { action: "more-info" } });
    const received = collect(root, "hass-more-info");
    const title = titleOf(root, "bravo");
    expect(root.querySelector("tbody a")).toBeNull();
    title.click();
    expect(received.map((event) => event.detail)).toEqual([
      { entityId: "sensor.github_pulse_r1_ci_state" },
    ]);
  });

  it("opens more-info of the entity named in the action", async () => {
    const { root } = await mount(REPOS, { tap_action: { action: "more-info", entity: "stars" } });
    const received = collect(root, "hass-more-info");
    titleOf(root, "alpha").click();
    expect(received[0]?.detail).toEqual({ entityId: "sensor.github_pulse_r2_stars" });
  });

  it("fires ll-custom with each row's own placeholders on hold", async () => {
    vi.useFakeTimers();
    try {
      const action = {
        action: "fire-dom-event",
        browser_mod: { data: { title: "{{ device_name }}" } },
      };
      const { root } = await mount(REPOS, { hold_action: action });
      const received = collect(root, "ll-custom");
      press(titleOf(root, "bravo"), 500);
      press(titleOf(root, "alpha"), 500);
      expect(received.map((event) => event.detail.browser_mod.data.title)).toEqual([
        "bravo",
        "alpha",
      ]);
      expect(action.browser_mod.data.title).toBe("{{ device_name }}");
    } finally {
      vi.useRealTimers();
    }
  });

  it("does not run the tap action after a hold", async () => {
    vi.useFakeTimers();
    try {
      const { root } = await mount(REPOS, {
        tap_action: { action: "more-info" },
        hold_action: { action: "fire-dom-event" },
      });
      const taps = collect(root, "hass-more-info");
      const holds = collect(root, "ll-custom");
      press(titleOf(root, "bravo"), 500);
      expect(taps).toHaveLength(0);
      expect(holds).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the link when only hold_action is set", async () => {
    const { root } = await mount(linked, { link: "device", hold_action: { action: "more-info" } });
    expect(root.querySelector("tbody a")?.getAttribute("href")).toMatch(
      /^https:\/\/example\.com\//,
    );
  });

  it("changes nothing for none or without actions", async () => {
    const plain = await mount(linked, { link: "device" });
    const none = await mount(linked, {
      link: "device",
      tap_action: { action: "none" },
      hold_action: { action: "none" },
    });
    expect(none.root.querySelector(".action")).toBeNull();
    expect(none.root.querySelector("tbody")?.innerHTML).toBe(
      plain.root.querySelector("tbody")?.innerHTML,
    );
  });

  it("renders no action target for a device without entities", async () => {
    const { root } = await mount([{ id: "r1", name: "bravo" }], {
      devices: ["r1"],
      tap_action: { action: "more-info" },
    });
    expect(root.querySelector(".action")).toBeNull();
  });
});

describe("hoc-devices-card cell formats and actions", () => {
  function cellOf(root: ShadowRoot, name: string, column: number): HTMLElement {
    const row = [...root.querySelectorAll("tbody tr")].find(
      (candidate) => candidate.querySelector(".name")?.textContent?.trim() === name,
    );
    return row?.querySelectorAll("td")[column + 1] as HTMLElement;
  }

  function collect(root: ShadowRoot, type: string): CustomEvent[] {
    const received: CustomEvent[] = [];
    root.host.addEventListener(type, (event) => received.push(event as CustomEvent));
    return received;
  }

  function press(target: HTMLElement, ms: number): void {
    target.dispatchEvent(new Event("pointerdown"));
    vi.advanceTimersByTime(ms);
    target.dispatchEvent(new Event("pointerup"));
    target.click();
  }

  const wrapper = (cell: HTMLElement) => cell.querySelector(".cell-action") as HTMLElement;

  it("opens more-info of the cell's own entity on tap by default", async () => {
    const { root } = await mount(REPOS, { columns: ["stars", "commits_this_month"] });
    const received = collect(root, "hass-more-info");
    const target = wrapper(cellOf(root, "bravo", 1));
    expect(target.getAttribute("role")).toBe("button");
    expect(target.getAttribute("tabindex")).toBe("0");
    target.click();
    expect(received.map((event) => event.detail)).toEqual([
      { entityId: "sensor.github_pulse_r1_commits_this_month" },
    ]);
  });

  it("opens more-info on the ci_state status dot", async () => {
    const { root } = await mount(REPOS, { columns: ["ci_state"] });
    const received = collect(root, "hass-more-info");
    wrapper(cellOf(root, "alpha", 0)).click();
    expect(received[0]?.detail).toEqual({ entityId: "sensor.github_pulse_r2_ci_state" });
  });

  it("opens the sensor named by an entity in the action", async () => {
    const { root } = await mount(REPOS, {
      columns: [
        { key: "stars", tap_action: { action: "more-info", entity: "commits_this_month" } },
      ],
    });
    const received = collect(root, "hass-more-info");
    wrapper(cellOf(root, "bravo", 0)).click();
    expect(received[0]?.detail).toEqual({ entityId: "sensor.github_pulse_r1_commits_this_month" });
  });

  it("does nothing for tap_action none", async () => {
    const { root } = await mount(REPOS, {
      columns: [{ key: "stars", tap_action: { action: "none" } }],
    });
    expect(root.querySelector(".cell-action")).toBeNull();
  });

  it("fires ll-custom with placeholders on hold and does not tap", async () => {
    vi.useFakeTimers();
    try {
      const { root } = await mount(REPOS, {
        columns: [
          {
            key: "stars",
            hold_action: {
              action: "fire-dom-event",
              browser_mod: { data: { title: "{{ device_name }} {{ entity }}" } },
            },
          },
        ],
      });
      const taps = collect(root, "hass-more-info");
      const holds = collect(root, "ll-custom");
      press(wrapper(cellOf(root, "bravo", 0)), 500);
      expect(taps).toHaveLength(0);
      expect(holds.map((event) => event.detail.browser_mod.data.title)).toEqual([
        "bravo sensor.github_pulse_r1_stars",
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("is not a button with only a hold action", async () => {
    const { root } = await mount(REPOS, {
      columns: [
        {
          key: "stars",
          tap_action: { action: "none" },
          hold_action: { action: "fire-dom-event" },
        },
      ],
    });
    const target = wrapper(cellOf(root, "bravo", 0));
    expect(target.getAttribute("role")).toBeNull();
    expect(target.getAttribute("tabindex")).toBeNull();
  });

  it("only blocks text selection on cells that have a hold action", async () => {
    const { root } = await mount(REPOS, {
      columns: [
        "stars",
        {
          key: "commits_this_month",
          hold_action: { action: "fire-dom-event" },
        },
        {
          key: "ci_state",
          tap_action: { action: "none" },
          hold_action: { action: "fire-dom-event" },
        },
      ],
    });
    expect(wrapper(cellOf(root, "bravo", 0)).classList.contains("cell-action--holdable")).toBe(
      false,
    );
    expect(wrapper(cellOf(root, "bravo", 1)).classList.contains("cell-action--holdable")).toBe(
      true,
    );
    expect(wrapper(cellOf(root, "alpha", 2)).classList.contains("cell-action--holdable")).toBe(
      true,
    );
  });

  it("opens more-info on Enter and Space", async () => {
    const { root } = await mount(REPOS, { columns: ["stars"] });
    const received = collect(root, "hass-more-info");
    const target = wrapper(cellOf(root, "bravo", 0));
    for (const key of ["Enter", " ", "a"]) {
      target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    }
    expect(received.map((event) => event.detail)).toEqual([
      { entityId: "sensor.github_pulse_r1_stars" },
      { entityId: "sensor.github_pulse_r1_stars" },
    ]);
  });

  it("leaves a missing cell as a dash without a wrapper", async () => {
    const { root } = await mount(REPOS, { columns: ["stars"] });
    const cell = cellOf(root, "charlie", 0);
    expect(cell.querySelector(".cell-action")).toBeNull();
    expect(cell.textContent?.trim()).toBe("—");
  });

  it("keeps the name's actions separate from the cell's", async () => {
    const { root } = await mount(REPOS, {
      columns: ["stars"],
      tap_action: { action: "more-info", entity: "stars" },
    });
    const received = collect(root, "hass-more-info");
    (root.querySelector("tbody tr .name .action") as HTMLElement).click();
    expect(received).toHaveLength(1);
    expect(received[0]?.detail).toEqual({ entityId: "sensor.github_pulse_r2_stars" });
  });

  it("left-aligns a numeric column with a text format, but explicit align wins", async () => {
    const { root } = await mount(REPOS, {
      columns: [
        { key: "commits_this_month", format: { type: "text" } },
        { key: "stars", format: { type: "text" }, align: "right" },
        "latest_release",
      ],
    });
    expect(cellOf(root, "alpha", 0).style.textAlign).toBe("left");
    expect(cellOf(root, "alpha", 1).style.textAlign).toBe("right");
  });

  it("shows the formatted value and sorts by the raw value", async () => {
    const { root, names } = await mount(REPOS, {
      columns: [{ key: "commits_this_month", format: { type: "number", decimals: 1 } }],
      sort_by: "commits_this_month",
      sort_order: "desc",
    });
    expect(names).toEqual(["charlie", "bravo", "alpha"]);
    expect(cellOf(root, "charlie", 0).textContent).toContain("30.0");
  });

  it("uses the latest column actions after the config changes", async () => {
    vi.useFakeTimers();
    try {
      const { root } = await mount(REPOS, {
        columns: [{ key: "stars", hold_action: { action: "fire-dom-event", tag: "old" } }],
      });
      const card = root.host as DevicesCard;
      card.setConfig({
        type: "custom:hoc-devices-card",
        platform: P,
        columns: [
          {
            key: "stars",
            tap_action: { action: "more-info", entity: "commits_this_month" },
            hold_action: { action: "fire-dom-event", tag: "held" },
          },
        ],
      } as never);
      await card.updateComplete;
      const taps = collect(root, "hass-more-info");
      const holds = collect(root, "ll-custom");
      press(wrapper(cellOf(root, "bravo", 0)), 500);
      expect(holds.map((event) => event.detail.tag)).toEqual(["held"]);
      wrapper(cellOf(root, "bravo", 0)).click();
      expect(taps.map((event) => event.detail)).toEqual([
        { entityId: "sensor.github_pulse_r1_commits_this_month" },
      ]);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("hoc-devices-card stacked layout", () => {
  const stacked = (config: Record<string, unknown> = {}) =>
    mount(REPOS, { layout: "stacked", ...config });

  it("renders one block per device in sort order instead of the table", async () => {
    const { root } = await stacked();
    expect(root.querySelector("table")).toBeNull();
    const names = [...root.querySelectorAll(".stack__row .title .name")].map((el) =>
      el.textContent?.trim(),
    );
    expect(names).toEqual(["alpha", "bravo", "charlie"]);
    expect(root.querySelectorAll(".stack__row:first-child .field--inline")).toHaveLength(4);
  });

  const starred = [{ key: "stars", icon: "mdi:star", title_color: "pink" }];

  it.each(["text", "icon", "icon_text"])("shows chip and value for %s titles", async (titles) => {
    const { root } = await stacked({ column_titles: titles, columns: starred });
    const item = root.querySelector(".stack__row .field--inline");
    expect(item?.getAttribute("title")).toBe("Stars");
    expect(item?.querySelector(".chip ha-icon")?.getAttribute("icon")).toBe("mdi:star");
    expect(item?.querySelector(".visually-hidden")?.textContent).toBe("Stars");
    expect(item?.querySelector(".field__value")?.textContent?.trim()).toBe("50");
  });

  it("colours the chip with the column's colour, and with its title colour first", async () => {
    const styles = async (column: Record<string, unknown>) => {
      const { root } = await stacked({ columns: [{ key: "stars", ...column }] });
      return {
        field: root.querySelector(".field")?.getAttribute("style") ?? "",
        chip: root.querySelector(".chip")?.getAttribute("style") ?? "",
      };
    };
    expect((await styles({ color: "teal" })).field).toContain("var(--teal-color)");
    document.body.replaceChildren();
    expect((await styles({ color: "teal", title_color: "pink" })).chip).toContain(
      "var(--pink-color)",
    );
  });

  it("shows no list of the columns above the devices", async () => {
    const { root } = await stacked({ columns: starred });
    expect(root.querySelector("ha-card > ul")).toBeNull();
    // One per value: the third repository has none.
    expect(root.querySelectorAll("ha-icon")).toHaveLength(2);
  });

  it("leaves out a value that does not exist, but keeps zero", async () => {
    const repos: Repo[] = [
      { id: "r1", name: "alpha", stars: "0" },
      { id: "r2", name: "bravo", stars: "unavailable" },
    ];
    const { root } = await mount(repos, { layout: "stacked", columns: ["stars"] });
    const rows = [...root.querySelectorAll(".stack__row")];
    expect(rows.map((row) => row.querySelectorAll(".field").length)).toEqual([1, 0]);
    expect(rows[0]?.querySelector(".field__value")?.textContent?.trim()).toBe("0");
    expect(root.querySelector(".stack")?.textContent).not.toContain("—");
  });

  it("leaves a column without any value out of the lines", async () => {
    const { root } = await stacked({ columns: ["nope"] });
    expect(root.querySelector(".field, .inline-fields")).toBeNull();
    expect(root.querySelectorAll(".stack__row")).toHaveLength(3);
  });

  it("gives each line the icon of its own device, never of another", async () => {
    const { root } = await stacked({ columns: ["commits_this_month"] });
    const states = [...root.querySelectorAll(".stack__row ha-state-icon")].map(
      (icon) => (icon as HTMLElement & { stateObj: { state: string } }).stateObj.state,
    );
    expect(states).toEqual(["2", "10", "30"]);
  });

  const iconsIn = (root: ShadowRoot, selector: string) =>
    [...root.querySelectorAll(`${selector} ha-icon`)].map((icon) => icon.getAttribute("icon"));

  it("shows the CI state like the device card: the sensor's icon with the state", async () => {
    const { root } = await stacked({ columns: ["ci_state"] });
    expect(root.querySelectorAll(".stack__row .chip ha-state-icon")).toHaveLength(3);
    expect(root.querySelector(".stack__row .field__value")?.textContent?.trim()).not.toBe("");
    expect(root.querySelector(".stack__row .field--inline .dot")).toBeNull();
  });

  it("tells the days since the last commit from the commits by their icon", async () => {
    const hass = fixtureHass({
      devices: [{ id: "r1", name: "alpha" }],
      entities: ["days_since_last_commit", "commits_this_month"].map((translationKey) => ({
        platform: P,
        deviceId: "r1",
        translationKey,
        state: "3",
      })),
    });
    const card = document.createElement("hoc-devices-card") as DevicesCard;
    card.setConfig({
      type: "custom:hoc-devices-card",
      platform: P,
      layout: "stacked",
      columns: ["days_since_last_commit", "commits_this_month"],
    } as never);
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    const items = [...(card.shadowRoot as ShadowRoot).querySelectorAll(".field")];
    expect(items[0]?.querySelector("ha-icon")?.getAttribute("icon")).toBe("mdi:calendar-clock");
    // The other column keeps the sensor's own icon.
    expect(items[1]?.querySelector("ha-state-icon")).not.toBeNull();
  });

  it("prefers a column's own icon for the CI column", async () => {
    const { root } = await stacked({ columns: [{ key: "ci_state", icon: "mdi:robot" }] });
    expect(iconsIn(root, ".stack__row")).toEqual(["mdi:robot", "mdi:robot", "mdi:robot"]);
  });

  it("marks an attribute column without an icon like the device card does", async () => {
    const hass = fixtureHass({
      devices: [{ id: "r1", name: "alpha" }],
      entities: [
        {
          platform: P,
          deviceId: "r1",
          translationKey: "latest_release",
          state: "v1",
          attributes: { tag: "v1.2.3" },
        },
      ],
    });
    const card = document.createElement("hoc-devices-card") as DevicesCard;
    card.setConfig({
      type: "custom:hoc-devices-card",
      platform: P,
      layout: "stacked",
      columns: [{ key: "latest_release:tag", name: "Tag" }],
    } as never);
    card.hass = hass;
    document.body.append(card);
    await card.updateComplete;
    const item = (card.shadowRoot as ShadowRoot).querySelector(".field--inline");
    expect(item?.querySelector("ha-icon")?.getAttribute("icon")).toBe("mdi:information-outline");
    expect(item?.querySelector(".visually-hidden")?.textContent).toBe("Tag");
    expect(item?.querySelector(".field__value")?.textContent?.trim()).toBe("v1.2.3");
  });

  it("keeps status dot, link and cell actions", async () => {
    const linked = REPOS.map((repo) => ({ ...repo, url: `https://example.com/${repo.id}` }));
    const { root } = await mount(linked, { layout: "stacked", show_status: true, link: "device" });
    expect(root.querySelector(".stack__row .title .dot")).not.toBeNull();
    expect(root.querySelector(".stack__row .title .name a")?.getAttribute("href")).toMatch(
      /^https:\/\/example\.com\//,
    );
    const received = collect(root, "hass-more-info");
    (root.querySelector(".stack__row .cell-action .chip") as HTMLElement).click();
    expect(received).toHaveLength(1);
  });

  it("shows no status dot without show_status", async () => {
    const { root } = await stacked();
    expect(root.querySelector(".stack .dot")).toBeNull();
  });

  it("runs the name's tap action", async () => {
    const { root } = await stacked({ tap_action: { action: "more-info" } });
    const received = collect(root, "hass-more-info");
    (root.querySelector(".stack__row .name .action") as HTMLElement).click();
    expect(received).toHaveLength(1);
  });

  it("runs the hold actions of a name and a cell without tapping", async () => {
    vi.useFakeTimers();
    const hold = { action: "fire-dom-event" };
    const { root } = await stacked({
      tap_action: { action: "more-info" },
      hold_action: hold,
      columns: [{ key: "stars", hold_action: hold }],
    });
    const held = collect(root, "ll-custom");
    const tapped = collect(root, "hass-more-info");
    press(root.querySelector(".stack__row .name .action") as HTMLElement, 600);
    press(root.querySelector(".stack__row .cell-action") as HTMLElement, 600);
    expect(held).toHaveLength(2);
    expect(tapped).toHaveLength(0);
    vi.useRealTimers();
  });

  it("keeps the table for layout table", async () => {
    const { root } = await mount(REPOS, { layout: "table" });
    expect(root.querySelector("table")).not.toBeNull();
    expect(root.querySelector(".stack")).toBeNull();
  });
});

describe("hoc-devices-card automatic layout", () => {
  const size = { offsetWidth: 0, scrollWidth: 0 };
  let resize: () => void = () => undefined;
  const disconnect = vi.fn();

  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
      () => size.offsetWidth,
    );
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockImplementation(
      () => size.offsetWidth,
    );
    vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockImplementation(
      () => size.scrollWidth,
    );
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe(): void {}
        disconnect = disconnect;
      },
    );
    vi.stubGlobal("requestAnimationFrame", (callback: () => void) => callback());
    disconnect.mockClear();
  });

  afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const resizeTo = (offsetWidth: number, scrollWidth: number) =>
    Object.assign(size, { offsetWidth, scrollWidth });

  async function settle(root: ShadowRoot): Promise<void> {
    const card = root.host as DevicesCard;
    await card.updateComplete;
    await card.updateComplete;
  }

  const shown = (root: ShadowRoot) => (root.querySelector(".stack") ? "stacked" : "table");

  it("stacks a table wider than the card and goes back when there is room", async () => {
    resizeTo(360, 520);
    const { root } = await mount(REPOS);
    await settle(root);
    expect(shown(root)).toBe("stacked");
    expect(root.querySelector("table")).toBeNull();

    resizeTo(600, 600);
    resize();
    await settle(root);
    expect(shown(root)).toBe("table");
  });

  it("measures again after a config change", async () => {
    resizeTo(360, 520);
    const { root } = await mount(REPOS);
    await settle(root);

    resizeTo(360, 360);
    (root.host as DevicesCard).setConfig({
      type: "custom:hoc-devices-card",
      platform: P,
      columns: ["stars"],
    } as never);
    await settle(root);
    expect(shown(root)).toBe("table");
  });

  it("never switches with layout table", async () => {
    resizeTo(360, 520);
    const { root } = await mount(REPOS, { layout: "table" });
    await settle(root);
    expect(shown(root)).toBe("table");
  });

  it("measures rows that appear after the first render", async () => {
    resizeTo(360, 520);
    const { root } = await mount([]);
    const card = root.host as DevicesCard;
    expect(root.querySelector(".message")).not.toBeNull();

    card.hass = fixtureHass({
      devices: REPOS.map((repo) => ({ id: repo.id, name: repo.name })),
      entities: REPOS.flatMap(repoEntities),
    });
    await settle(root);
    expect(shown(root)).toBe("stacked");
  });

  it("shows the table without ResizeObserver", async () => {
    vi.stubGlobal("ResizeObserver", undefined);
    resizeTo(360, 520);
    const { root } = await mount(REPOS);
    await settle(root);
    expect(shown(root)).toBe("table");
  });

  it("disconnects the observer when removed", async () => {
    resizeTo(600, 600);
    const { root } = await mount(REPOS);
    await settle(root);
    disconnect.mockClear();
    root.host.remove();
    expect(disconnect).toHaveBeenCalled();
  });
});
