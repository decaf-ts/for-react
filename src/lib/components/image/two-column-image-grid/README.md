# DecafTwoColumnImageGrid

Fixed two-column image grid demo: renders the hard-coded
`/assets/images/grid-image/image-02.svg` and `image-03.svg` assets inside the
`twoColumnImageGridTheme` slots (`grid`, `image`). For consumer data use `DecafImageGrid`
with `columns={2}` instead.

## Consumer API

The only functional prop is `theme` (`ThemeOverride<ITwoColumnImageGridTheme>`), merged one
level deep into `twoColumnImageGridTheme`; `locale` and `uid` are accepted for API parity.

```tsx
<DecafTwoColumnImageGrid theme={{ grid: "custom-class" }} />
```

## Testing

Spec: `tests/unit/components/two-column-image-grid.spec.tsx` (render check, theme slot
contract and the theme override helper).
