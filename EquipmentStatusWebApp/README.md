# Equipment Status dashboard

A localhost-only Next.js dashboard for the existing Equipment Status API. It shows current machine states, state durations for an individual machine, and the fleet's historical state distribution. Workers can change a machine's current state; historical edits and machine management are not included.

## Run locally

1. Install Node.js 24 LTS (or Node.js 26+) and the .NET SDK required by the backend.
2. From `EquipmentStatusBackend`, run `dotnet run --project EquipmentStatus.API --launch-profile http`. The API listens at `http://localhost:5153` by default and uses the existing SQLite database in the local application data directory. Populate the database using the existing backend/CLI if it has no machines.
3. From `EquipmentStatusWebApp`, run `npm ci` and then `npm run dev`. Open `http://localhost:3000` on the same computer.

The Next.js server proxies `/backend/*` to the API, so no browser CORS configuration is needed. To use a different local API URL, set `EQUIPMENT_API_URL` before starting Next.js, for example `EQUIPMENT_API_URL=http://localhost:5154 npm run dev`. Restart the server after changing it. The URL must be reachable by the Next.js server. Do not expose this unauthenticated demo to a network.

## Behavior and limitations

- The dashboard refreshes every five seconds while visible and on return to the tab. It shows the last successful refresh time and warns when data cannot be refreshed. Requests are uncached, but polling and sequential API calls do not provide an instantaneous or atomic snapshot.
- The pie chart uses the current equipment list. The history charts use a selectable 24-hour, 7-day, 30-day, or custom range. Dates are displayed in the browser's local timezone; stored timestamps are interpreted as UTC. Durations are clipped to the selected interval.
- Historical fleet percentages include only machines with a known recorded state at each instant. Time before a machine's first event is unknown; a period with no known machines is shown as a gap. Conflicting changes at the same timestamp are treated as unknown until the next unambiguous change because the API does not provide an ordering. Tables under the charts provide non-color-only details.
- The API returns all history per machine with no range or bulk endpoint. The app fetches histories with bounded concurrency. A failed history request causes the dashboard to retain the last complete snapshot and display an error, not show partial fleet calculations. This approach is intended for a small demo, not large datasets.
- The unchanged API can return success when a machine no longer exists. Before a change, the dashboard checks that the machine exists and reads its status again after submitting. This is best-effort verification: it cannot prove which actor caused the observed state or prevent a concurrent update.
- Status updates use the existing API's query-string parameters. Machine IDs are supplied by the backend, which has no separate display-name field.

## Checks

Run `npm test`, `npm run lint`, and `npm run build` in this directory. The backend tests can be run with `dotnet test EquipmentStatus.slnx` from `EquipmentStatusBackend`.
