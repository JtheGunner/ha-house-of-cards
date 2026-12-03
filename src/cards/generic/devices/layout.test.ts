import { describe, expect, it } from "vitest";
import { nextLayout, TABLE_STATE } from "./layout";

const box = (offsetWidth: number, scrollWidth: number, scrollbar = 0) => ({
  offsetWidth,
  clientWidth: offsetWidth - scrollbar,
  scrollWidth,
});

describe("nextLayout", () => {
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
});
