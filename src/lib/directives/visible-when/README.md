# DecafVisibleWhen

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

React counterpart of the for-angular `*visibleWhen` structural directive. The library holds no
access logic: the application provides named rules through `RgxAccessRulesProvider`
(`config.ts`), and `DecafVisibleWhen` renders its children only when the resolved rule yields
`true`. It has no theme module and renders no class of its own. Not registered as an engine tag.

## Consumer API

```tsx
<RgxAccessRulesProvider rules={{ default: ({ requires, operation }) => requires === "items.read" }}>
  <DecafVisibleWhen
    requires="items.read"   // handed to the rule as `requires`
    operation="read"        // handed to the rule as `operation`
    rule="default"          // rule name; defaults to DEFAULT_ACCESS_RULE ('default')
    data={{ scope: "row" }} // handed to the rule as `data`
    else={<p>Access denied</p>} // rendered while denied; optional
  >
    <ItemList />
  </DecafVisibleWhen>
</RgxAccessRulesProvider>
```

- `RgxAccessRulesProvider` merges the parent context rules with its own by name: a nested
  provider declares only what it adds or overrides and the nearest level wins per key.
- `useRgxAccessRules()` returns the merged rules or `undefined` without a provider.
- Rule signature: `(ctx: IRgxAccessContext<R>) => boolean | Promise<boolean>`, where `ctx` is
  `{ requires, operation, route, data }`. `route` stays in the context as `undefined` until the
  route integration row supplies it. RxJS `Observable` rules are out of scope.

## Behavior contracts

- Without a rules provider the children render.
- With a provider, the named rule receives the context. A boolean allows the children only when
  it is `=== true`; otherwise `else` renders when given. A `Promise` renders neither children
  nor `else` until it resolves and then follows the resolved value.
- Children are never mounted while denied. Input or rules changes re-evaluate the rule and a
  late-resolved previous Promise is discarded; unmount discards pending results.
- An unknown rule name logs a warning through `getLogger` and hides the element.
- Server rendering evaluates synchronous rules without touching `window`.

## Gotchas (do not regress)

- Never mount children while denied just to hide them with CSS.
- Do not reintroduce RxJS `Observable` support or route-derived `requires`/`:operation` here;
  both are owned by later rows.

## Testing

Spec: `tests/unit/components/visible-when.spec.tsx`. Story: `DecafVisibleWhen.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/visible-when.spec.tsx
```

## Directive parity notes

Rules may return a boolean, a `Promise<boolean>` or an Observable-like object (`subscribe` returning
an unsubscribe function or `{ unsubscribe() }`); only values `=== true` allow the component and
Observable subscriptions are torn down on input change/unmount. Unlike the Angular directive,
`route` stays `undefined` in the rule context and there is no automatic fallback to a route's
`requires` config key or `:operation` parameter yet (React Router provider integration is not
implemented); pass `requires` and `operation` explicitly.
