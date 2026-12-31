---
author: claude/neutron
session: 867f98a9-2543-4bbe-9862-7dc47013153b
date: 2026-12-31
---

# TICKET-31-12-2026-01 — Mobile submit button box parity with for-angular

Found on 2026-12-31 while proving Phase 1 (CSS and theme parity) M1 with the cross-app
Playwright computed-style spec
`tests/playwright/parity-computed-styles.spec.ts`
(`npx playwright test --config=./playwright.config.ts tests/playwright/parity-computed-styles.spec.ts`)
comparing the for-react demo (`http://localhost:8111`) with for-angular (`http://localhost:8110`).

## What is missing

At the 375px viewport, `button[type=submit]` renders with a different horizontal box on the
for-react demo than on the for-angular reference:

- for-react: the root `<button>` spans the form width (measured 306px on `/login`, 295px on
  `/dashboard`).
- for-angular: the root `ngx-decaf-button` host wraps an inner `<button>`; the matched button
  element is content-sized (measured 71px on `/login`, 79px on `/dashboard`).
- Vertical position and height match, and every other compared computed property (font, colour,
  padding, border, radius) matches.

The parity spec records this as the single documented exception `375 button.box` and still
asserts equal `y`/`height` plus different `x`/`width`. All other selectors on `/login` and
`/dashboard` at 1440px and 375px, light and dark, match.

## Starting point

Compare the mobile width rule applied to `.dcf-button` / the submit button in
`src/assets/theme/overrides/react.scss` and the component sheets under `src/lib/` against the
for-angular `ngx-decaf-button` host/inner-button layout at narrow viewports. Fix at the theme or
component root so the button box matches, then remove the `EXCEPTIONS` entry from
`tests/playwright/parity-computed-styles.spec.ts` and the mobile exception assertion.

## Closing

The agent that resolves this MUST move this file to `workdocs/ai/artifacts/.history/` in the same
change that completes it; in a team-mode session the orchestrator's closing commit does it, after
the reviewer approves.
