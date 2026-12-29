# DecafThreeColumnImageGrid

Fixed three-column image grid demo: renders the hard-coded
`/assets/images/grid-image/image-04.svg`, `image-05.svg` and `image-06.svg` assets inside
the `threeColumnImageGridTheme` slots (`grid`, `image`). For consumer data use
`DecafImageGrid` with `columns={3}` instead.

## Consumer API

The only functional prop is `theme` (`ThemeOverride<IThreeColumnImageGridTheme>`), merged one
level deep into `threeColumnImageGridTheme`; `locale` and `uid` are accepted for API parity.

```tsx
<DecafThreeColumnImageGrid theme={{ grid: "custom-class" }} />
```

## Testing

Spec: `tests/unit/components/three-column-image-grid.spec.tsx` (render check, theme slot
contract and the theme override helper).
