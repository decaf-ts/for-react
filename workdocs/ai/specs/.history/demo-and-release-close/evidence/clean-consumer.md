# Clean-consumer evidence (R33)

Date: 2026-12-30

Command:

```bash
node tests/package/clean-consumer-builds.mjs
```

The script builds `lib/` with `npm run build:prod`, packs the root with
`npm pack --pack-destination <temp> --json`, checks the tarball manifest with
`npm pack --dry-run --json`, extracts the tarball into a fresh per-case consumer
under a temporary folder removed at the end, symlinks the repository
`node_modules` entries except omitted optional peers, and runs
`node_modules/.bin/tsc --noEmit -p tsconfig.json` plus
`node_modules/.bin/vite build --config vite.config.mjs` per case. It runs no
`npm install` and makes no registry request.

## Tarball

- name: `decaf-ts-for-react-0.0.1.tgz`
- size: `3753379` bytes
- sha256: `2f3b808447df2977de21cd0b8d6b58364c48735140d8af46f968f80b4c4f017f`
- inventory: `3494` files, only `package/package.json`, `package/README.md`,
  `package/LICENSE.md` and `package/lib/**`

## Output

```text
pack: decaf-ts-for-react-0.0.1.tgz 3753379 bytes sha256=2f3b808447df2977de21cd0b8d6b58364c48735140d8af46f968f80b4c4f017f
inventory OK — 3494 files, no forbidden paths
network: none - no npm install or registry access
ok  .  peers=none
ok  ./code-editor  peers=@codemirror/*
ok  ./gantt  peers=none
ok  ./diagrams  peers=@decaf-ts/as-graph
ok  ./barcode  peers=@bwip-js/browser
ok  ./math  peers=mathlive
ok  ./cron  peers=cronstrue
ok  ./calendar  peers=date-fns,react-day-picker
ok  ./camera  peers=none
ok  ./scanner  peers=@zxing/browser,@zxing/library
ok  ./kanban  peers=none
ok  ./scrum  peers=none
ok  ./storyboard  peers=none
ok  ./charts  peers=@cortex-js/compute-engine,echarts
ok  ./terminal  peers=@xterm/addon-fit,@xterm/xterm
absent  ./agent
clean consumer OK — 15 cases, 21 omitted optional peers
```

## Omitted optional peers

The root case omits all 21 optional peers declared in `package.json`
(`peerDependenciesMeta.*.optional`): `@bwip-js/browser`,
`@codemirror/autocomplete`, `@codemirror/commands`,
`@codemirror/lang-javascript`, `@codemirror/language`, `@codemirror/lint`,
`@codemirror/state`, `@codemirror/theme-one-dark`, `@codemirror/view`,
`@cortex-js/compute-engine`, `@date-fns/tz`, `@decaf-ts/as-graph`,
`@xterm/addon-fit`, `@xterm/xterm`, `@zxing/browser`, `@zxing/library`,
`cronstrue`, `date-fns`, `echarts`, `mathlive` and `react-day-picker`.

Each entry case links only its allowed peers. `@xterm/addon-fit`,
`@xterm/xterm`, `@zxing/browser` and `@zxing/library` are not installed in the
repository `node_modules`; those two cases therefore also prove the lazy
`import()` loaders tolerate the peers' absence. `@date-fns/tz` is omitted from
every case.
