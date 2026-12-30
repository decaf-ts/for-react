# Code editor checks

Build: `npm run lint`; `npx tsc --noEmit -p tsconfig.json`
Run code-editor: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/code-editor.spec.tsx`
Run parity: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/code-editor-theme-parity.spec.ts`
Run integration: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/integration/code-editor-demo.spec.tsx tests/integration/agent/chat-artifact-panels.spec.tsx`
Run surface: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/surface.spec.ts tests/unit/rendering.spec.tsx tests/unit/components/theme-contract.spec.tsx`
Run s2: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/security-f2-html-sinks.spec.tsx tests/unit/security-f3-url-allowlist.spec.tsx tests/unit/barcode-sink-gate.spec.tsx tests/integration/fa1-empty-state-xss.spec.tsx tests/integration/fa2-svg-sanitizer.spec.tsx`
Run circular: `npm run test:circular`
Run program: `node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs`
Run lib: `npm run test:lib`
Run full: `npm run test:all`
Run storybook: `npm run build-storybook`
Plan: `workdocs/ai/specs/features/code-editor/plan.md`

21 checks in 4 slices · 5 one-way doors · 0 open, of which 0 block

The new specs live at `tests/unit/components/code-editor.spec.tsx` (32 cases) and
`tests/unit/components/code-editor-theme-parity.spec.ts` (1 case); the legacy `tests/unit/code-editor.spec.tsx` is
removed. Test names in the proofs below are the names the specs must use; the implementer keeps them as written.
Fixed counts: code-editor 32, parity 1. Caller integration specs stay at their existing names and only gain the waits
the lazy CodeMirror mount needs.

## Checks

### S1 - entry surface, component contract, theme and registration

**C1** - The entry exports the nine new symbols and removes the three old aliases (AC 1, door 1)
Proof: run code-editor | ✓ exports the DecafCodeEditor entry surface without the old aliases

**C2** - registerCodeEditorComponents registers ngx-decaf-code-editor as display, idempotently and without import side effects (AC 2, door 5)
Proof: run code-editor | ✓ registers the ngx-decaf-code-editor tag as display without import side effects

**C3** - The component folder carries the pattern files, a type-only theme, README sections and the eight stories (AC 3, AC 7, AC 8)
Proof: run code-editor | ✓ ships the component folder with a type-only theme, README and stories

**C4** - codeEditorTheme and codeEditorSyntaxTokens deep-equal the for-angular reference at 80bb2db4 (AC 4, door 3)
Proof: run parity | ✓ matches codeEditorTheme and codeEditorSyntaxTokens to the for-angular reference

**C5** - The theme prop override merges one level deep and reaches every active slot through the DOM (AC 5)
Proof: run code-editor | ✓ merges the theme override into every active slot

**C6** - StrictMode and server rendering emit the host without window access or CodeMirror evaluation (AC 6, door 4)
Proof: run code-editor | ✓ renders under StrictMode and on the server without window or CodeMirror import

**C7** - The component declares the reference props, defaults and unions and exposes the React 19 ref handle (AC 24, AC 25)
Proof: run code-editor | ✓ declares the for-angular props with their defaults and unions
Proof: run code-editor | ✓ exposes the React 19 ref handle with view, state, editor and focus

### S2 - lazy lifecycle, modes and controlled document

**C8** - Mount calls loadCodeMirror in an effect and mounts the real EditorView inside the host (AC 9, door 4)
Proof: run code-editor | ✓ mounts a real CodeMirror editor lazily inside the host element

**C9** - A rejected CodeMirror import renders the native fallback with mode rows, field-sizing-content and bound props, and emits through both paths (AC 10, AC 17)
Proof: run code-editor | ✓ falls back to the textarea when a CodeMirror module fails to load
Proof: run code-editor | ✓ sizes the fallback textarea by mode and auto-grows only in formula mode
Proof: run code-editor | ✓ binds code, placeholder and resolved aria label on the fallback textarea
Proof: run code-editor | ✓ emits onCodeChange and node.emit codeChange from the fallback textarea

**C10** - Unmount destroys the mounted view once and ignores a load that settles later (AC 11)
Proof: run code-editor | ✓ destroys the mounted view once on unmount and ignores load after unmount

**C11** - Code mode enables line numbers, fold gutter, lint gutter and the compile-only Syntax diagnostic, with none for blank documents (AC 12)
Proof: run code-editor | ✓ enables line numbers, fold gutter, lint gutter and only the compile-only Syntax diagnostic in code mode
Proof: run code-editor | ✓ reports no diagnostic for empty or whitespace-only code in code mode

**C12** - Formula mode omits the code extensions and host slot, and a mode prop change reconfigures the same view (AC 13, AC 14)
Proof: run code-editor | ✓ omits line numbers, fold gutter and diagnostics in formula mode with the formula host slot
Proof: run code-editor | ✓ reconfigures the live view when the mode prop changes keeping the same view instance

**C13** - Seeds, synced code props, document edits and echo suppression keep the view stable through onCodeChange and node.emit (AC 15, AC 16)
Proof: run code-editor | ✓ seeds the editor with the initial code value
Proof: run code-editor | ✓ emits onCodeChange and node.emit codeChange on document edits
Proof: run code-editor | ✓ syncs a changed code prop into the existing view without dispatching equal values
Proof: run code-editor | ✓ suppresses echo updates and preserves selection after emitting

### S3 - theme, palette, i18n, geometry and accessibility

**C14** - Every theme slot renders in code, formula and fallback states, and height and minHeight follow the reference rules (AC 18, AC 19)
Proof: run code-editor | ✓ renders every theme slot in code mode, formula mode and the fallback
Proof: run code-editor | ✓ sets the inline height and minHeight from the inputs
Proof: run code-editor | ✓ carries the var-based default classes and ignores height and minHeight in formula mode

**C15** - One Dark stays active in both palettes and with enableDarkMode false, and the three syntax families render their palette classes (AC 20, door 3)
Proof: run code-editor | ✓ keeps One Dark in light, dark and enableDarkMode false and recolours the syntax tokens
Proof: run code-editor | ✓ applies the three palette syntax classes to rendered keyword, name and comment spans

**C16** - The media service toggles dcf-palette-dark on the host through enableDarkMode and keeps the same view (AC 21)
Proof: run code-editor | ✓ toggles dcf-palette-dark on the host with the media service and enableDarkMode

**C17** - Accessible names resolve from ariaLabel or the translated key, update on language change, and draw one focus indicator with the transparent CodeMirror outline (AC 22, AC 23)
Proof: run code-editor | ✓ resolves the accessible name from ariaLabel or the translated catalog key and updates on language change
Proof: run code-editor | ✓ uses one focus indicator on the host and fallback and installs the transparent CodeMirror focus outline

### S4 - callers, shared files, tests and gates

**C18** - The demo and agent callers move to DecafCodeEditor and their integration specs pass against the lazy mount (AC 26)
Proof: run code-editor | ✓ updates the demo and agent callers to DecafCodeEditor
Proof: run integration | ✓ renders the seeded transform snippet in code mode
Proof: run integration | ✓ switches to formula mode from the mode selector
Proof: run integration | ✓ mounts a real CodeMirror for editable code

**C19** - The new component spec and theme parity spec replace the legacy code-editor spec (AC 27)
Proof: run code-editor | ✓ ships the component spec and theme parity spec without the legacy spec
Proof: run parity | ✓ matches codeEditorTheme and codeEditorSyntaxTokens to the for-angular reference

**C20** - CodeMirror stays optional peers with no uiw wrapper and the Tailwind source scans and ships the entry utilities (AC 28, door 4)
Proof: run code-editor | ✓ keeps CodeMirror as optional peers and scans the entry in the Tailwind source

**C21** - Row gates, registration-independent guards, security specs and preservation exit 0 (AC 29, AC 30)
Proof: run surface | Test Suites: 3 passed, 3 total
Proof: run s2 | Test Suites: 5 passed, 5 total
Proof: run circular | no circular dependency was found
Proof: run program | ok: 34 rows
Proof: run lib | test:lib OK
Proof: run full | Test Suites:
Proof: run full | Tests:
Proof: run storybook | Storybook build completed successfully
Proof: `npm run lint`
Proof: `npx tsc --noEmit -p tsconfig.json`
Proof: `npm run build:prod && npm run test:lib`
Proof: `grep -q "Storybook visual check" workdocs/ai/specs/features/code-editor/REPORT.md`
Proof: `grep -q "R13-R15 preserved" workdocs/ai/specs/features/code-editor/REPORT.md`

## Coverage

| Set (size) | Member -> proof | Unproven |
| --- | --- | --- |
| one-way doors (5) | entry surface C1 · component API C7 · theme contract C4 · vendor boundary C8 · registration C2 | - |
| components (1) | DecafCodeEditor C7 | - |
| exported symbols (9) | DecafCodeEditor C1 · DecafCodeEditorProps C7 · DecafCodeEditorHandle C7 · CodeEditorMode C7 · ICodeEditorTheme C4 · codeEditorTheme C4 · ICodeEditorSyntaxTokens C4 · codeEditorSyntaxTokens C4 · registerCodeEditorComponents C2 | - |
| removed aliases (3) | CodeEditor C1 · CodeEditorComponent C1 · RgxCodeEditor C1 | - |
| props (13) | mode C7 · code C7 · placeholder C7 · ariaLabel C7 · className C7 · height C7 · minHeight C7 · enableDarkMode C7 · uid C7 · locale C7 · refreshing C7 · handlers C7 · events C7 | - |
| theme slots (5) | host C14 · hostSized C14 · hostFormula C14 · fallback C9 · fallbackFormula C9 | - |
| syntax token keys (3) | violet C15 · coral C15 · stone C15 | - |
| modes (2) | code C11 · formula C12 | - |
| row callers (4) | demo page C18 · demo integration spec C18 · agent artifact editor C18 · agent integration spec C18 | - |
| shared pipeline files (4) | package.json C20 · package-lock.json C20 · tailwind.lib.css C20 · core.css C20 | - |
| row gates (6) | lint C21 · tsc C21 · test:all C21 · build:prod and test:lib C21 · circular C21 · check-program C21 | - |
| POLICY S2 specs (5) | security-f2-html-sinks C21 · security-f3-url-allowlist C21 · barcode-sink-gate C21 · fa1-empty-state-xss C21 · fa2-svg-sanitizer C21 | - |
| for-angular spec cases (38) | 1 signals contract C7 · 2 registries C7 · 3 elementClass C14 · 4 defaults C7 · 5 mount C8 · 6 seed C13 · 7 code gutters C11 · 8 formula gutters C12 · 9 formula marker C12 · 10 live mode C12 · 11 codeChange C13 · 12 sync changed code C13 · 13 echo C13 · 14 syntax diagnostic C11 · 15 empty diagnostic C11 · 16 textarea fallback C9 · 17 module failure C9 · 18 fallback rows C9 · 19 fallback grow C9 · 20 fallback binding C9 · 21 fallback emit C9 · 22 destroy never mounted C10 · 23 destroy mounted C10 · 24 ariaLabel name C17 · 25 translated default C17 · 26 palette spans C15 · 27 three palette classes C15 · 28 always One Dark C15 · 29 One Dark enableDarkMode false C15 · 30 dark class toggle C16 · 31 language update C17 · 32 focus indicator C17 · 33 focus outline reset C17 · 34 every theme slot C14 · 35 height input C14 · 36 minHeight input C14 · 37 var default classes C14 · 38 ignore sizes formula C14 | - |
| acceptance criteria (30) | AC1 C1 · AC2 C2 · AC3 C3 · AC4 C4 · AC5 C5 · AC6 C6 · AC7 C3 · AC8 C3 · AC9 C8 · AC10 C9 · AC11 C10 · AC12 C11 · AC13 C12 · AC14 C12 · AC15 C13 · AC16 C13 · AC17 C9 · AC18 C14 · AC19 C14 · AC20 C15 · AC21 C16 · AC22 C17 · AC23 C17 · AC24 C7 · AC25 C7 · AC26 C18 · AC27 C19 · AC28 C20 · AC29 C21 · AC30 C21 | - |

## Swept

- validation: C9, C11, C15
- failure modes: C9, C10, C11
- idempotency: C2, C13
- authorization: n/a - client-side editor with no authorisation boundary, remote call or stored data
- concurrency: C6, C9, C10
- data lifecycle: C13
- dependency failure: C9, C10, C20
- state transitions: C12, C13, C16
- observability: n/a - no logging or telemetry requirement in this component; syntax diagnostics stay in the editor surface

## Handoff

- **Settled mid-build:** none; the build has not started
- **Before the build:** baseline gates green at `d42839210fd30e6b0f590e90489b445699e421cd` with the uncommitted R13-R15 work preserved (`evidence/baseline-gates.md`); reference delta recorded (`evidence/reference-delta.md`); shape proposals written and judged (`evidence/PROPOSALS.md`, `REPORT.md` `## Decision`)
- **Dispatched:** none
- **Boundary:** none closed yet
- **Abandoned:** none
- **Walked:** none yet
