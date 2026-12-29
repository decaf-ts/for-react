# DecafResponsiveImage

Fixed-layout responsive image demo: renders the hard-coded
`/assets/images/grid-image/image-01.svg` asset inside the `responsiveImageTheme` slots
(`wrap`, `frame`, `image`). For consumer data use `DecafImage` or `DecafImageGrid` instead.

## Consumer API

The only functional prop is `theme` (`ThemeOverride<IResponsiveImageTheme>`), merged one
level deep into `responsiveImageTheme`; `locale` and `uid` are accepted for API parity.

```tsx
<DecafResponsiveImage theme={{ frame: "custom-class" }} />
```

## Testing

Spec: `tests/unit/components/responsive-image.spec.tsx` (render check, theme slot contract
and the theme override helper).
