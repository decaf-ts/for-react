### Description

`@decaf-ts/for-react` is the React rendering engine and Decaf component kit for the decaf-ts stack. It ships:

- `RgxRenderingEngine` / `getRgxRenderingEngine()` and `registerDefaultComponents()` to render decorated Decaf models as React forms, fieldsets, lists and CRUD screens, plus the `DecafRenderer` component and the `useRgxRenderable` hook;
- the `Decaf*` component kit: form elements, pickers, CRUD field/form, section, fieldset, CRUD wizard, add-properties, file upload, lists and tables, pagination, searchbar, filter, layout, surfaces, overlays, and the shell and routes (`DecafShell`, `DecafIMenu`, `DecafMenu`, `DecafHeader`, `DecafLogo`, `DecafPage`, `DecafNotFound`, language and theme toggles, `@uiroutes`/`@uipage` with `toReactRoutes`/`renderReactRoutes`);
- React hooks and services: `useRgxBase`, `useRgxForm`, `useRgxField`, `useRgxSelectorField`, `useRgxParent`, `useRgxModel`, `useRgxRepository`, `useRgxList`, `useRgxSvg`, `RgxI18nProvider`, `RgxServicesProvider`, `RgxMenuService`, `RgxRouterService`, `RgxMediaService`, `RgxTranslateService` and the storage helpers;
- the fluent runtime `ModelBuilder` and `AttributeBuilder` re-exported from `@decaf-ts/decorator-validation`;
- optional subpath exports — `code-editor`, `gantt`, `diagrams`, `barcode`, `math`, `cron`, `calendar`, `camera`, `scanner`, `kanban`, `scrum`, `storyboard`, `charts` and `terminal` — so heavy third-party engines are loaded only by hosts that import them.

The root entry is dual ESM/CJS and ships required `react`/`react-dom` `>=19`, `@ionic/react` and `@ionic/react-router` (`>=9.1 <10`), and `react-router`/`react-router-dom` (`>=7.15 <8`) peers. The root component styles are bundled at `@decaf-ts/for-react/styles.css`; the `diagrams`, `gantt`, `cron`, `charts`, `math` and `terminal` subpaths also export a `<subpath>/styles.css` stylesheet.
