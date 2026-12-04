import { afterEach, describe, expect, it, vi } from "vitest";
import { getSnapshot, parseStatus, parseTimestamp, setStatus } from "./api";

function response(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });
}

afterEach(() => vi.unstubAllGlobals());

describe("API contract", () => {
  it("validates the numeric status enum and UTC timestamps", () => {
    expect([0, 1, 2].map(parseStatus)).toEqual(["Red", "Yellow", "Green"]);
    expect(() => parseStatus(3)).toThrow();
    expect(() => parseStatus("Red")).toThrow();
    expect(parseTimestamp("2026-01-02T03:04:05")).toBe(Date.parse("2026-01-02T03:04:05Z"));
    expect(parseTimestamp("2026-01-02T03:04:05+01:00")).toBe(Date.parse("2026-01-02T03:04:05+01:00"));
    expect(() => parseTimestamp("invalid")).toThrow();
  });

  it("maps equipment and history responses", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response([{ id: "machine 1", status: 2 }])).mockResolvedValueOnce(response([
      { id: "event", equipmentId: "machine 1", status: 0, timeStamp: "2026-01-02T03:04:05" },
    ])));
    const snapshot = await getSnapshot();
    expect(snapshot.equipment).toEqual([{ id: "machine 1", status: "Green" }]);
    expect(snapshot.histories["machine 1"][0].status).toBe("Red");
    expect(fetch).toHaveBeenLastCalledWith("/backend/equipment/machine%201/statuschanges", expect.objectContaining({ cache: "no-store" }));
  });

  it("rejects incomplete or invalid histories rather than reporting a partial fleet", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response([{ id: "a", status: 1 }])).mockResolvedValueOnce(response({}, 500)));
    await expect(getSnapshot()).rejects.toThrow("500");
  });

  it("checks machine existence, submits query parameters, and verifies the state", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(response(0)).mockResolvedValueOnce(response({ id: "a", status: 2 }, 201)).mockResolvedValueOnce(response(2));
    vi.stubGlobal("fetch", fetchMock);
    await setStatus("a", "Green");
    expect(fetchMock).toHaveBeenNthCalledWith(2, "/backend/equipment/setstatus?id=a&status=Green", expect.objectContaining({ method: "POST" }));
  });

  it("does not submit for a missing machine and reports a mismatch after a write", async () => {
    const missing = vi.fn().mockResolvedValueOnce(response({}, 404));
    vi.stubGlobal("fetch", missing);
    await expect(setStatus("missing", "Red")).rejects.toThrow("404");
    expect(missing).toHaveBeenCalledTimes(1);
    const mismatch = vi.fn().mockResolvedValueOnce(response(0)).mockResolvedValueOnce(response({}, 201)).mockResolvedValueOnce(response(1));
    vi.stubGlobal("fetch", mismatch);
    await expect(setStatus("a", "Green")).rejects.toThrow("could not be confirmed");
  });
});
