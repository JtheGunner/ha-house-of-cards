import { describe, expect, it } from "vitest";
import {
  formatCount,
  formatValue,
  parseColumnFormat,
  relativeTime,
  trend,
  valueKind,
} from "./format";

describe("trend", () => {
  it("is flat at exactly 1 and -1", () => {
    expect(trend(1).direction).toBe("flat");
    expect(trend(-1).direction).toBe("flat");
  });
  it("is up at 1.1 and keeps the percent", () => {
    expect(trend(1.1)).toEqual({ direction: "up", percent: 1.1 });
  });
  it("is down below -1", () => {
    expect(trend(-12).direction).toBe("down");
  });
  it("has no percent for null, NaN and Infinity", () => {
    for (const value of [null, NaN, Infinity]) {
      expect(trend(value)).toEqual({ direction: "flat", percent: null });
    }
  });
});

describe("formatCount", () => {
  it("returns an em dash for non-numeric states", () => {
    expect(formatCount("unavailable")).toBe("—");
    expect(formatCount(undefined)).toBe("—");
  });
  it("keeps small numbers and abbreviates thousands", () => {
    expect(formatCount("999")).toBe("999");
    expect(formatCount("1234")).toBe("1.2k");
    expect(formatCount("1000")).toBe("1k");
  });
});

describe("relativeTime", () => {
  const now = new Date("2026-11-27T12:00:00Z");
  it("formats days in English and German", () => {
    expect(relativeTime("2026-11-24T12:00:00Z", now, "en")).toBe("3 days ago");
    expect(relativeTime("2026-11-24T12:00:00Z", now, "de")).toBe("vor 3 Tagen");
  });
  it("returns an em dash for an invalid date", () => {
    expect(relativeTime("garbage", now, "en")).toBe("—");
  });
});

describe("parseColumnFormat", () => {
  it("applies defaults for a number format", () => {
    expect(parseColumnFormat({ type: "number" })).toEqual({
      type: "number",
      decimals: 0,
      grouping: "'",
    });
  });
  it("keeps valid number options and drops other keys", () => {
    expect(
      parseColumnFormat({ type: "number", decimals: 2, grouping: true, unit: "kWh", extra: 1 }),
    ).toEqual({ type: "number", decimals: 2, grouping: true, unit: "kWh" });
  });
  it("clamps decimals to 0-10 and rounds to an integer", () => {
    expect(parseColumnFormat({ type: "number", decimals: 99 })).toMatchObject({ decimals: 10 });
    expect(parseColumnFormat({ type: "number", decimals: -3 })).toMatchObject({ decimals: 0 });
    expect(parseColumnFormat({ type: "number", decimals: 2.6 })).toMatchObject({ decimals: 3 });
    expect(parseColumnFormat({ type: "number", decimals: "x" })).toMatchObject({ decimals: 0 });
  });
  it("ignores an empty or non-string unit and an invalid grouping", () => {
    expect(parseColumnFormat({ type: "number", unit: "", grouping: 5 })).toEqual({
      type: "number",
      decimals: 0,
      grouping: "'",
    });
    expect(parseColumnFormat({ type: "number", unit: 5 })).not.toHaveProperty("unit");
  });
  it("keeps decimals absent for an abbreviated number and abbreviates only on true", () => {
    expect(parseColumnFormat({ type: "number", abbreviate: true })).toEqual({
      type: "number",
      grouping: "'",
      abbreviate: true,
    });
    expect(parseColumnFormat({ type: "number", abbreviate: "yes" })).not.toHaveProperty(
      "abbreviate",
    );
  });
  it("reads a format without type as unchanged with adjustments", () => {
    expect(parseColumnFormat({ decimals: 2 })).toEqual({ type: "auto", decimals: 2 });
    expect(parseColumnFormat({ grouping: "" })).toEqual({ type: "auto", grouping: false });
    expect(parseColumnFormat({ unit: "x" })).toEqual({ type: "auto", unit: "x" });
    expect(parseColumnFormat({ style: "long" })).toEqual({ type: "auto", style: "long" });
    expect(parseColumnFormat({ grouping: 5, style: "weird", abbreviate: true })).toBeUndefined();
  });
  it("keeps the unit of a text format", () => {
    expect(parseColumnFormat({ type: "text", unit: "x" })).toEqual({ type: "text", unit: "x" });
  });
  it("parses text and date formats", () => {
    expect(parseColumnFormat({ type: "text", decimals: 2 })).toEqual({ type: "text" });
    expect(parseColumnFormat({ type: "date" })).toEqual({ type: "date", style: "short" });
    expect(parseColumnFormat({ type: "date", style: "relative" })).toEqual({
      type: "date",
      style: "relative",
    });
    expect(parseColumnFormat({ type: "date", style: "weird" })).toEqual({
      type: "date",
      style: "short",
    });
  });
  it("rejects malformed input", () => {
    for (const value of [undefined, null, "number", 3, [], {}, { type: "bogus" }, { type: 1 }]) {
      expect(parseColumnFormat(value)).toBeUndefined();
    }
  });
});

describe("formatValue", () => {
  const now = new Date("2026-11-27T12:00:00Z");
  const number = (options: object = {}) => parseColumnFormat({ type: "number", ...options })!;

  it("formats decimals per language", () => {
    expect(formatValue(number({ decimals: 2 }), 3, "en")).toBe("3.00");
    expect(formatValue(number({ decimals: 2 }), 3, "de")).toBe("3,00");
  });
  it("rounds with the default of zero decimals", () => {
    expect(formatValue(number(), 2.6, "en")).toBe("3");
  });
  it("groups thousands unless turned off", () => {
    expect(formatValue(number({ grouping: true }), 1234567, "en")).toBe("1,234,567");
    expect(formatValue(number({ grouping: false }), 1234567, "en")).toBe("1234567");
  });
  it("accepts numeric strings and rejects other text", () => {
    expect(formatValue(number({ decimals: 1 }), "3", "en")).toBe("3.0");
    expect(formatValue(number(), "abc", "en")).toBeUndefined();
    expect(formatValue(number(), "", "en")).toBeUndefined();
  });
  it("renders text without grouping or abbreviation", () => {
    const text = parseColumnFormat({ type: "text" })!;
    expect(formatValue(text, 12345, "en")).toBe("12345");
    expect(formatValue(text, "hello", "en")).toBe("hello");
  });
  it("formats dates in each style", () => {
    const iso = "2026-11-24T12:00:00Z";
    const date = (style: string) => parseColumnFormat({ type: "date", style })!;
    expect(formatValue(date("short"), iso, "en", now)).toBe(
      new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(iso)),
    );
    expect(formatValue(date("long"), iso, "en", now)).toBe(
      new Intl.DateTimeFormat("en", { dateStyle: "long", timeStyle: "short" }).format(
        new Date(iso),
      ),
    );
    expect(formatValue(date("relative"), iso, "en", now)).toBe("3 days ago");
    expect(formatValue(date("relative"), iso, "de", now)).toBe("vor 3 Tagen");
  });
  it("defaults now to the current time for relative dates", () => {
    const format = parseColumnFormat({ type: "date", style: "relative" })!;
    expect(formatValue(format, new Date().toISOString(), "en")).toBe("now");
  });
  it("gives undefined for values that are not dates", () => {
    const format = parseColumnFormat({ type: "date" })!;
    expect(formatValue(format, "garbage", "en", now)).toBeUndefined();
    expect(formatValue(format, 5, "en", now)).toBeUndefined();
    expect(formatValue(format, "3", "en", now)).toBeUndefined();
  });
  it("rejects text that Date.parse would read leniently", () => {
    for (const style of ["short", "long", "relative"]) {
      const format = parseColumnFormat({ type: "date", style })!;
      for (const text of ["1.2.3", "Release 1", "Version 3"]) {
        expect(formatValue(format, text, "en", now)).toBeUndefined();
      }
    }
  });
  it("accepts an ISO date and an ISO timestamp", () => {
    const format = parseColumnFormat({ type: "date" })!;
    expect(formatValue(format, "2026-11-24", "en", now)).toBeDefined();
    expect(formatValue(format, "2026-11-24T12:00:00+01:00", "en", now)).toBeDefined();
    expect(formatValue(format, "2026-11-24 12:00:00.123Z", "en", now)).toBeDefined();
  });
});

describe("column format adjustments", () => {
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

  it("writes a small value of an abbreviated column in full", () => {
    expect(formatValue(num({ abbreviate: true }), 12.75, "en")).toBe("12.75");
    expect(formatValue(num({ abbreviate: true, decimals: 2 }), 5, "en")).toBe("5.00");
    expect(formatValue(num({ abbreviate: true, decimals: 2 }), 12500, "en")).toBe("12.50k");
  });

  it("leaves a number untouched when unchanged has no number option", () => {
    expect(formatValue(fmt({ unit: "x" }), 12500, "en")).toBeUndefined();
  });

  it("writes a number in full when unchanged has one", () => {
    expect(formatValue(fmt({ grouping: "'" }), 1234.56789, "en")).toBe("1'234.56789");
    expect(formatValue(fmt({ decimals: 1 }), 12500, "en")).toBe("12500.0");
    expect(formatValue(fmt({ grouping: false }), "12500", "en")).toBe("12500");
  });

  it("applies a date style when unchanged", () => {
    const iso = "2026-12-01T10:00:00Z";
    expect(formatValue(fmt({ style: "long" }), iso, "en")).toBe(
      formatValue(fmt({ type: "date", style: "long" }), iso, "en"),
    );
    expect(formatValue(fmt({ style: "long" }), "text", "en")).toBeUndefined();
    expect(formatValue(fmt({ decimals: 1 }), iso, "en")).toBeUndefined();
  });

  it("ignores unknown types and an empty format", () => {
    expect(parseColumnFormat({ type: "auto", decimals: 1 })).toBeUndefined();
    expect(parseColumnFormat({})).toBeUndefined();
  });

  it("tells the kind of a value", () => {
    expect(valueKind(3)).toBe("number");
    expect(valueKind("12.5")).toBe("number");
    expect(valueKind("2026-12-01")).toBe("date");
    expect(valueKind("2026-13-45")).toBe("text");
    expect(valueKind("Release 1")).toBe("text");
  });
});
