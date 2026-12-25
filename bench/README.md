# Rendering benchmarks (`for-react`)

Opt-in benchmark harness for the React rendering engine
(`RgxRenderingEngine` field-definition build and React element render),
SAA-5403 / plan P1-9b. Design/harness only — `for-react` cleanup remains
deferred; no runtime changes and no default test-run change.

## Commands

Run from this package root:

```sh
npm run bench:rendering          # measure, self-check and print (no writes)
npm run bench:rendering:check    # measure + ratio-based regression check against the fixture
npm run bench:rendering:update   # measure and overwrite the baseline fixture
```

The benchmark runs through a dedicated Jest config (`jest.bench.config.cjs`)
whose `testRegex` matches only `bench/*.bench.tsx`, so `test:all`/CI never run
it.

## Files

- `bench/rendering.bench.tsx` — benchmark spec: stub component registration,
  generated 10/50/nested models, `toFieldDefinition` build, `render` repeat
  renders, memoized reference materializer/renderer, self-checks, baseline
  compare/update, bundle probes.
- `jest.bench.config.cjs` — opt-in Jest config for the benchmark only.
- `tests/fixtures/bench/rendering-baseline.json` — committed baseline snapshot
  (`rendering-bench@1`, issue SAA-5403).

## What is measured

| Workload | Meaning |
| --- | --- |
| `definitionBuild.{10,50,nested}` | current metadata-derived `toFieldDefinition` build |
| `repeatRender.{10,50,nested}` | repeated `RgxRenderingEngine.render` (definition + React element + form registration) |
| `memoizedBuild.{10,50,nested}` | harness-local reference memoization: cached structure cloned + per-instance value refresh |
| `memoizedRender.{10,50,nested}` | memoized definition rendered via `fromFieldDefinition` |
| `ratios.uncachedOverMemoized.*` | headroom between uncached and memoized reference (P1-4a target evidence) |

Also recorded: `deterministicIds` (`withPk`, `renderElementKey`,
`withoutRendererId` — the latter is currently `false` because the React engine
falls back to `Math.random()` when no renderer id is supplied), bundle sizes of
the engine chunk and `lib/{cjs,esm}/lib/engine` (raw + gzip), and budgets.

## Thresholds and budgets

- `latencyRegressionRatio: 1.5` — `p50Ms` may not exceed 1.5x the snapshot
  baseline in `--check` mode.
- `bundleGrowthRatio: 1.05` — engine/engine-directory byte size may not grow
  more than 5%.
- `memoizationExpectedMinRatio: 1.2` — target reference for P1-4a; actual
  ratios are recorded in the snapshot.

Opt-in and ratio-based to avoid CI blowup and machine jitter. Rebuild
`lib/` (`npm run build:prod`) before updating bundle baselines.

## P1-4a consumption

P1-4a (`SAA-5409`) consumes the React design baseline (`definitionBuild.*`,
`repeatRender.*`, `ratios`, `deterministicIds.withoutRendererId`) as the
before-state for the deferred React phase and updates this snapshot through the
normal commit gate.
