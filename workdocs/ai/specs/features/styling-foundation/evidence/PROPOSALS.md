# Shape proposals - R05 styling-foundation

Written before judging, three lenses. The row admits more than one valid shape for how the for-angular theme,
tokens, Ionic overrides and compiled stylesheet reach React consumers.

## P1 - copied sources plus a two-stage compile (chosen)

Copy `src/tailwind.theme.css`, `src/assets/theme/breakpoints.scss`, `src/assets/theme/variables.scss` and
`src/assets/theme/overrides/ionic.scss` byte for byte from for-angular `dade7939`. Keep a small
`scripts/check-theme-drift.mjs` that compares each copied pair and reports `ok`/`DRIFT`/`MISSING`. Add two Tailwind 4
entries (`src/tailwind.lib.css` for the library, `src/tailwind.css` for Storybook/app) that import the theme and
inline `@custom-variant dark (&:where(.dcf-palette-dark, .dcf-palette-dark *));`. Add `scripts/build-lib-css.mjs`
running the Tailwind CLI over the library entry into `src/assets/core.css` and Sass over `ionic.scss` into
`src/assets/theme/overrides/ionic.css`; `scripts/bundle-styles.mjs` then writes `lib/styles.css` as compiled core +
compiled theme overrides + legacy component sheets (and copies the sprite into `lib/assets`). The React theme
helper takes `{ theme, rerender, container? }` and throws plain errors.

- Pros: satisfies AD-006 ("themes and tokens are copied from for-angular"), POLICY I5 (ionic.scss ported with the core
  CSS in the same layer order), the roadmap's drift script and compiled `styles.css`; copy stays auditable byte for
  byte; React consumers get plain CSS with no Sass or Tailwind setup.
- Cons: introduces `sass` and Tailwind CLI dev dependencies; generated `src/assets/core.css` and `ionic.css` are
  committed and must be refreshed when sources change.

## P2 - React-native translation without copied SCSS

Translate `variables.scss` and `ionic.scss` into plain CSS/TS tokens, keep only `src/tailwind.theme.css` and a
Tailwind entry, drop Sass and drift checking.

- Pros: no Sass dependency, smaller source tree, React-only files.
- Cons: violates AD-006 (copy the for-angular themes and tokens) and drops the roadmap's drift requirement; every
  for-angular token change would be a manual port with silent divergence; the Ionic override sheet is 1124 lines and
  rewriting it risks behaviour drift in later Ionic rows.

## P3 - publish sources and let consumers compile

Ship `src/tailwind.theme.css` and the SCSS theme sources as package assets, let consumers compile Tailwind/Sass
themselves; Storybook compiles locally; `lib/styles.css` stays the legacy bundle.

- Pros: no committed generated CSS, no Tailwind/Sass build in the package build, smallest build change.
- Cons: the roadmap asks for a compiled `styles.css`; consumers would need Tailwind 4 and Sass configured to get
  styled components, unlike for-angular's shipped core CSS; the row's Storybook reactor would be the only compiled
  path, hiding consumer breakage until R33.

## Judgement

P1 wins. It is the only lens that holds AD-006, POLICY I5, the roadmap's drift script and compiled `styles.css`
together, and it keeps the React deviation (plain CSS output and a prop/rerender test helper) at the boundary
without rewriting for-angular's theme sources. P2 and P3 are rejected for the properties above.
Sub-decisions taken under P1 (kept as flagged decisions in `REPORT.md`): the legacy component CSS stays after the
compiled layers in `lib/styles.css`; the library Tailwind entry is `src/tailwind.lib.css`; the sprite is copied to
`lib/assets` and exported as `./assets/*`; `setupDecafIonic` wraps `setupIonicReact`; the theme helper throws plain
errors; Storybook ships a theme smoke story until R06 adds component stories.
