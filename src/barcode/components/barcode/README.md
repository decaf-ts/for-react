# DecafBarcode (`ngx-decaf-barcode`)

Accessible React barcode renderer in the `@decaf-ts/for-react/barcode` secondary
entry point. The framework-agnostic rendering helpers remain available for other
hosts.

## Consumer API

```tsx
import {
  BarcodeTypes,
  DecafBarcode,
  registerBarcodeComponents,
} from '@decaf-ts/for-react/barcode';

registerBarcodeComponents();

<DecafBarcode
  value={payload}
  type={BarcodeTypes.datamatrix}
  options={{ scale: 4 }}
  label="component.barcode.label"
  onRenderError={(message) => handleRenderError(message)}
/>;
```

- `value` is the payload string; empty and whitespace-only values show the translated empty state.
- `type` accepts a `BarcodeType` and defaults to `datamatrix`.
- `options` accepts renderer option overrides; the renderer's option allowlists and ranges apply.
- The rendered SVG always has a white background and at least one unit of padding on each side;
  `backgroundcolor` and zero or negative padding overrides cannot remove either guarantee.
- `label` is a translation key for the rendered image's accessible name. It defaults to
  `component.barcode.label`.
- `theme` overrides the `barcodeTheme` class slots (`root`, `container`, `empty`, `error`) through
  `mergeTheme`.
- `className`, `uid`, `locale`, `refreshing` and `enableDarkMode` implement the shared component
  contract. `uid` defaults to a stable `useId` value.
- `node` is the optional engine node handle; rendering failures call `node.emit("renderErrorEvent", message)`.
- `onRenderError` receives the error message string for failed renders.

Import `DecafBarcode`, `BarcodeTypes` and `BarcodeType` from `@decaf-ts/for-react/barcode`.
`registerBarcodeComponents()` registers `ngx-decaf-barcode` as a `display` component and is never
called as an import side effect.

## Integration notes

- Non-empty values are passed to the encoder unchanged; trimming is used only to detect empty input.
- `options` is optional. When omitted, the renderer applies `DEFAULT_BARCODE_OPTIONS`.
- GS1 application identifiers and check digits remain the consumer's responsibility.
- Changing `value`, `type` or `options` replaces the rendered SVG in the same container.
- `onRenderError` and `renderErrorEvent` are for consumer handling; the component's visible error
  remains translated.

## Security and behavior contracts

- The component contains no `dangerouslySetInnerHTML`, `innerHTML` or trusted HTML wrapper.
- Rendering calls `renderBarcodeSvg(value, { bcid: type, options })` and then runs its own
  `validateBarcodeSvg` gate; its 4096-character payload limit, option allowlists, ranges and SVG
  allowlist remain the validation boundary.
- It parses the validated markup with `DOMParser` in `text/html`, requires one SVG-namespace
  `<svg>` root, sizes it from a positive `viewBox` and attaches an imported node with
  `replaceChildren`.
- Rendering is asynchronous; results of superseded inputs or an unmounted component are dropped.
- Every update clears the existing SVG first. Any renderer, validator, parser or root error clears
  the view, shows a translated `role="alert"` and emits the error message string once through
  `onRenderError` and once through `node.emit("renderErrorEvent", message)`. It never leaves stale
  SVG behind or logs the payload.
- Missing `DOMParser` fails closed.
- Empty input shows `DecafEmptyState` and does not emit a render error.
- The barcode container carries `role="img"` and a translated accessible name (the rendered SVG
  itself is decorative markup inside it); failures use `role="alert"`.
- The component follows the Decaf dark-palette signal when `enableDarkMode` is enabled.

## Gotchas (do not regress)

- Keep input validation in `renderBarcodeSvg`; do not add a weaker parallel option or length check.
- Do not replace DOM parsing and `document.importNode` with an HTML string sink or sanitizer bypass.
- Do not retain an old SVG after an input changes or a render fails.

## Tests and story

Contract spec: `tests/unit/components/barcode.spec.tsx`.
Story: `src/barcode/components/barcode/DecafBarcode.stories.tsx`.
Run the component and renderer contracts with
`NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/barcode.spec.tsx tests/unit/barcode-renderer.spec.ts`.
