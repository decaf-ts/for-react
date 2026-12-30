# R13 slice S5 - DecafAddProperties implementation report

**Run:** claudep run C, slice S5 (`DecafAddProperties`), in place on `DECAF-895_newForReact`.
Exclusive write scope respected: only `src/lib/components/add-properties/**`,
`tests/unit/components/add-properties.spec.tsx` and this evidence file were written. No commit,
push, dependency install, worktree, subagent or shared-file edit was made (page prompt forbids
them). No build or heavy shared gate was run.

## Code index

No Graphify index (`graphify-out/` absent) and no CodeGraph index (`.codegraph/` absent) exist in
this checkout. `Code index: no index - used the prompt code map paths`.

## Reference Map (files opened in this run)

- Target S5: `src/lib/components/add-properties/DecafAddProperties.tsx` (new),
  `theme.ts` (new), `README.md` (new), `DecafAddProperties.stories.tsx` (new),
  `tests/unit/components/add-properties.spec.tsx` (new).
- Angular analog: `../for-angular/src/lib/components/add-properties/add-properties.component.ts:82`,
  `add-properties.component.html:1`, `add-properties/theme.ts:25,44,57,70`, `add-properties/README.md:1`,
  `add-properties/add-properties.stories.ts:20`, `add-properties/add-properties.component.spec.ts:109,156,253,312,343,366,401,444,515,700,723`.
- React analogs and kit primitives: `src/lib/components/form-elements/input-field/DecafInputField.tsx:112,215`,
  `src/lib/components/form-elements/label/DecafLabel.tsx:70`, `src/lib/components/button/DecafButton.tsx:156`,
  `src/lib/components/icon/DecafIcon.tsx:95,161`, `src/lib/components/fieldset/DecafFieldset.tsx:181,325`,
  `src/lib/components/crud-form/DecafCrudForm.tsx:184`, `src/lib/components/section/DecafSection.tsx:110`,
  `src/lib/hooks/useRgxBase.ts:74`, `src/lib/services/RgxContext.tsx:161`,
  `src/lib/services/RgxTranslateService.ts:31,91`, `src/lib/services/RgxMediaService.ts:1`,
  `src/lib/shared/theme-testing.ts:65`, `src/lib/utils/helpers.ts:1005`, `src/lib/engine/constants.ts` (`ReactEngineKeys.DARK_PALETTE_CLASS`),
  `src/lib/engine/interfaces.ts` (`IRgxNode`), `src/lib/i18n/data/en.json:210`, `src/lib/i18n/data/pt.json:210`.
- Styles and tokens: `addPropertiesTheme` (`root`, `row`, `field`, `actions`, `addRow`) copied byte for
  byte from the for-angular `add-properties/theme.ts`; control boxes derive from
  `--dcf-control-height` through `DecafInputField` and `DecafButton` themes; no new CSS file and no
  hard-coded colour/size.
- Repository rules applied: `workdocs/ai/skills/decaf-react-component/SKILL.md` (function component,
  no `forwardRef`, type-only `theme.ts`, callback mapping, composition, i18n, accessibility),
  `workdocs/ai/specs/features/crud/plan.md:126` (door 9), `checks.md:133-152` (C28-C33), `POLICY.md`
  E8/C1-C11.
- Gaps found: shared W3 files (`register-defaults.ts`, `components/index.ts`, `public-apis.ts`,
  `surface.spec.ts`, `rendering.spec.tsx`) still carry the legacy registrations and stay for S7 (same
  run A/B precedent); `DecafButton` does not forward arbitrary `data-*` attributes, so the
  `data-add-properties-action` markers sit on wrapper spans around the buttons; `DecafIcon` has no
  `aria-hidden` prop, its glyph is hidden by default when `ariaLabel` is absent.

## What was changed

- `src/lib/components/add-properties/theme.ts`: `IAddPropertiesTheme` (five layout slots),
  `IAddPropertiesRow`, `AddPropertiesFocusTarget`, `addPropertiesTheme` (`as const satisfies`),
  byte-identical class strings to the reference, no imports.
- `src/lib/components/add-properties/DecafAddProperties.tsx`: door 9 function component with
  `className`, `enableDarkMode`, `uid`, `locale`, `refreshing`, `inputObject`, `readonlyProperties`,
  `theme`, `onObjectBuild`, `onLocaleChange`, `onRefreshingChange`, `onListen`, optional `node`;
  internal state (`newKey`, `newValue`, `builtObject`, `rowDrafts`, `deletedKeys`, `announcement`);
  `rows` view model deriving `{ key, value: draft ?? formatValue(snapshot[key]), readonly }` from
  `{ ...inputObject, ...builtObject }` minus deleted keys; `snapshot()` filters tombstones;
  `constructObject` merge/reset; `modifyProperty` commit/clear draft/emit; `deleteProperty`
  tombstone/remove draft/emit/announce/focus; `buildObject` add pair/clear tombstones/emit/announce/
  focus new row value; `resetNewProperty` clears inputs and focuses the add-row name;
  `handleNewKeyChange`, `handleNewValueChange`, `handleRowValueChange` (readonly guarded); markup
  composes four `DecafInputField` positions (existing row name always readonly, row value readonly
  branch with separate translated `DecafLabel` caption without `for` or editable branch with
  `label`, new-property name and value) and four round clear `DecafButton` actions
  (`shape="round"`, `fill="clear"`, colors `success`/`error`/`success`/`error`) wrapping `DecafIcon`
  (`check`/`x`/`check`/`x`, glyph `aria-hidden="true"`), `ariaLabel` translated
  `component.add_properties.{save,delete,add,cancel}` with `{ name }`, `data-add-properties-*`
  markers, new-row actions only while `newKey` is non-empty, one
  `div.sr-only[role=status][aria-live=polite]` region cleared then set, dark palette class on the
  root, theme override through `mergeTheme`.
- `src/lib/components/add-properties/README.md`: consumer guide, behavior contracts, gotchas,
  testing and theme override.
- `src/lib/components/add-properties/DecafAddProperties.stories.tsx`: CSF3 stories `Default`,
  `ReadonlyProperties`, `Empty`, `AddProperty`, `DiscardDraft`, `ThemeOverride`, `DarkMode`.
- `tests/unit/components/add-properties.spec.tsx`: 7 cases with the exact `checks.md` C28-C33 names.

## Deviations from the analog

- React has no component instance or signals: state lives in a ref-backed mutable state plus a
  render tick; the Angular public methods (`constructObject`, `objectKeys`, `builtObjectValue`,
  `handleNewKeyChange`, `handleNewValueChange`, `handleRowValueChange`) are internal handlers whose
  behaviour is proven through the rendered UI, callbacks and `node.emit`.
- Dark palette class is applied to the root wrapper because React has no separate Angular host
  element; the root also takes the optional `uid` as `id`.
- `data-add-properties-action` markers sit on wrapper spans because `DecafButton` does not forward
  arbitrary attributes; focus targets still resolve `[data-add-properties-action="delete"] button`.
- `DecafIcon` hides its glyph with `aria-hidden="true"` on the rendered `<svg>`; the component prop
  list has no `aria-hidden` pass-through.
- `onLocaleChange`, `onRefreshingChange`, `onListen`, `locale` and `refreshing` are accepted for the
  component contract but unused: the reference add-properties has no locale/refresh/listen
  behaviour of its own (all translations use absolute `component.add_properties.*` keys and the only
  output is `objectBuildEvent`).
- Stories skip the Angular `play` functions (React stories in this repo are plain CSF3) but keep
  the reference story set names.

## Flagged decisions

DECISION FLAGGED FOR REVIEW: skipped editing the W3 shared files (`register-defaults.ts`,
`components/index.ts`, `public-apis.ts`, `surface.spec.ts`, `rendering.spec.tsx`) and the S7
theme-parity/contract specs vs wiring `ngx-decaf-add-properties` now - the page prompt's exclusive
write scope forbids any other path; C28 "registration" is proven in this slice through the folder,
type-only theme, story set and door 9 props/callbacks until S7 registers the tag and exports the
component.

DECISION FLAGGED FOR REVIEW: `modifyProperty` commits the value, clears the draft and emits the
snapshot directly vs the Angular implementation calling `buildObject()` (which also consumes any
pending new-property draft) - door 9 and AC30 state `modifyProperty` commits, clears the draft and
emits the built object; the plan wins over the analog's incidental coupling.

DECISION FLAGGED FOR REVIEW: the Angular public helper methods (`constructObject`, `objectKeys`,
`builtObjectValue`, `handleNewKeyChange`, `handleNewValueChange`, `handleRowValueChange`) are
implemented as internal handlers instead of exported standalone functions - React function
components expose no instance; checks C30/C31 prove the same behaviour through rendered rows,
draft inputs, emitted objects and `node.emit`.

## Tests / gates run (verbatim results)

Run: `NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/add-properties.spec.tsx`

```
PASS tests/unit/components/add-properties.spec.tsx
  DecafAddProperties
    ✓ ships its folder theme and registration (41 ms)
    ✓ composes the four input fields and four round actions without raw controls (22 ms)
    ✓ commits row drafts and tombstones deleted inherited keys (49 ms)
    ✓ adds and discards the new property row clearing typed values (51 ms)
    ✓ renders labels ids and unique accessible names in both locales (21 ms)
    ✓ moves focus and announces add and delete through the live region (76 ms)
    ✓ derives control boxes from the token passes axe and overrides every theme slot (142 ms)

Test Suites: 1 passed, 1 total
Tests:       7 passed, 7 total
Snapshots:   0 total
Time:        1.014 s
Ran all test suites matching /tests/unit/components/add-properties.spec.tsx/i.
```

- `npx tsc --noEmit -p tsconfig.json` -> exit 0, no output.
- `npx eslint src/lib/components/add-properties/theme.ts` -> `ESLint: No issues found`, exit 0
  (repository lint covers js/mjs/cjs/ts only).
- No full `npm run test:all`, `lint`, `build:prod`, `test:lib`, `test:circular`, `build-storybook`
  or `build:demo` was run (page prompt: no builds or heavy shared gates).

## Tokens

- implementer: not available

## Quality checklist (frontend)

- Decoration: verified (no new CSS, byte-identical theme strings, no reflexive decoration added).
- States: verified in code/tests for editable, readonly, disabled actions, empty base object, new
  draft reveal/clear and dark palette; Storybook visual states not checked (see below).
- Accessibility: verified by spec for label/input id association, captions without `for`, no
  dangling `for`/`aria-describedby`/`aria-labelledby`, no duplicate ids or row ids, unique
  translated accessible names in en and pt, keyboard-focusable kit controls, focus after
  add/delete/discard with readonly/disabled fallbacks, polite live region and axe in light and
  dark (serious/critical findings empty).
- Visual verification: not visually verified - new screen has no BEFORE; no Storybook build/server
  was started in this bounded run. Owner must open `CRUD/Add Properties` stories (`Default`,
  `ReadonlyProperties`, `Empty`, `AddProperty`, `DiscardDraft`, `ThemeOverride`, `DarkMode`) in
  light and dark at 1280 px and 375 px and check the returned views.
- BEFORE/AFTER screenshots: none (new screen; visual check deferred to the row gate in S7).

## Changed paths

- Created:
  - `src/lib/components/add-properties/DecafAddProperties.tsx`
  - `src/lib/components/add-properties/theme.ts`
  - `src/lib/components/add-properties/README.md`
  - `src/lib/components/add-properties/DecafAddProperties.stories.tsx`
  - `tests/unit/components/add-properties.spec.tsx`
  - `workdocs/ai/specs/features/crud/evidence/R13-S5-CLAUDEP.md`

STATUS: DONE
