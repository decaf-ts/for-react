# Policy - for-react new pattern program

Rules for every row of [roadmap.md](roadmap.md). A row's `plan.md` cites a rule by its id instead of repeating it. The
reference is `@decaf-ts/for-angular`, branch `DECAF-26_newForAngular`, read only.

## Approval

On 2026-12-28 the owner approved all remaining row plans in advance. Each row still writes plan.md and checks.md, then builds and verifies without waiting. A choice that changes scope, public API or behaviour and is not already decided is still asked.

## Sources of truth

1. The owner decisions in `workdocs/ai/specs/STATE.md`.
2. The for-angular contract specs, `src/lib/engine/contract/*.spec.ts`, and each component spec. They define behaviour.
3. `workdocs/ai/skills/decaf-angular-renderer/references/decorators-engine-contract.md` and the Decisions table of
   `workdocs/ai/project/instructions.md` in for-angular.
4. The component `README.md` and `theme.ts` in for-angular.

When a for-angular rule and its spec disagree, the spec wins; report the conflict. The code that for-react has today is not a
source of behaviour. It is a port of an older for-angular and is only reused when it satisfies the current contract.

## From Angular to React

| Id | for-angular | for-react |
| --- | --- | --- |
| E1 | `@decaf-ts/ui-decorators` metadata, read through `uidecorators/readers.ts` and the engine statics | the same package and the same statics. The engine stays the only reader of decorations; components and hooks never read `Metadata` |
| E2 | `@Dynamic()` registers a class when its module is loaded | explicit `RgxRenderingEngine.registerComponent(tag, component, { kind })`. `registerDefaultComponents()` registers the library; each entry exports its own `register<Entry>Components()`. No registration as an import side effect |
| E3 | `reflectComponentType` tells a field from a display element | `kind: 'field' \| 'display'`, declared at registration |
| E4 | component instance (`this`, signals, `ComponentRef.setInput`) | node handle `IRgxNode` (row R01). Handlers and events run bound to the node |
| E5 | `RenderSession` creates and destroys component refs | a session owns a tree of nodes. Building the tree is pure; subscriptions and `render` hooks start in an effect |
| E6 | `FormGroup` / `FormArray` owned by the session | a form store owned by the session, created only for CREATE and UPDATE (row R03). No registry of forms by id |
| E7 | signals, `computed`, `effect` | props and derived values in render; `useSyncExternalStore` for a store, with a cached immutable snapshot; effects only to talk to something outside React |
| E8 | `output()` such as `changeEvent` | a callback prop `on` + the name without `Event` (`changeEvent` is `onChange`) plus `node.emit('changeEvent', payload)`. Decorators keep the for-angular output names |
| E9 | abstract base directives | hooks under `src/lib/hooks/` |
| E10 | attribute directive | a hook, or a wrapper component when it renders markup |
| E11 | structural or template directive, `<ng-content select>` | render prop; one named `ReactNode` prop per projected region |
| E12 | pipe | function, plus a hook when it depends on the language |
| E13 | service from DI | class instance supplied by `RgxServicesProvider` and read by a hook |
| E14 | `NgxTransactionHandler` pipeline and its `ctx` | the same pipeline and `ctx`; `ctx.instance` is the node |
| E15 | `@uiroutes` / `@uipage` / `@uiguard`, `toAngularRoutes`, `DcfGuard` | the same decorators, `toReactRoutes` for React Router inside `IonReactRouter`, `RgxGuard` (row R15) |
| E16 | ICU and catalogs in `src/lib/i18n/data/*.json` | the same keys and catalogs, copied whole in R02, so later rows do not edit them |

## Component contract

- **C1** One folder per component: `Decaf<Name>Component.tsx`, `theme.ts`, `README.md`, `Decaf<Name>Component.stories.tsx`. Its spec is
  `tests/unit/components/<name>.spec.tsx` (Jest only collects `tests/`, and specs inside `src` would enter the build).
- **C2** `theme.ts` exports `I<Name>Theme` and `<name>Theme` (`as const satisfies I<Name>Theme`). The component takes
  `theme?: ThemeOverride<I<Name>Theme>` and renders from `mergeTheme(<name>Theme, theme)`. Class strings come from for-angular
  byte for byte.
- **C3** A `theme.ts` imports only types, and never from React, Ionic or the DOM.
- **C4** Styling is Tailwind utilities. `dark:` follows the class `dcf-palette-dark`, never `prefers-color-scheme`. Sizes derive
  from `--dcf-control-height` and `--dcf-size-touch`. No color outside the palette. The component's old `.css` file is deleted.
- **C5** A component composes library controls (`DecafButtonComponent`, the form elements, `DecafIconComponent`), with the same exceptions as the
  for-angular `decaf-angular-component` skill.
- **C6** Props keep the for-angular input names, defaults and unions; `className`, `locale` and `uid` are common props.
  Unknown engine props never reach a DOM element.
- **C7** Every visible string is a translation key. The component follows the language and the color scheme when they change.
- **C8** WCAG 2.2 AA: the for-angular roles, names, keyboard paths and focus return are kept and proven by gestures.
- **C9** Function components, no `forwardRef` (React 19, AD-009), stable keys, no `Math.random` and no mutation
  during render. Every component works under `StrictMode` and renders on the server without `window`.
- **C10** The tag stays the for-angular selector, `ngx-decaf-*`, because models carry it in their decorators.
- **C11** The spec walks every theme slot and union key through the DOM, reading classes from the theme constant, and covers the
  for-angular cases of that component. A case that cannot apply to React is listed in the row's report with the reason.
- **C12** Ionic 9 is used exactly where for-angular uses it (AD-014): the same `ion-*` element becomes its `Ion*` component
  from `@ionic/react`. A component without Ionic in for-angular does not gain it. See the Ionic section.

## Ionic

for-react uses the same major as for-angular, so select, lists, modals, menu and shell keep their mobile behaviour (AD-014).

- **I1** `@ionic/react` and `@ionic/react-router` at `>=9.1` (below 10), with `react-router` and `react-router-dom` at `>=7.15 <8`.
  `@ionic/react-router` 9.0 accepts React Router below 7 only; 9.1 is the first that also accepts 7.15 and later (npm registry,
  2026-12-28). The lockfile has `@ionic/react` 9.0.12 today and no `@ionic/react-router`.
- **I2** Ionic stops being an optional peer: R05 removes `@ionic/react` from `peerDependenciesMeta` and declares both packages as
  required peers. The React Router packages become required peers in the same change.
- **I3** Ionic elements by area in for-angular; the row reads the templates again, because the reference branch moves:

| Row | Component | Ionic elements |
| --- | --- | --- |
| R07 | empty state | spinner |
| R09 | modal, modal confirm | modal |
| R11 | select | select, select option |
| R11 | multi input | reorder, reorder group |
| R13 | fieldset | list, reorder, reorder group, input, spinner |
| R13 | file upload | label, skeleton text |
| R14 | list, list item | content, list, list header, item, item sliding, item options, label, thumbnail, skeleton text, popover, refresher, infinite scroll |
| R14 | table, editable table | infinite scroll |
| R14 | filter | chip |
| R15 | page, imenu, shell | content; menu; split pane, router outlet |
| R18 | model builder | reorder, reorder group |
| R30, R31 | camera, scanner | spinner; modal, spinner |

- **I4** The cron components of for-angular have no Ionic element, so R25 removes the Ionic controls that `CronBuilder` and
  `CronSelectorField` use today.
- **I5** Ionic overrides of for-angular (`src/assets/theme/overrides/ionic.scss`) are ported in R05 with the core CSS, in the same
  layer order. A component styles Ionic through its CSS variables and parts, never through its shadow DOM.
- **I6** Specs assert the props given to an `Ion*` component and the events it emits; behaviour inside its shadow DOM (menu gesture,
  sheet, popover) is proven in the browser. C9 still holds: importing the library on the server does not read `window`.
- **I7** Measured cost, for the record: the `@ionic/core` custom elements for app, select, menu, split pane, button, checkbox, item,
  label, list, modal and popover are about 110 KB gzip of JS plus about 2.5 KB of core CSS, without the React wrappers. Import by
  name, so an application only pays for the elements it reaches.

## Security

- **S1** The for-angular `safeHtml` pipe bypasses the sanitizer. Do not copy that: every string that reaches
  `dangerouslySetInnerHTML` goes through `sanitizeHtmlContent`, and every URL through `safeHref` / `safeImageSrc`.
- **S2** The specs that prove it stay green in every row: `security-f2-html-sinks`, `security-f3-url-allowlist`,
  `barcode-sink-gate`, `fa1-empty-state-xss`, `fa2-svg-sanitizer`. The five probes in for-angular `src/lib/security-probes` are
  ported with the component each one covers.

## Entry points

- **P1** An entry imports the library through `@decaf-ts/for-react`, or a relative path only where today's build requires it;
  it never imports another entry except through its public path. The isolation and packaging specs of each entry stay green.
- **P2** The vendor of an entry may differ from for-angular when the contract holds. for-react keeps its own:
  `@dnd-kit` for `@angular/cdk/drag-drop`, `react-day-picker` for the calendar, `dhtmlx-gantt` for `@worktile/gantt`. Heavy vendors load lazily.
- **P3** An optional vendor belongs to its entry only and is an optional peer dependency.

## How rows run

- **W1** One row, one spec: `features/<spec>/plan.md`, approved by the owner, then `checks.md`, build, independent Verifier. A
  row too large for one review is split into several specs by component; the roadmap records each.
- **W2** File ownership is `scopes.json` (longest prefix wins). A row edits its own files, its specs and the shared files of W3.
  When it moves, renames or deletes a symbol it also updates the import and the call in files of other rows, and nothing else
  there. Before a deletion it greps every importer, `demo/` and `tests/` included.
- **W3** Shared files: `package.json`, `package-lock.json`, `tsconfig*.json`, `src/lib/shared/**`,
  `src/lib/engine/RgxRenderingEngine.tsx`, the barrels, `register-defaults.ts`,
  `scripts/**`, `tests/unit/surface.spec.ts`, `demo/App.tsx`, `demo/constants.ts`, `README.md` and `workdocs/*.md`. They are
  edited in the last commit of the row, on top of the branch tip.
- **W4** R00 to R16 run in order. After R16, rows without a dependency between them may run in parallel, except for W3.
- **W5** The branch stays green at every commit. A row adds the new code, moves the callers, and deletes what it replaces with
  the tests that proved it. Row R01 is additive. The old path
  (`renderFieldDefinition`, `render`, the static form registry, `RgxModelRenderer`, `RgxComponentRenderer`) works until R13, which
  moves the last component that needs it and deletes it. A component rewritten before R13 and still used by the old path, such
  as the layout, keeps accepting `childrenDefinitions` and `formProvider` until then.
- **W6** No compatibility alias for a removed or renamed component (version 0.0.1, no dependent package in the workspace).
- **W7** Commits: `DECAF-895: <type>(<scope>): <summary>`, no co-author or tool attribution line. Push only when the owner asks.
- **W8** The graph editor, `src/diagrams/**` with its specs, is out of the program (AD-010). It stays as it is and its specs stay
  green. A row touches it only to update an import of a symbol that the row moves or deletes.

## Gates of every row

```bash
npm run lint
npx tsc --noEmit -p tsconfig.json
npm run test:all
npm run build:prod && npm run test:lib
npm run test:circular
node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs
```

A row with a screen also opens its stories in light and dark, at a phone width and a desktop width. Evidence is deterministic
specs and recorded commands; screenshots are not committed, as in the for-angular program.

**Baseline not measured.** The local `node_modules` predates the commits pulled on 2026-12-28 (it has no `vite`), and this
spec was written without installing dependencies. R01 starts with `npm run do-install` and records which gates pass before any
change; a gate that is already red is reported to the owner before it is touched.

## Skills

There is no React skill in the global catalog, in for-angular or here. for-react has no `AGENTS.md` and no local skills: R00 creates `AGENTS.md` and R06 the
`decaf-react-component` skill (AD-013). From then on both columns below load them first.

| Skill | Implementer | Reviewer | Why |
| --- | --- | --- | --- |
| `spec-lean` | yes | yes | phases, proofs, Verifier |
| `typescript` | yes | yes | types of the node, registry, themes |
| `vitest` | reference | reference | testing patterns for React; the runner stays Jest |
| `context7-mcp` | yes | yes | React, Tailwind, Storybook, React Router and vendor facts |
| for-angular `decaf-angular-renderer` | R01-R04, R12-R15 | same | engine contract |
| for-angular `decaf-angular-component`, `decaf-angular-styling`, `decaf-code-smells` | every UI row | same | `theme.ts`, tokens, reuse; read as reference, Angular syntax does not apply |
| for-angular `decaf-angular-testing`, `decaf-angular-storybook` | every UI row | same | what a spec and a story must cover |
| for-angular `decaf-angular-route-access`, `decaf-angular-providers`, `decaf-angular-pages` | R15 | R15 | guards, providers, page types |
| `frontend-design`, `accessibility-audit` | every UI row | every UI row | quality floor and WCAG 2.2 AA |
| `playwright-cli`, `playwright-tests` | rows with a screen | same | visual check and e2e |
| `security-check` | R02, R05-R07, R19, R31 | same | HTML, SVG and URL sinks |
| `code-reviewer` | no | yes | review of each row |

The for-angular skills live in `/home/demerson/development/pdm/decaf/decaf-ts/for-angular/workdocs/ai/skills/<name>/SKILL.md`.
