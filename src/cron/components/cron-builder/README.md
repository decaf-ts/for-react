# DecafCronBuilder (`ngx-decaf-cron-builder`)

Guide for LLM agents using this component. Read this before writing consumer code or touching the
component internals.

## What it is

Standalone visual cron expression builder. It renders quick presets (every N minutes, stepped
hour, daily-at hour, weekday selection and monthly), the five raw cron fields and a result block
carrying the current expression, a copy-to-clipboard action and an optional natural-language
description. With `multiple` enabled it accumulates every confirmed expression into a
semicolon-joined value. Every visual class comes from [`theme.ts`](./theme.ts)
(`cronBuilderTheme`, 28 slots); the component is a React 19 function component with no
imperative ref handle. `registerCronComponents()` registers it for model-driven rendering as a
`field` component.

## Consumer API

```tsx
import React, { useState } from "react";
import { DecafCronBuilder } from "@decaf-ts/for-react/cron";

export function ScheduleEditor() {
  const [cron, setCron] = useState("0 9 * * *");
  return (
    <DecafCronBuilder
      cron="0 9 * * *"              // initial expression contract member
      value={cron}                  // current generated expression
      label="Schedule"              // label used by the read-only view; default ''
      isReadOnlyOperation={false}   // renders the read-only view; default false
      fields={["minute", "hour", "day", "month", "weekday"]}
      describeCron                  // natural-language description; default true
      disabled={false}              // disables every control; default false
      hideDaily={false}             // hides the daily preset
      hideInterval={false}          // hides the every-minutes and stepped-hour presets
      hideWeekly={false}            // hides the weekdays preset
      multiple={false}              // accumulate-another-expression workflow
      hideFields={false}            // hides the five raw cron fields
      compact={false}               // intake-schedule layout
      onChange={setCron}            // changeEvent output after every change
      onValueChange={setCron}       // value model callback
    />
  );
}
```

| Member | Type | Contract |
| --- | --- | --- |
| `value` | `string` | Current generated cron expression; default `DEFAULT_CRON` (`0 9 * * *`). A `;`-separated value parses into accumulated expressions plus the last segment when `multiple` is set. |
| `cron` | `string` | Initial expression contract member; default `0 9 * * *`. |
| `formControl` | `{ setValue(value, options?) }` | Optional explicit control mirror written with `{ emitEvent: true }`. |
| `label` | `string` | Label rendered by the read-only view; default `""`. |
| `isReadOnlyOperation` | `boolean` | Renders the label, value (or `-`) and description; default `false`. |
| `fields` | `CronFieldKey[]` | Raw fields shown; default `CRON_FIELD_KEYS`. |
| `describeCron` | `boolean` | Renders a `cronstrue` description in the active language; default `true`. |
| `disabled` | `boolean` | Suppresses every value change; default `false`. |
| `hideDaily`, `hideInterval`, `hideWeekly` | `boolean` | Hide the matching presets independently; default `false`. |
| `multiple` | `boolean` | Accumulate `;`-joined expressions; default `false`. |
| `hideFields` | `boolean` | Hides the raw field grid; default `false`. |
| `compact` | `boolean` | Renders only the hour, every-N-hours and every-N-days cards; default `false`. |
| `displayedSchedule` | `string` | Rendered schedule text contract member; default `""`. |
| `theme` | `ThemeOverride<ICronBuilderTheme>` | Overrides any of the 28 theme slots. |
| `className`, `uid`, `locale`, `refreshing`, `enableDarkMode` | common props | `uid` defaults to a stable `dcf-cron-builder-<id>`; `enableDarkMode` defaults to `true`. |
| `handlers`, `events` | callback registries | Accepted for rendering-engine parity. |
| `node` | `IRgxNode` | Emits `changeEvent` with the generated expression. |
| `onChange`, `onValueChange` | `(value: string) => void` | Receive every generated expression. |
| `onDisplayedScheduleChange` | `(value: string) => void` | Receives the rendered schedule text. |

## Behavior contracts

- The root carries `role="group"`, `cronBuilderTheme.root`, `rootDisabled` while disabled and not
  read-only, `dcf-palette-dark` while the media service reports dark mode and `enableDarkMode` is
  true, and `dcf-cron-builder-compact` while `compact` is true.
- **Presets** overwrite the relevant raw fields: every-minutes (`*/N * * * *`), stepped hour
  (`0 */N * * *`, half hours allowed), daily-at (`0 H * * *`), weekday selection (`0 9 * * 1,3`)
  and monthly (`0 0 1 * *`). The `all` marker normalizes a selection back to `*`.
- **Raw fields** normalize a blank value back to `*`; `every N` is stored as `*/N`. The preset
  step inputs cap typed length (`maxlength` 4 for the hour step, 2 for the others) and chevron
  controls keep half-hour decimals.
- **Accumulate workflow** (`multiple`): adding another expression appends it to the semicolon
  list, resets the grid to the default cron and collapses a duplicate expression.
- **Blank value**: an explicit `''` value starts the builder empty and disables copy; the first
  edit completes the untouched fields with the default cron.
- **Read-only view** (`isReadOnlyOperation`): renders the label, the raw value and, with
  `describeCron`, a natural-language description of every semicolon-separated expression.
- **Locale change**: the description re-renders in the active translation language (`pt` maps to
  `pt_BR` for `cronstrue`).
- **Changes**: every change writes `onValueChange`, `formControl.setValue(cron, { emitEvent:
  true })`, `onChange` and `node.emit("changeEvent", cron)`.

## Gotchas (do not regress)

- The locale-aware `cronstrue/i18n` module loads only on demand through `cronstrue-loader.ts`;
  never add a static import. A failed import clears the shared promise so a later description can
  retry, and accumulated chips show their raw expression until the module arrives.
- A cron without a time stays empty: clearing the intake hour keeps the value blank instead of
  filling `*` (which would run every hour).
- A half-hour step is stored as two expressions (`0 0,5,10,15,20 * * *;30 2,7,12,17,22 * * *`)
  and loaded back as one `2.5` field (`half-hour-step.ts`).
- `theme.ts` carries type-only imports: class strings are data and the theme parity spec
  deep-equals both maps against the for-angular reference at `80bb2db4`.

## Testing

Specs: `tests/unit/components/cron-builder.spec.tsx` covers the entry surface, registration,
theme slots, props, presets, raw fields, accumulation, description, copy and the read-only
branch. `tests/unit/components/cron-builder-lazy.spec.ts` covers deferred loading, retry,
accumulated-chip updates and stale or post-unmount results. Run:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/cron-builder.spec.tsx tests/unit/components/cron-builder-lazy.spec.ts
```

Stories: `src/cron/components/cron-builder/DecafCronBuilder.stories.tsx`.
