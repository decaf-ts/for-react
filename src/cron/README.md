# `@decaf-ts/for-react/cron`

Cron-expression authoring surfaces: the `DecafCronBuilder` component (`ngx-decaf-cron-builder`) and
the `DecafCronSelectorField` form-field adapter (`ngx-decaf-cron-selector-field`) built on the root
form-field contract. Component docs: `components/cron-builder/README.md` and
`components/cron-selector-field/README.md`.

The entry point owns the only feature-specific runtime dependency, `cronstrue` (loaded lazily as
`cronstrue/i18n` for locale-aware descriptions). Cron builder consumers load it only when a
description is needed, so it stays out of the app's initial bundle and is never evaluated when
importing this entry. It is an optional peer, so a core-only installation never installs it.

## Install

```bash
npm install @decaf-ts/for-react cronstrue@^3.43.0
```

`cronstrue` is an **optional peer dependency** of `@decaf-ts/for-react`. Install it only in
applications that import `/cron`.

### Compatibility

| Package | Tested range |
| --- | --- |
| `react` / `react-dom` | `>=19` |
| `cronstrue` | `^3.43.0` (optional peer) |

`cronstrue` is MIT-licensed; it is an external optional peer and is not vendored.

## Usage

```tsx
import React, { useState } from "react";
import {
  DecafCronBuilder,
  DecafCronSelectorField,
  registerCronComponents,
} from "@decaf-ts/for-react/cron";

registerCronComponents();

export function ScheduleEditor() {
  const [cron, setCron] = useState("0 9 * * *");
  return (
    <>
      <DecafCronBuilder value={cron} onChange={setCron} describeCron />
      <DecafCronSelectorField name="schedule" label="Schedule" required />
    </>
  );
}
```

### API

The standalone builder lives at `components/cron-builder/` and its form-field adapter at
`components/cron-selector-field/`.

| Member | Type | Purpose |
| --- | --- | --- |
| `DecafCronBuilder` | component | Visual cron expression editor with presets, raw fields, accumulation and lazy descriptions. |
| `DecafCronSelectorField` | component | CRUD form-field adapter wrapping the builder with toggle/clear and validation. |
| `cronBuilderTheme`, `cronSelectorFieldTheme` | theme maps | Type-only Tailwind class maps (28 and 6 slots) matching the for-angular reference. |
| `registerCronComponents` | `() => void` | Idempotently registers both tags as `field` components; importing the entry has no registration side effect. |
| `CRON_FIELD_KEYS`, `DEFAULT_CRON`, `DEFAULT_FIELD_VALUES`, `parseIntervalValue` | constants/helper | Raw field keys, the `0 9 * * *` default, default field values and interval parsing. |

`DecafCronBuilder` accepts `value`, `describeCron`, `multiple`, `hideDaily`, `hideInterval`,
`hideWeekly`, `hideFields`, `compact`, `disabled`, `isReadOnlyOperation`, `label`, `fields`,
`formControl`, `theme`, `onChange`, `onValueChange` and the common contract props.
`DecafCronSelectorField` accepts `allowEmpty`, `collapsable`, the forwarded builder flags,
`describeCron` (default `false`), `multiple` (default `true`) and the base form-field props.

## Gotchas

- `cronstrue/i18n` is loaded only on demand by the internal loader in the builder folder; never add
  a static import to the entry or to `public-api.ts`.
- Importing `@decaf-ts/for-react/cron` performs no registration; call `registerCronComponents()`
  during application boot.
- The legacy `CronSelector`, `CronBuilder`, `CronSelectorField` names, their `*Component`/`Rgx*`
  aliases and the schedule helpers were removed.

## Testing

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/cron-builder.spec.tsx tests/unit/components/cron-builder-lazy.spec.ts tests/unit/components/cron-selector-field.spec.tsx tests/unit/components/cron-theme-parity.spec.ts
```
