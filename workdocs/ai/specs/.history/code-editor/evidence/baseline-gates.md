# Baseline gates - R21 code-editor

- Base commit: `d42839210fd30e6b0f590e90489b445699e421cd` (`DECAF-895: docs(handoff): hand off the for-react rewrite
  before R13 run A`, branch `DECAF-895_newForReact`).
- Working tree: holds the uncommitted R13 `crud`, R14 `lists-and-tables` and R15 `routes-page-shell` planning/work
  (326 changed or untracked entries) - preserved as-is, not committed and not altered by this planning run.
- Run from `/home/demerson/development/pdm/decaf/decaf-ts/for-react`, 2026-12-30, one heavy command at a time.
- Code index: no Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent). Mapping used
  the source tree and the for-angular reference checkout.
- Reference: for-angular `DECAF-26_newForAngular` HEAD `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (read-only). The
  roadmap pin is `b618a724`; no `src/code-editor/` path changed between `b618a724` and `80bb2db4`
  (`evidence/reference-delta.md`).

| Gate | Command | Result |
| --- | --- | --- |
| Lint | `npm run lint` | exit 0, clean |
| Type-check | `npx tsc --noEmit -p tsconfig.json` | exit 0, no output |
| Scoped Jest (code-editor area) | `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/code-editor.spec.tsx tests/integration/code-editor-demo.spec.tsx` | exit 0, `Test Suites: 2 passed, 2 total`, `Tests: 29 passed, 29 total`, 2.479 s |
| All Jest tests | `npm run test:all` | exit 0, `Test Suites: 315 passed, 315 total`, `Tests: 3828 passed, 3828 total`, 107.692 s |
| Circular dependencies | `npm run test:circular` | exit 0, `no circular dependency was found in your project.` |
| Program gate | `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs` | exit 0, `ok: 34 rows, 357 for-angular sources, 25 contracts` |

Build-only gates (`npm run build:prod && npm run test:lib`, `npm run build-storybook`) were not re-run by the planner
because they write generated output (`lib/`, `storybook-static/`, refreshed `src/assets/core.css`) and this run may
write only inside `workdocs/ai/specs/features/code-editor/`. The R15 completion report
(`../routes-page-shell/REPORT.md`) records them green on this same working tree: `test:lib OK — 13 esm, 12 cjs and 50
declared targets verified` and `Storybook build completed successfully`.

No gate is red before the change.

Existing behaviour the row touches (included in the full run, all green):

- old component and entry: `src/code-editor/components/code-editor/CodeEditor.tsx:308` (`CodeEditor`), `:424`
  (`CodeEditorComponent`), `:434` (`RgxCodeEditor`), `:70` (`CodeEditorProps`), `:125` (`CodeEditorHandle`), `:49`
  (`CodeEditorMode`); `src/code-editor/public-api.ts:1-10`; `src/code-editor/index.ts`; `src/code-editor/README.md`
- consumers the row updates under W2: `src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx:10,115`,
  `demo/pages/CodeEditorPage.tsx:4-5,131-138`, `tests/unit/code-editor.spec.tsx`,
  `tests/integration/code-editor-demo.spec.tsx:40,74,102,130,158`,
  `tests/integration/agent/chat-artifact-panels.spec.tsx:88-115`
- reused library surface: `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:68,161`,
  `src/lib/engine/constants.ts:27`, `src/lib/utils/helpers.ts:35,1005`, `src/lib/engine/RgxNodeView.tsx:15,44`,
  `src/lib/engine/render-tree.ts:370`, `src/lib/engine/RgxRenderingEngine.tsx:236`,
  `src/lib/engine/ComponentRegistry.ts:10,70`, `src/lib/components/register-defaults.ts:81`,
  `src/lib/shared/theme-testing.ts:65`
- shipped i18n key already present: `src/lib/i18n/data/en.json:1464` and `pt.json:1464`
  (`component.code_editor.aria_label`: `Code editor` / `Editor de código`)
- installed CodeMirror packages and `@uiw/react-codemirror` already in `package.json` dependencies and
  `package-lock.json`; generated `src/assets/core.css` lacks the entry-only utilities
  `h-[var(--code-editor-height,160px)]`, `min-h-[var(--code-editor-min-height,160px)]`, `resize-y`, `max-h-30` and
  `field-sizing-content`
- guards included in the full run: `tests/unit/surface.spec.ts`, `tests/unit/rendering.spec.tsx`,
  `tests/unit/components/theme-contract.spec.tsx`, `tests/unit/components/theme-parity.spec.ts`, the five POLICY S2
  specs (`security-f2-html-sinks`, `security-f3-url-allowlist`, `barcode-sink-gate`, `fa1-empty-state-xss`,
  `fa2-svg-sanitizer`)
- `src/diagrams/**` (AD-010, W8) reads the editor only through its host contract and is untouched; `src/agent/**` is
  R17 and receives only the W2 import/call update
