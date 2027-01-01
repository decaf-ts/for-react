---
author: claude/neutron
session: 07c227df-b090-40cd-ab8d-8e8727759141
date: 2026-12-31
---

# TICKET-31-12-2026-02 — Port kanban, scrum and storyboard demo pages to the Angular model/handler routes

Found on 2026-12-31 during the Lane C parity review (`workdocs/ai/specs/angular-parity/REVIEW-lane-c.md`,
finding M1).

## What is missing

The for-angular demo serves the kanban, scrum and storyboard feature pages through model routes and
handlers (`@uihandlers` / `@uipage`-based controller classes), while the for-react demo still uses
hand-written page components registered on plain routes:

- Kanban: Angular handler ~174 lines vs React hand-written page.
- Scrum: Angular handler ~454 lines vs React hand-written page.
- Storyboard: Angular handler ~267 lines vs React hand-written page.

The port is deferred: these views are functional on the React demo through their hand-written
components, but their route wiring, model resolution and operation rendering do not match the
Angular reference, so route/model parity stays open for them.

## Starting point

Compare the Angular demo routes/handlers for kanban, scrum and storyboard under
`../for-angular/demo` (or the Angular app sources) with `demo/AppRoutes.ts` and the React demo pages
under `demo/pages/`. Port each handler or page to the Decaf model/handler route pattern used by the
lane B ported routes, then update the coverage rows in
`workdocs/ai/specs/angular-parity/REPORT-lane-c.md` and the demo-shell route assertions in
`tests/unit/demo-shell.spec.tsx`.

## Closing

The agent that resolves this MUST move this file to `workdocs/ai/artifacts/.history/` in the same
change that completes it; in a team-mode session the orchestrator's closing commit does it, after
the reviewer approves.
