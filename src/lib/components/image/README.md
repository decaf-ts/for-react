# Image components (`ngx-decaf-image`, `ngx-decaf-image-grid`)

Guide for LLM agents using these components. Read this before writing consumer code or
touching the component internals.

This folder exports **five components**: the two parameterized ones in `DecafImage.tsx` and
`DecafImageGrid.tsx` and three fixed-layout demo variants in subfolders
(`responsive-image/`, `two-column-image-grid/`, `three-column-image-grid/`).

## What it is

- `DecafImage` — single `<img>` in a cropping wrapper; fluid width unless an explicit
  `width` is given, with an optional caption rendered in a semantic `<figure>`.
- `DecafImageGrid` — responsive grid (1/2/3 logical columns) over an `images` array, with
  optional per-image captions.
- Subfolder variants — fixed-layout demo components whose only functional prop is the
  `theme` override; they render hard-coded `/assets/images/grid-image/image-0N.svg` assets.

None of them is registered in `registerDefaultComponents` or reacts to the dark palette (the
for-angular image components carry no `@Dynamic()` and no `NgxMediaService`).

## Consumer API

```tsx
<DecafImage
  src="https://example.com/image.jpg"   // required; validated through safeImageSrc
  alt="Describe the image"              // default ''
  width={320}                           // optional; without it the img is w-full
  className="extra-class"               // appended on the img
  caption="Figure 1"                    // default ''; non-empty wraps in <figure>
  loading="lazy"                        // 'lazy' (default) | 'eager' native loading attribute
  theme={{ wrap: "custom-class" }}
/>

<DecafImageGrid
  images={[{ src: "a.jpg", alt: "A" }, { src: "b.jpg", caption: "Caption B" }]}
  columns={2}                           // 1 | 2 | 3, default 2, unknown falls back to 2
  loading="lazy"                        // 'lazy' (default) | 'eager' forwarded to every image
  className="extra-class"               // appended on the grid wrapper
  theme={{ image: "custom-class" }}
/>
```

Grid columns map to responsive classes: `1` → `grid-cols-1`; `2` →
`grid-cols-1 sm:grid-cols-2`; `3` → `grid-cols-1 sm:grid-cols-2 xl:grid-cols-3` (always
`grid gap-5` base).

Subfolder variants: `<DecafResponsiveImage />`, `<DecafTwoColumnImageGrid />`,
`<DecafThreeColumnImageGrid />` — only `theme`, `locale` and `uid` are accepted.

### Behavior contracts

- **Single image**: without `width`, the img gets `imageFluid` (`w-full`) + `imageBase`
  (`rounded-xl`) inside a `relative overflow-hidden` wrapper. With `width`, the fluid class
  is dropped and `width` is set as the attribute.
- **Captions**: a non-empty `caption` (single image prop or grid entry field) wraps the
  output in `<figure [theme.figure]>` and adds `<figcaption [theme.figcaption]>` with the
  caption text, rendered literally (consumer data, not translated). Empty or absent caption:
  no `figure`, no `figcaption`.
- **Single image with caption**: `figure > div[theme.wrap] > img` + `figcaption`.
- **Grid**: a captionless entry renders `<div><img/></div>`; a captioned entry renders
  `<figure><DecafImage/><figcaption/></figure>`, the embedded image getting
  `imageGridTheme.image` through `className`. Every img carries `imageGridTheme.image`
  (`w-full` + border + `rounded-xl`, with `dark:` variants). Missing `alt` renders as empty
  string. `alt` is never replaced by the caption.
- **URL sink**: every `src` passes `safeImageSrc`; a rejected value omits the `src`
  attribute and never reaches the DOM.

## Gotchas (do not regress)

- **The grid tracks by `image.src`** — duplicate `src` values in one grid break React key
  uniqueness. Deduplicate before binding. Changing a caption keeps the cell's identity only
  when `src` stays the same.
- **The subfolder variants are hard-coded demos**, not data-driven components. Do not
  "reuse" them for user content — they always render their fixed `/assets/images/grid-image/*`
  assets. For real content use `DecafImage` / `DecafImageGrid`.
- **`className` lands on the `<img>`** (and on the grid wrapper for the grid component).

## Testing

Specs: `tests/unit/components/{image,image-grid,responsive-image,two-column-image-grid,three-column-image-grid}.spec.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/image.spec.tsx
```

Stories: `DecafImage.stories.tsx`, `DecafImageGrid.stories.tsx` and one story per subfolder
variant.

## Theme override (`theme` prop)

`theme` accepts a partial of the component theme map; it is merged one level deep over the
default theme constant through `mergeTheme`, so only the given slots change.

```tsx
<DecafImage src="/assets/images/grid-image/image-01.svg" theme={{ wrap: "custom-class" }} />
```

Nested maps merge one level (overriding one key keeps its siblings), and setting `theme` to
`undefined` restores the defaults.
