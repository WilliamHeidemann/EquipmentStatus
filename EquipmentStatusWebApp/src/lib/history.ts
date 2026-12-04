import { STATUSES, Status, StatusChange } from "./model";

export interface Interval {
  start: number;
  end: number;
  status: Status | null;
}

export interface FleetInterval {
  start: number;
  end: number;
  known: number;
  shares: Record<Status, number>;
}

export function validRange(start: number, end: number): boolean {
  return Number.isFinite(start) && Number.isFinite(end) && start < end;
}

export function intervals(changes: StatusChange[], start: number, end: number): Interval[] {
  if (!validRange(start, end)) return [];
  const sorted = [...changes].sort((a, b) => a.time - b.time);
  const result: Interval[] = [];
  let state: Status | null = null;
  let cursor = start;
  let i = 0;
  while (i < sorted.length) {
    const time = sorted[i].time;
    if (time >= end) break;
    const statuses = new Set<Status>();
    while (i < sorted.length && sorted[i].time === time) statuses.add(sorted[i++].status);
    if (time > cursor) {
      result.push({ start: cursor, end: time, status: state });
      cursor = time;
    }
    // Conflicting records at the same instant have no knowable ordering.
    state = statuses.size === 1 ? [...statuses][0] : null;
  }
  if (cursor < end) result.push({ start: cursor, end, status: state });
  return result;
}

export function durations(items: Interval[]): Record<Status, number> {
  const result: Record<Status, number> = { Red: 0, Yellow: 0, Green: 0 };
  for (const item of items) if (item.status) result[item.status] += item.end - item.start;
  return result;
}

export function fleetIntervals(histories: StatusChange[][], start: number, end: number): FleetInterval[] {
  if (!validRange(start, end)) return [];
  const events = new Map<number, Array<{ status: Status; delta: number }>>();
  function add(time: number, status: Status, delta: number) {
    const atTime = events.get(time) ?? [];
    atTime.push({ status, delta });
    events.set(time, atTime);
  }
  for (const history of histories) {
    for (const item of intervals(history, start, end)) {
      if (item.status) {
        add(item.start, item.status, 1);
        add(item.end, item.status, -1);
      }
    }
  }
  const times = [...new Set([start, end, ...events.keys()])].sort((a, b) => a - b);
  const counts: Record<Status, number> = { Red: 0, Yellow: 0, Green: 0 };
  const result: FleetInterval[] = [];
  for (let i = 0; i < times.length - 1; i++) {
    const time = times[i];
    for (const event of events.get(time) ?? []) counts[event.status] += event.delta;
    const known = STATUSES.reduce((sum, status) => sum + counts[status], 0);
    result.push({
      start: time,
      end: times[i + 1],
      known,
      shares: {
        Red: known ? (100 * counts.Red) / known : 0,
        Yellow: known ? (100 * counts.Yellow) / known : 0,
        Green: known ? (100 * counts.Green) / known : 0,
      },
    });
  }
  return result;
}

export function formatDuration(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return days ? `${days}d ${hours}h ${minutes}m` : hours ? `${hours}h ${minutes}m` : minutes ? `${minutes}m` : `${seconds}s`;
}
