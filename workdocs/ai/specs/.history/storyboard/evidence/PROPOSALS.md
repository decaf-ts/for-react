# Shape proposals - R29 storyboard

Three lenses for each shape fork, written before judging. Lens P1 = minimal and local (smallest change at the point of
the symptom); P2 = at the boundary (where the data or the call enters the system); P3 = structural (what removes the
whole class of failure).

## Fork A - component/service names, module layout and public surface

- **P1 (minimal and local):** keep `StoryboardTutorial`/`StoryboardTutorialComponent` and `StoryboardTutorialStore`
  with the old flat `src/storyboard/storyboard.*.ts` files and the 30-key surface, adding new helpers/strategies beside
  them. Pros: smallest diff; callers and old tests keep importing the same names. Cons: violates AD-015
  (`Decaf<Name>`), W6 (no aliases) and the inventory target `StoryboardTutorialService`; leaves two names for one
  component; `public-api.ts` would not match the reference `export *`-style surface with theme/service/serialization
  exports; no folder README/story/spec layout (C1).
- **P2 (chosen, at the boundary):** rebuild the entry to the reference folder layout and naming:
  `DecafStoryboardTutorial` in `src/storyboard/components/storyboard-tutorial/DecafStoryboardTutorial.tsx`,
  `StoryboardTutorialService` in `storyboard-tutorial.service.ts`, framework-neutral modules beside it
  (`types`, `dom`, `completion`, `engine`, `focus`, `message`, `serialization`), `theme.ts`, component README and
  stories; `register-storyboard.ts` exports idempotent `registerStoryboardComponents()`; `public-api.ts` exports the
  59 reference/React runtime names and types; old names/files deleted. Blast radius: `src/storyboard/**` plus W2
  caller lines. Pros: matches AD-015/W6/E2/E3, C1/C2 and the reference surface; one component name; clear module
  boundary. Cons: caller/old-spec migration (W2, flagged).
- **P3 (structural):** extract a shared tutorial/tour framework under `src/lib/` used by all entries. Blast radius:
  shared library owned by R01/R02/R16, one consumer now. Cons: speculative abstraction and ownership crossing.

## Fork B - styling, theme module and shipped utilities

- **P1 (minimal and local):** keep `src/storyboard/storyboard.css`, keep `./storyboard/styles.css` and the bundle
  entry, add `theme.ts` constants that mirror the existing hook class names with no Tailwind utilities. Pros: no
  shared file touched; existing CSS still styles the tutorial. Cons: violates C2 (theme must render through
  `mergeTheme`/`ThemeOverride`) and C4 (Tailwind utilities, old `.css` deleted, no hex values outside palette);
  duplicates styling sources and leaves the stylesheet export.
- **P2 (chosen, at the boundary):** `theme.ts` exports
  `IStoryboardTutorialTheme`/`storyboardTutorialTheme` (`as const satisfies`) with the 19 reference hook slots plus
  the 11 SCSS-only bubble/button/blur hook slots; every slot preserves the reference hook class string verbatim and
  appends Tailwind utilities ported from the reference SCSS (palette tokens, `dark:` over `dcf-palette-dark`,
  focus/forced-colors/reduced-motion where applicable); theme imports only types; contexts carry optional
  `theme?: IStoryboardTutorialTheme` so strategies prefer the merged override; delete `src/storyboard/storyboard.css`,
  add `@source "./storyboard/**/*.{ts,tsx}";` to `src/tailwind.lib.css`, regenerate `src/assets/core.css`, remove
  `./storyboard/styles.css` from `package.json` and the storyboard block from `scripts/bundle-styles.mjs`, drop the
  CSS import from `demo/main.tsx` and READMEs. Blast radius: `src/storyboard/**` plus five W3 shared files in the
  final commit. Pros: one styling source, tailwind-first shipped `styles.css`, full `mergeTheme` override. Cons:
  reference `theme.ts` is hook-only and styles live in SCSS, so exact byte-equality of slot strings is impossible;
  the hook tokens stay byte-identical and the parity spec checks them (flagged).
- **P3 (structural):** a per-entry Tailwind build emitting `lib/storyboard/styles.css` from entry sources. Blast
  radius: new build script/config (W3 shared). Cons: new build machinery for utilities the root `styles.css` already
  ships once sourced.

## Fork C - focus/message strategies and blur exclusion

- **P1 (minimal and local):** keep React's old `FadeFocusStrategy` (overlay `backdrop-filter`), `HighlightFocusStrategy`
  and `BubbleMessageStrategy`, and add only a class hook for the new reference names. Pros: no new geometry code.
  Cons: fails the reference target-safe blur contract (overlay blur covers targets when holes are stale/missing),
  loses `SpotlightFocusStrategy`, `GuideCalloutMessageStrategy`, `TutorialBlurExclusion`, `tutorialActionHint` and
  the reference `requireAction` control disabling/hint wiring (C12/C13/C14).
- **P2 (chosen, at the boundary):** port the reference imperative strategies and helpers one-for-one:
  `TutorialBlurExclusion` paints fixed pointer-transparent blur panels over the viewport complement of targets +
  anchor + resolved step target, recomputes on scroll/resize coalesced via one `requestAnimationFrame`, cleans up
  listeners/frame/layer and ignores malformed selectors; `FadeFocusStrategy` uses it; `HighlightFocusStrategy` marks
  targets; `SpotlightFocusStrategy` owns one fixed hidden layer with outline/badge/arrow/hint per visible target and
  the one-based number/arrow flip; `tutorialActionHint` maps click/input/drag/keys; `BubbleMessageStrategy` keeps the
  dialog/focus trap/Escape/placement/progress and disables bypassing controls under `requireAction`;
  `GuideCalloutMessageStrategy` prepends the numbered action header; strategies read merged `context.theme` slots and
  keep text-only rendering. Blast radius: `storyboard-tutorial.focus.ts` and `.message.ts` plus their specs. Pros:
  exact reference behavior, testable DOM geometry without React, no new vendor. Cons: imperative DOM code still
  imports theme constants as defaults (context override added, flagged).
- **P3 (structural):** build a reusable tutorial overlay/blur/tooltip package under `src/lib/` for future entries.
  Blast radius: shared library; one consumer and different contracts for modals/tooltips. Cons: speculative and
  ownership crossing.

## Fork D - runtime service, serialization and host wiring

- **P1 (minimal and local):** keep `StoryboardTutorialStore` and the current host (`StoryboardTutorial.tsx`) in
  place, add `trigger`/serialization helpers but leave the host in-place with its `instanceId`/`store` props and no
  portal or imperative ref. Pros: small host diff. Cons: fails the inventory service class name, misses
  reference `requireAction`/trigger/portal/imperative-API/node-emit/labels-catalog behaviors, and keeps unsafe
  `querySelector` calls throwing inside render (C7/C8/C10-C18).
- **P2 (chosen, at the boundary):** implement the runtime at the service/engine boundary:
  `StoryboardTutorialService` wraps the reference engine (including `currentScenario`, `requireAction` gating and
  action authorization), projects snapshots via `useSyncExternalStore`, exposes singleton/factory/five hooks,
  `trigger()` validates/deserializes and replaces an active run only after validation, persistence is best-effort
  under `TUTORIAL_STORAGE_KEY`; serialization validates shape/strategies/limits with `BadRequestError` and resolves
  built-in names; the host (`DecafStoryboardTutorial`) binds the scenario or renders `service.runningScenario`,
  portals to `document.body` while running (SSR/StrictMode safe), uses safe DOM helpers, traps/restores focus,
  resolves labels/hints via `useTranslate` + catalog keys and follows language/dark mode, emits callbacks + node
  events and exposes `start/next/previous/abort/end/complete` via React 19 `ref` handle. Blast radius:
  `storyboard-tutorial.{serialization,service,engine,completion,dom}.ts` and `DecafStoryboardTutorial.tsx`. Pros:
  exact reference lifecycle/runtime semantics with React idiomatic hooks/portal/ref. Cons: host complexity and
  portal/focus edge cases (tested, flagged).
- **P3 (structural):** a generic serialized-flow runtime shared across tutorial/onboarding features. Blast radius:
  new shared runtime; one consumer. Cons: speculative and outside R29 ownership.

## Fork E - specs, stories, docs and W2 caller migration

- **P1 (minimal and local):** keep the old `storyboard-component`/`storyboard-store` specs and add a few assertions
  for new helpers; keep the CSS/old READMEs; update nothing in the demo until R33. Pros: no test churn. Cons: old
  specs pin removed names/classes; no reference case coverage (C1/C11 fixed names), branch would break with removed
  symbols (W2/W5).
- **P2 (chosen, at the boundary):** write the fixed specs in `checks.md` (dom 3, completion 33, engine 35,
  serialization 15, focus 28, message 11, service 25, tutorial 58, contract 9, parity 1, isolation 6, packaging 4),
  delete the old component/store specs, keep the 17 Playwright cases green against the new DOM hooks, ship the 20
  named stories in the component folder, update entry/component/root READMEs and apply only the minimal W2 import/
  name/CSS-import edits to `demo/pages/StoryboardPage.tsx` and `demo/main.tsx`. Blast radius: R29 specs/docs and the
  final shared style/export/demo lines. Pros: proves every AC and keeps branch green; R33 still owns the demo
  rebuild. Cons: large spec migration (flagged W2 demo edit).
- **P3 (structural):** rebuild the demo storyboard page now on the new shell/routes and add a new end-to-end tour
  harness. Blast radius: R33-owned demo files and routes. Cons: scope creep outside R29.

## Judging

Rubric: right boundary, blast radius, testability, smallest diff.

- Fork A: P2 wins (AD-015/W6/E2, reference layout and surface, no aliases).
- Fork B: P2 wins (C2/C4 Tailwind+theme override; old CSS/export removed; reference hooks preserved).
- Fork C: P2 wins (reference panel-based blur, spotlight/callout/hints, theme-aware contexts).
- Fork D: P2 wins (reference service class/trigger/requireAction + React portal/hooks/ref; safe DOM).
- Fork E: P2 wins (fixed proof coverage, branch green, minimal W2 caller edits; R33 owns demo rewrite).
