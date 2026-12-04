import { Equipment, Snapshot, STATUSES, Status, StatusChange } from "./model";

function object(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error("The API returned an invalid object.");
  }
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) throw new Error("The API returned an invalid identifier.");
  return value;
}

export function parseStatus(value: unknown): Status {
  if (typeof value === "number" && Number.isInteger(value) && value >= 0 && value < STATUSES.length) {
    return STATUSES[value];
  }
  throw new Error("The API returned an invalid status.");
}

export function parseTimestamp(value: unknown): number {
  if (typeof value !== "string") throw new Error("The API returned an invalid timestamp.");
  // SQLite can return a DateTime without its original UTC kind.
  const utc = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value) ? value : `${value}Z`;
  const time = Date.parse(utc);
  if (!Number.isFinite(time)) throw new Error("The API returned an invalid timestamp.");
  return time;
}

function equipmentFrom(value: unknown): Equipment {
  const data = object(value);
  return { id: text(data.id), status: parseStatus(data.status) };
}

function changeFrom(value: unknown, equipmentId: string): StatusChange {
  const data = object(value);
  const id = text(data.id);
  const actualEquipmentId = text(data.equipmentId);
  if (actualEquipmentId !== equipmentId) throw new Error("The API returned history for another machine.");
  return { id, equipmentId, status: parseStatus(data.status), time: parseTimestamp(data.timeStamp) };
}

async function request(path: string, init?: RequestInit): Promise<unknown> {
  const response = await fetch(`/backend${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`API request failed (${response.status}).`);
  return response.json();
}

function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new Error("The API returned an invalid list.");
  return value;
}

export async function getEquipment(): Promise<Equipment[]> {
  return array(await request("/equipment")).map(equipmentFrom);
}

export async function getStatus(id: string): Promise<Status> {
  return parseStatus(await request(`/equipment/${encodeURIComponent(id)}/status`));
}

export async function getHistory(id: string): Promise<StatusChange[]> {
  return array(await request(`/equipment/${encodeURIComponent(id)}/statuschanges`))
    .map((value) => changeFrom(value, id));
}

export async function getSnapshot(): Promise<Snapshot> {
  const equipment = await getEquipment();
  const histories: Record<string, StatusChange[]> = Object.create(null);
  let next = 0;
  async function worker() {
    while (next < equipment.length) {
      const machine = equipment[next++];
      histories[machine.id] = await getHistory(machine.id);
    }
  }
  const results = await Promise.allSettled(Array.from({ length: Math.min(6, equipment.length) }, worker));
  const failure = results.find((result) => result.status === "rejected");
  if (failure?.status === "rejected") throw failure.reason;
  return { equipment, histories };
}

export async function setStatus(id: string, status: Status): Promise<void> {
  await getStatus(id);
  const query = new URLSearchParams({ id, status });
  await request(`/equipment/setstatus?${query}`, { method: "POST" });
  const observed = await getStatus(id);
  if (observed !== status) {
    throw new Error("The requested state could not be confirmed. Refresh and try again.");
  }
}
