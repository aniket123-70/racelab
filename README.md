# RaceLab

[Open the live simulator](https://aniket123-70.github.io/racelab/) · [Aniket Deshpande](https://aniket123-70.github.io/)

Ten customers try to book the last seat. Each sees it available. Who gets a confirmation?

RaceLab replays the same schedule against two C# implementations. You can pause on the first stale write, step back to see what the request read and inspect the code that prevents the duplicate.

## Try it in 30 seconds

1. Click **Run simulation** with the default 10 requests and a 60 ms write delay.
2. Click **Jump to conflict**. At 65 ms, request 2 confirms the seat that request 1 claimed at 60 ms. The atomic version rejects request 2.
3. Set the delay to **0 ms**. Each write now finishes before the next request reads the value. Both versions confirm just one seat. A clean run alone cannot prove the code is safe.

| Experiment | What can go wrong | Protected operation |
| --- | --- | --- |
| Seat booking | More than one confirmation for seat A1 | Compare and swap |
| Flash sale | More than three orders for three items | Conditional decrement with retry |
| View counter | Multiple visitors overwrite one another’s increments | Atomic increment |

**Share** copies a link with the scenario, request count and delay. **CSV** downloads the full trace, including both versions at every step.

## How it works

- [Engine.cs](Engine.cs) schedules a read every 5 simulated milliseconds and a write after the selected delay. Lower request IDs break ties. A request always reads before its own write.
- The unprotected operation trusts the earlier snapshot. The protected operation uses the current value at commit time through `Interlocked.CompareExchange` or `Interlocked.Increment`.
- [Browser.cs](Browser.cs) exposes the .NET 10 engine to [React and TypeScript](Lab.tsx) through WebAssembly. GitHub Pages serves static assets. Each visitor runs the simulation locally.
- [Api.cs](Api.cs) exposes the same engine through an optional ASP.NET Core Minimal API. Both modes produce the same event trace.

The timeline models a repeatable ordering of operations. Its timestamps do not measure server latency or throughput. The diagrams summarize traffic. The event log records every request. The atomic operations protect shared memory inside one process. A multi-server booking system would also need a database constraint or a transactional update.

## Run locally

Install the .NET 10 SDK and Node.js 22 or newer. From the repository root run

```sh
npm ci
npm test
npm run build
npm start
```

Open [the WebAssembly version](http://localhost:5077/) or [the ASP.NET Core version](http://localhost:5077/?engine=api). The API accepts `seat`, `sale` or `counter`, 1–100 requests and a delay from 0–100 ms.

```sh
curl 'http://localhost:5077/api/run?scenario=sale&count=10&delay=60'
```

## Verification and deployment

[Checks.cs](Checks.cs) checks deterministic schedules and exercises the reservation method with parallel callers. GitHub Actions runs the checks, builds the WebAssembly and React app, then publishes `dist` to GitHub Pages on pushes to `main`.

Inter is bundled under the [SIL Open Font License](inter-license.txt).
