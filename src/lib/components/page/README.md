# DecafPage (`ngx-decaf-page`)

Guide for LLM agents using this component. Read this before writing consumer code or
touching the component internals.

## What it is

Default page for routes produced by `toReactRoutes`. It hosts one `DecafRenderer` and selects
a route view (list or CRUD) through the headless `useRgxPage` hook. Model and tag resolution
stay in the renderer and engine. Its root wrapper inside `<ion-content>` is a
`<div data-testid="decaf-page">` rather than `<main>` because Ionic 9 assigns `role="main"` to
`<ion-content>` (WCAG 1.3.1, BUG-08-12-2026-04).

React function component (no `forwardRef`); registered as `ngx-decaf-page` by the components
registry.

## Consumer API

```tsx
<DecafPage
  modelName="Category"                  // route model identity
  model={record}                        // optional bound model instance
  modelId="42"                          // route record id
  operation="read"                      // CRUD operation; route :operation param when omitted
  views={{ list: { tag: "ngx-decaf-list" }, crud: { tag: "ngx-decaf-crud-form" } }}
  route="/categories"                   // page navigation and list item links
  locale="category"                     // title key root (${locale}.title / ${locale}.${operation})
  title="category.title"                // explicit title; empty renders no card title
  translatable={true}                   // translate the title when true
  props={{ searchbarPlaceholder: "…" }} // extra renderer props, separate from view props
  handlers={{ submit: onSubmit }}       // route handlers merged over model handlers
  fullscreen={false}                    // true switches the container to fullscreen and hides the card title
  size="expand"                         // container width preset; default expand
  card="default"                        // card size preset; default default
  className="lc-page"                   // appended to the container root in both modes
  onListen={(event) => handle(event)}   // renderer events bubbled through onListen
/>
```

| Prop | Source | Effect |
| --- | --- | --- |
| `modelName`, `model`, `modelId`, `operation` | Route data and params | Route model identity, bound record, target id and current operation. |
| `views` | Merged route views | Active list or CRUD renderer configuration, accepted unchanged. |
| `route` | `page.route` or absolute route path | Page navigation and list item links. |
| `props` | `page.props` | Renderer props merged after globals; separate from view props. |
| `handlers` | Route `handlers` | Engine resolves them like `@uihandlers`; route values win per key. |
| `title` | Route `title` | Resolves the page title and browser tab title. |
| `fullscreen` | `page` config | `true` switches the container to its fullscreen mode and hides the card title; default `false` (`undefined` resolves to `false`). |
| `size` | `page` config | Container size; defaults to `expand`; `onSizeChange` is accepted for the two-way contract. |
| `card` | `page` config | Card size preset; defaults to `default`. |
| `blockOperations` | Route access keys | Removes blocked operations from the list and CRUD globals without changing the URL operation. |
| `allowedOperations` | Page configuration | Operations the page supports; defaults to the CRUD role list. |

## Route views

Routes accept either `views: { list, crud }` or top-level `list` and `crud` shorthands; the
route transform merges both into one `views` object, shorthand fields winning key by key and
nested `props` merging with shorthand values winning. Each view accepts an optional `tag`,
`model` and `props`.

A view `model` accepts a registered name, model class, instance, or lazy constructor loader.
Each loader is called once per hook lifetime and a completion that arrives after the active
view or operation changed is discarded. The list view sends
`{ model, operations, type: "infinite", createButton: true, route, ...view.props }` as globals;
the CRUD view sends `{ operation, operations, modelId, allowClear: false, ...view.props }`.
View props override page defaults. The page selects `list` when no operation is resolved and
`crud` otherwise. Without a view model override the route model is used.

`useRgxPage` is headless and exported from the hooks barrel for consumers needing the page
rules without the markup. `resolveState(operation, modelId)` maps a route operation onto the
page state: an unknown or absent operation clears the record and error state and shows the
list view; a known CRUD operation sets the operation and model id and refreshes the record.
`navigateToCreate()` and `navigateBack()` derive the page base from `route` or the current URL.

## Title and tab title

The page title is the explicit `title` or `${locale}.${operation}` on CRUD views and
`${locale}.title` on the list view, translated when `translatable` is true. A slower, older
translation result is ignored. The resolved title is passed to `RgxMenuService.setPageTitle`,
which sets the browser tab title as `<app name> - <page title>` or the available value. The
card title renders only outside fullscreen when `title` is set.

Every `page` config key becomes same-named route data for the default page. `page.model`
becomes `modelName`, not the loaded-record `model` input.

## Tests

`tests/unit/hooks/useRgxPage.spec.tsx` covers view selection and globals, operation
resolution, loader caching and stale discard, title resolution and navigation.
`tests/unit/components/page.spec.tsx` covers the folder/theme pattern, renderer forwarding,
fullscreen, the resolved and translated title and blocked operations.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over
`pageTheme` by `mergeTheme`, so only the given slots change.

```tsx
<DecafPage theme={{ root: "dcf-page min-h-full w-full custom-class" }} />
```

Setting `theme` to `undefined` restores the defaults.
