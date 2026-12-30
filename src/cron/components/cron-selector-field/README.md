# DecafCronSelectorField (`ngx-decaf-cron-selector-field`)

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

CRUD form field wrapping `DecafCronBuilder`. It extends the shared form-field props
(`IFormFieldBaseProps`) and resolves its control, value and errors through `useRgxField`. It is
a React 19 function component with no imperative ref handle. The field is optional unless
`required` is set. Optional fields always allow empty values, preserve their initial value and
open the builder when a saved cron exists. The default cron is seeded only for required fields
on CREATE; otherwise the builder starts blank (`cronValue` is `''`). `registerCronComponents()`
registers it for model-driven rendering as a `field` component.

## Consumer API

```tsx
import React from "react";
import { DecafCronSelectorField } from "@decaf-ts/for-react/cron";

export function ScheduleField() {
  return (
    <DecafCronSelectorField
      name="schedule"
      path="schedule"
      label="Schedule"
      required
      operation="create"
      allowEmpty={false}      // required fields may start closed when true; default false
      collapsable={false}    // when false the builder stays open and an optional value gets a clear button; default true
      hideDaily={false}       // forwarded to the builder; default false
      hideInterval={false}    // forwarded to the builder; default false
      hideWeekly={false}      // forwarded to the builder; default false
      hideFields={false}      // forwarded to the builder; default false
      compact={false}         // forwarded to the builder; default false
      describeCron={false}    // human-readable description; default false here
      multiple                // semicolon-joined expressions; default true (overrides base)
    />
  );
}
```

| Member | Type | Contract |
| --- | --- | --- |
| `allowEmpty` | `boolean` | Renders the show-schedule button instead of showing the builder outright; default `false`. |
| `collapsable` | `boolean` | When `false` the builder is always open and an optional value gets a clear button; default `true`. |
| `hideDaily`, `hideInterval`, `hideWeekly`, `hideFields`, `compact` | `boolean` | Forwarded to `DecafCronBuilder`; default `false`. |
| `describeCron` | `boolean` | Forwarded to `DecafCronBuilder`; default `false`. |
| `multiple` | `boolean` | Forwarded to `DecafCronBuilder`; default `true`. |
| `theme` | `ThemeOverride<ICronSelectorFieldTheme>` | Overrides any of the 6 theme slots. |
| `required`, `readonly`, `disabled`, `operation`, `name`, `path`, `label`, `value`, `formControl`, `formGroup`, `className`, `uid`, `locale`, `enableDarkMode`, `onValueChange`, `onListenEvent` | base field props | Resolved through `useRgxField`; `refreshing`, `handlers` and `events` are accepted contract registries. |

## Behavior contracts

- The field is optional unless `required` is set. `allowEmpty` is effectively true for every
  non-required field, even when its input is false.
- The root joins `cronSelectorFieldTheme.field`, the active `operation` and the caller
  `className`. The header renders the translated label, the required mark and `labelFixed` only
  when `collapsable` is false.
- Mount seeds `defaultCron` (`0 9 * * *`) only for required empty fields on CREATE and never
  changes an optional field's initial value. Required fields open only when `allowEmpty` is
  false; optional fields open when a saved cron exists.
- Eye button (`ti-eye` / `ti-eye-off`) toggles the builder. Closing a required field keeps its
  cron value; closing an optional field clears it. The clear button renders only for a
  non-required field with a value, clears the value and recreates the builder through a React
  `key`.
- `showSelector` is `!effectiveAllowEmpty || hasCronValue`: the builder is visible unless the
  field is optional and still empty.
- READ, DELETE operations and `readonly` render the builder's read-only view, drop the
  header/toggle/clear button and error element, and ignore builder changes.
- Builder changes write through `useRgxField.setValue` (control value and validity) and call
  `onValueChange`. An empty written value on a required control leaves it invalid and renders
  the translated error through `DecafFieldError`.

## Gotchas (do not regress)

- Do not seed `defaultCron` on UPDATE, READ or DELETE; only required CREATE fields without a
  value receive it.
- `DecafCronBuilder` is rendered with `key={builderKey}`: bumping the key on clear is what
  resets the builder fields.
- The selector field forwards `multiple` default `true`, unlike the builder itself (`false`).

## Testing

Spec: `tests/unit/components/cron-selector-field.spec.tsx` — entry surface, registration,
folder/theme parity, theme override, StrictMode/SSR, header/toggle/clear rules, form control
binding, forwarding and validation. Run:

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/cron-selector-field.spec.tsx
```

Stories: `src/cron/components/cron-selector-field/DecafCronSelectorField.stories.tsx`.
