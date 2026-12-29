# DecafText

Standalone inline text primitive. Renders a single `<span>` with semantic color, optional size
and case transform classes; `children` (or the `content` prop) is its body.

## Props

| Prop | Type | Default | Notes |
| --- | --- | --- | --- |
| `color` | `primary \| success \| error \| warning \| info \| light \| dark` | `primary` | Text color from the badge palette keys. |
| `size` | `none \| small \| medium \| large` | `none` | `none` emits no size class (inherits surrounding size). |
| `transform` | `none \| lowercase \| uppercase` | `none` | Case transformation. |
| `content` | `string` | `undefined` | When non-empty, shown instead of the children. |
| `className` | `string` | `''` | Extra classes appended to the root. |
| `uid` | `string` | `''` | Applied as `id` when non-empty. |
| `enableDarkMode` | `boolean` | `true` | Follows the active dark palette when true. |
| `theme` | `Partial<ITextTheme>` | `undefined` | Per-slot class override, merged one level deep. |

`color`, `size` and `transform` classes come from `textTheme` (`src/lib/text/theme.ts`).

## Theme override

```tsx
<DecafText
  size="large"
  theme={{ base: "block font-semibold", color: { primary: "text-indigo-600 dark:text-indigo-300" } }}
>
  Custom heading
</DecafText>
```

## Contracts

- Defaults: `textTheme.base`, `textTheme.color.primary`, no size class, no transform class.
- Every `TextColor`, `TextSize` and `TextTransform` key renders its `textTheme` entry.
- A `theme` override replaces only the keys given; nested maps merge one level deep.
- Dark palette reaction: the root carries `dcf-palette-dark` while the active scheme is dark when
  `enableDarkMode` is true.

Spec: `tests/unit/components/text.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/text.spec.tsx
```

Story: `src/lib/text/DecafText.stories.tsx`.
