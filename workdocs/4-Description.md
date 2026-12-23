### Description

`@decaf-ts/for-react` is the React integration for the decaf-ts stack. It ships:

- `RgxRenderingEngine` / `getRgxRenderingEngine()` and `registerDefaultComponents()` to render decorated Decaf models as React forms, fieldsets and CRUD screens;
- the root component library (crud field/form, fieldset, model renderer, dashboard builder with `restorePlacements`, pagination, searchbar, empty state, modal/toast/spinner targets);
- form, context, i18n and translation services (`RgxFormService`, `RgxI18nProvider`, `TranslateService`);
- the fluent runtime `ModelBuilder` and `AttributeBuilder` re-exported from `@decaf-ts/decorator-validation`;
- optional subpath exports — `code-editor`, `gantt`, `diagrams`, `barcode`, `math`, `cron`, `calendar`, `kanban`, `scrum`, `storyboard`, `charts` and `agent` — so heavy third-party engines are loaded only by hosts that import them.

The root entry is dual ESM/CJS and ships `react`/`react-dom` `>=18` as peers. The root component styles are bundled at `@decaf-ts/for-react/styles.css`; subpaths with styles ship their own `<subpath>/styles.css` (`agent`, `diagrams`, `gantt`, `cron`, `calendar`, `kanban`, `scrum`, `storyboard` and `charts`). The `code-editor`, `barcode` and `math` subpaths have no stylesheet export.
