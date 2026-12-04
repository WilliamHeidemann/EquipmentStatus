import { describe, expect, it } from "vitest";
import { durations, fleetIntervals, formatDuration, intervals, validRange } from "./history";
import type { Status, StatusChange } from "./model";

function change(time: number, status: Status, equipmentId = "a"): StatusChange {
  return { id: `${equipmentId}-${time}-${status}`, equipmentId, status, time };
}

describe("machine history", () => {
  it("sorts changes and clips intervals, carrying the state from before the range", () => {
    const data = intervals([change(25, "Red"), change(5, "Green"), change(15, "Yellow"), change(40, "Green")], 10, 30);
    expect(data).toEqual([
      { start: 10, end: 15, status: "Green" },
      { start: 15, end: 25, status: "Yellow" },
      { start: 25, end: 30, status: "Red" },
    ]);
    expect(durations(data)).toEqual({ Red: 5, Yellow: 10, Green: 5 });
  });

  it("leaves time before the first record unknown and handles empty history", () => {
    expect(intervals([change(20, "Red")], 10, 30)).toEqual([
      { start: 10, end: 20, status: null },
      { start: 20, end: 30, status: "Red" },
    ]);
    expect(intervals([], 10, 30)).toEqual([{ start: 10, end: 30, status: null }]);
  });

  it("does not invent an ordering for conflicting simultaneous changes", () => {
    expect(intervals([change(5, "Green"), change(15, "Red"), change(15, "Yellow"), change(25, "Green")], 10, 30)).toEqual([
      { start: 10, end: 15, status: "Green" },
      { start: 15, end: 25, status: null },
      { start: 25, end: 30, status: "Green" },
    ]);
  });

  it("includes the event at the start but not one at the end", () => {
    expect(intervals([change(10, "Red"), change(30, "Green")], 10, 30)).toEqual([{ start: 10, end: 30, status: "Red" }]);
  });

  it("rejects invalid ranges and formats durations", () => {
    expect(validRange(1, 1)).toBe(false);
    expect(validRange(NaN, 1)).toBe(false);
    expect(intervals([], 2, 1)).toEqual([]);
    expect(formatDuration(90_061_000)).toBe("1d 1h 1m");
  });
});

describe("fleet history", () => {
  it("uses only known machines and preserves empty gaps and exact transition times", () => {
    const result = fleetIntervals([
      [change(10, "Red"), change(20, "Green")],
      [change(15, "Yellow", "b")],
    ], 5, 25);
    expect(result).toEqual([
      { start: 5, end: 10, known: 0, shares: { Red: 0, Yellow: 0, Green: 0 } },
      { start: 10, end: 15, known: 1, shares: { Red: 100, Yellow: 0, Green: 0 } },
      { start: 15, end: 20, known: 2, shares: { Red: 50, Yellow: 50, Green: 0 } },
      { start: 20, end: 25, known: 2, shares: { Red: 0, Yellow: 50, Green: 50 } },
    ]);
  });

  it("handles no machines and simultaneous transitions", () => {
    expect(fleetIntervals([], 0, 10)[0].known).toBe(0);
    const data = fleetIntervals([[change(0, "Red"), change(5, "Green")], [change(0, "Green", "b"), change(5, "Red", "b")]], 0, 10);
    expect(data.map((item) => item.shares)).toEqual([
      { Red: 50, Yellow: 0, Green: 50 },
      { Red: 50, Yellow: 0, Green: 50 },
    ]);
  });
});
