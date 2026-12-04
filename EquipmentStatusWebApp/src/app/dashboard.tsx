"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { getSnapshot, setStatus } from "../lib/api";
import { durations, fleetIntervals, formatDuration, intervals, validRange } from "../lib/history";
import { Equipment, Snapshot, STATUSES, STATUS_INFO, Status } from "../lib/model";

type Preset = "24h" | "7d" | "30d" | "custom";
const RANGE_MS: Record<Exclude<Preset, "custom">, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
};

function dateTime(time: number): string {
  return new Date(time).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : "An unexpected error occurred.";
}

function Badge({ status }: { status: Status }) {
  return <span className={`badge ${status.toLowerCase()}`}><span aria-hidden="true" className="dot" />{status} · {STATUS_INFO[status].label}</span>;
}

function FleetPie({ equipment }: { equipment: Equipment[] }) {
  const counts = STATUSES.map((status) => ({
    name: status,
    value: equipment.filter((machine) => machine.status === status).length,
  }));
  return (
    <div className="pie-layout">
      <div className="pie-chart" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={counts} dataKey="value" nameKey="name" innerRadius="57%" outerRadius="88%" paddingAngle={0} isAnimationActive={false}>
              {counts.map(({ name }) => <Cell key={name} fill={STATUS_INFO[name].color} stroke="white" strokeWidth={2} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="pie-center"><strong>{equipment.length}</strong><span>machines</span></div>
      </div>
      <div className="legend">
        {counts.map(({ name, value }) => (
          <div className="legend-row" key={name}>
            <span className={`legend-dot ${name.toLowerCase()}`} aria-hidden="true" />
            <span><strong>{name}</strong><small>{STATUS_INFO[name].label}</small></span>
            <span className="legend-value">{value} <small>{equipment.length ? Math.round(value / equipment.length * 100) : 0}%</small></span>
          </div>
        ))}
      </div>
    </div>
  );
}

function FleetChart({ snapshot, start, end }: { snapshot: Snapshot; start: number; end: number }) {
  const data = useMemo(() => fleetIntervals(snapshot.equipment.map((item) => snapshot.histories[item.id]), start, end), [snapshot, start, end]);
  return (
    <>
      <div className="chart-wrap">
        <div className="chart-scale" aria-hidden="true"><span>100%</span><span>50%</span><span>0%</span></div>
        <svg className="fleet-chart" viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label="Fleet state percentages over the selected timeframe. Unrecorded periods are shown as gaps.">
          <rect x="0" y="0" width="1000" height="200" fill="#f2f4f4" />
          {data.flatMap((interval) => {
            let top = 200;
            return STATUSES.map((status) => {
              const height = interval.shares[status] * 2;
              top -= height;
              return <rect key={`${interval.start}-${status}`} x={(interval.start - start) / (end - start) * 1000} y={top} width={(interval.end - interval.start) / (end - start) * 1000} height={height} fill={STATUS_INFO[status].color}>
                <title>{`${dateTime(interval.start)} – ${dateTime(interval.end)}: ${status} ${interval.shares[status].toFixed(1)}% (${interval.known} known machines)`}</title>
              </rect>;
            });
          })}
        </svg>
      </div>
      <div className="axis-labels"><span>{dateTime(start)}</span><span>{dateTime(end)}</span></div>
      <div className="inline-legend">{STATUSES.map((status) => <span key={status}><i className={`legend-dot ${status.toLowerCase()}`} />{status}</span>)}<span><i className="legend-dot unknown" />No recorded state</span></div>
      <p className="chart-note">Percentages include only machines with a known state at each moment. Hover over the chart for details.</p>
      <details className="data-details">
        <summary>View fleet chart data</summary>
        <div className="table-scroll"><table><thead><tr><th>From</th><th>To</th><th>Known</th>{STATUSES.map((status) => <th key={status}>{status}</th>)}</tr></thead>
          <tbody>{data.map((item) => <tr key={item.start}><td>{dateTime(item.start)}</td><td>{dateTime(item.end)}</td><td>{item.known}</td>{STATUSES.map((status) => <td key={status}>{item.known ? `${item.shares[status].toFixed(1)}%` : "—"}</td>)}</tr>)}</tbody>
        </table></div>
      </details>
    </>
  );
}

function MachineHistory({ snapshot, id, start, end }: { snapshot: Snapshot; id: string; start: number; end: number }) {
  const data = useMemo(() => intervals(snapshot.histories[id], start, end), [snapshot, id, start, end]);
  const totals = durations(data);
  return (
    <>
      <div className="duration-grid">
        {STATUSES.map((status) => <div key={status}><span className={`legend-dot ${status.toLowerCase()}`} /><small>{status}</small><strong>{formatDuration(totals[status])}</strong></div>)}
      </div>
      <div className="timeline" role="img" aria-label="Machine state history for the selected period. Details are available below.">
        {data.map((item, index) => <div key={`${item.start}-${index}`} className={item.status?.toLowerCase() ?? "unknown"} style={{ width: `${(item.end - item.start) / (end - start) * 100}%` }} title={`${item.status ?? "Unknown"}: ${dateTime(item.start)} – ${dateTime(item.end)}`} />)}
      </div>
      <div className="axis-labels"><span>{dateTime(start)}</span><span>{dateTime(end)}</span></div>
      <details className="data-details">
        <summary>View machine intervals</summary>
        <div className="table-scroll"><table><thead><tr><th>State</th><th>From</th><th>To</th><th>Duration</th></tr></thead>
          <tbody>{data.map((item, index) => <tr key={`${item.start}-${index}`}><td>{item.status ? `${item.status} · ${STATUS_INFO[item.status].label}` : "Unknown"}</td><td>{dateTime(item.start)}</td><td>{dateTime(item.end)}</td><td>{formatDuration(item.end - item.start)}</td></tr>)}</tbody>
        </table></div>
      </details>
    </>
  );
}

export default function Dashboard() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [preset, setPreset] = useState<Preset>("24h");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [pendingStatus, setPendingStatus] = useState<Status | null>(null);
  const [saving, setSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const alive = useRef(false);
  const loading = useRef(false);
  const queued = useRef(false);
  const savingRef = useRef(false);
  const generation = useRef(0);

  const refresh = useCallback(async () => {
    if (loading.current || savingRef.current) {
      queued.current = true;
      return;
    }
    loading.current = true;
    do {
      queued.current = false;
      const currentGeneration = generation.current;
      try {
        const result = await getSnapshot();
        if (alive.current && currentGeneration === generation.current) {
          setSnapshot(result);
          setUpdatedAt(Date.now());
          setError(null);
          setSelectedId((id) => result.equipment.some((item) => item.id === id) ? id : result.equipment[0]?.id ?? null);
        }
      } catch (reason) {
        if (alive.current && currentGeneration === generation.current) setError(message(reason));
      }
    } while (alive.current && queued.current && !savingRef.current);
    loading.current = false;
  }, []);

  useEffect(() => {
    alive.current = true;
    const initial = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh();
    }, 5000);
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      alive.current = false;
      window.clearTimeout(initial);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [refresh]);

  const machine = snapshot?.equipment.find((item) => item.id === selectedId);
  const end = preset === "custom" ? Date.parse(customEnd) : updatedAt ?? 0;
  const start = preset === "custom" ? Date.parse(customStart) : end - RANGE_MS[preset];
  const rangeValid = validRange(start, end) && (preset !== "custom" || (updatedAt !== null && end <= updatedAt));

  async function confirmChange() {
    if (!machine || !pendingStatus || savingRef.current) return;
    const id = machine.id;
    const target = pendingStatus;
    savingRef.current = true;
    generation.current++;
    setSaving(true);
    setActionMessage(null);
    try {
      await setStatus(id, target);
      if (alive.current) setActionMessage(`Observed ${id} as ${target} at ${dateTime(Date.now())}. A concurrent change may affect this result.`);
    } catch (reason) {
      if (alive.current) setActionMessage(`Update not confirmed: ${message(reason)} The change may still have been applied.`);
    } finally {
      savingRef.current = false;
      if (alive.current) {
        setSaving(false);
        setPendingStatus(null);
        void refresh();
      }
    }
  }

  return (
    <main className="shell">
      <header className="header">
        <div><div className="eyebrow"><span className="brand-mark">E</span> EQUIPMENT STATUS <span className="demo-tag">LOCAL DEMO</span></div><h1>Factory overview</h1><p>Monitor your machines and keep production moving.</p></div>
        <div className={`connection ${error ? "connection-error" : ""}`} role="status">
          <span className="connection-dot" />{error ? "Connection issue" : updatedAt ? "Auto-refresh on" : "Connecting"}
          <small>{updatedAt ? `Last updated ${dateTime(updatedAt)}` : "Waiting for data"}</small>
        </div>
      </header>

      {error && <div className="alert" role="alert"><strong>Could not refresh data.</strong> {error} {snapshot ? "Showing the last successful snapshot; it may be out of date." : "Check that the local API is running."} <button className="link-button" onClick={() => void refresh()}>Retry</button></div>}
      {!snapshot && !error && <div className="panel empty">Loading equipment…</div>}
      {snapshot && <>
        <div className="section-heading"><div><span className="section-kicker">LIVE SNAPSHOT</span><h2>At a glance</h2></div><span className="subtle">Refreshes every 5 seconds</span></div>
        <div className="overview-grid">
          <section className="panel fleet-panel"><div className="panel-heading"><div><h3>Fleet status</h3><p>Current distribution of all machines</p></div><span className="panel-icon">◒</span></div>
            {snapshot.equipment.length ? <FleetPie equipment={snapshot.equipment} /> : <p className="empty compact">No machines found.</p>}
          </section>
          <section className="panel machines-panel"><div className="panel-heading"><div><h3>Machines</h3><p>Select a machine to inspect or update it</p></div><span className="count-pill">{snapshot.equipment.length} total</span></div>
            <div className="machine-list">{snapshot.equipment.map((item) => <button key={item.id} className={`machine-row ${item.id === selectedId ? "selected" : ""}`} disabled={saving} onClick={() => { setSelectedId(item.id); setPendingStatus(null); setActionMessage(null); }} aria-pressed={item.id === selectedId}>
              <span className="machine-icon" aria-hidden="true">▦</span><span className="machine-name">{item.id}<small>Equipment</small></span><Badge status={item.status} /><span className="chevron" aria-hidden="true">›</span>
            </button>)}</div>
            {!snapshot.equipment.length && <p className="empty compact">Add equipment using the existing backend to see it here.</p>}
          </section>
        </div>

        {machine && <section className="panel action-panel"><div><span className="section-kicker">SELECTED MACHINE</span><h3>{machine.id}</h3><Badge status={machine.status} /></div>
          <div className="action-controls"><span className="control-label">Set current state</span><div className="state-buttons">{STATUSES.map((status) => <button key={status} className={`state-button ${status.toLowerCase()} ${pendingStatus === status ? "active" : ""}`} disabled={saving || status === machine.status} onClick={() => { setPendingStatus(status); setActionMessage(null); }}>{status}</button>)}</div></div>
          {pendingStatus && <div className="confirm-box"><span>Change <strong>{machine.id}</strong> to <strong>{pendingStatus} · {STATUS_INFO[pendingStatus].label}</strong>?</span><div><button className="button secondary" onClick={() => setPendingStatus(null)} disabled={saving}>Cancel</button><button className="button primary" onClick={() => void confirmChange()} disabled={saving}>{saving ? "Saving…" : "Confirm change"}</button></div></div>}
          {actionMessage && <p className="action-message" role="status">{actionMessage}</p>}
        </section>}

        <div className="section-heading history-heading"><div><span className="section-kicker">HISTORY & INSIGHTS</span><h2>Explore the history</h2></div><span className="subtle">Times shown in your local timezone</span></div>
        <div className="range-panel"><div className="range-buttons" aria-label="History timeframe">{(["24h", "7d", "30d", "custom"] as const).map((range) => <button key={range} className={preset === range ? "active" : ""} onClick={() => setPreset(range)} aria-pressed={preset === range}>{range === "custom" ? "Custom" : range === "24h" ? "24 hours" : range === "7d" ? "7 days" : "30 days"}</button>)}</div>
          {preset === "custom" && <div className="custom-range"><label>From <input type="datetime-local" value={customStart} onChange={(event) => setCustomStart(event.target.value)} /></label><label>To <input type="datetime-local" value={customEnd} onChange={(event) => setCustomEnd(event.target.value)} /></label></div>}
        </div>
        {!rangeValid && <div className="alert">Choose a valid start and end in the past, with the start before the end.</div>}
        {rangeValid && <div className="history-grid">
          <section className="panel"><div className="panel-heading"><div><h3>Fleet over time</h3><p>Share of known machines in each state</p></div><span className="panel-icon">▥</span></div>
            {snapshot.equipment.length ? <FleetChart snapshot={snapshot} start={start} end={end} /> : <p className="empty compact">No fleet history available.</p>}
          </section>
          <section className="panel"><div className="panel-heading"><div><h3>Machine timeline</h3><p>{machine ? `State history for ${machine.id}` : "Select a machine to view its history"}</p></div><span className="panel-icon">◷</span></div>
            {machine ? <MachineHistory snapshot={snapshot} id={machine.id} start={start} end={end} /> : <p className="empty compact">No machine selected.</p>}
          </section>
        </div>}
      </>}
      <footer>Equipment Status <span>·</span> Local demo <span>·</span> Data provided by the local API</footer>
    </main>
  );
}
