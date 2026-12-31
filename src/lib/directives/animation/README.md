# DecafAnimation

React counterpart of the for-angular `[dcfAnimation]` directive. It animates a single child
element as it enters and leaves, using the `dcf-animation-*` class vocabulary from
`@decaf-ts/styles` (animations sheet) plus `src/assets/theme/utils/animation.scss`.

## Consumer API

```tsx
<DecafAnimation
  show={open}
  preset="slide-bottom"           // '' falls back to animationDefault
  animationDefault="fade"
  animationSize="small"           // small | medium | full (slide-* only)
  animationSpeed="fast"           // fast | medium | slow
  animationLeaveSpeed="slow"      // '' follows animationSpeed
  animationDirection="forward"    // forward | back (push/pull only)
  animationChild="scale"          // optional direct-child preset
>
  <section>Content</section>
</DecafAnimation>
```

- `preset` is the React name for the Angular `[dcfAnimation]` input. Invalid or empty values fall
  back to `animationDefault`, then `fade`; invalid size, speed and direction fall back to
  `small`, `medium` and `forward`.
- `animationLeaveSpeed` only applies to non-directional animations; `push` and `pull` use the
  enter speed on leave so the swapped panes move together.
- `show` drives presence (default `true`). Turning it false swaps to the leave classes, keeps
  the host in the DOM while its animation runs, and unmounts it on `animationend`. Without the
  Web Animations API (`element.getAnimations`) or with no running animation the host unmounts
  immediately, matching the reference fallback.
- The preset and options are resolved on every render; changing them while the host stays
  mounted affects the next enter or leave.
- A single child element with element children is cloned as the host and keeps its own
  `className` and `onAnimationEnd`; its direct children are the animated surfaces. A leaf
  child (no element children) is wrapped in a `div` host when `animationChild` is set so the
  child itself is the animated direct child. Without a single child element a `<span>` host
  wraps the children. Without `animationChild` a single child is always cloned as the host.

## Configuration exports

`config.ts` exports `ANIMATION_PRESETS`, `ANIMATION_SIZES`, `ANIMATION_SPEEDS`,
`ANIMATION_DIRECTIONS`, the default constants, the guards (`isAnimationPreset`,
`isAnimationSize`, `isAnimationSpeed`, `isAnimationDirection`), `animationClasses` and
`animationChildClasses`. The two class helpers take a preset and `{ size, speed, direction }`
and return `{ enter, leave }` class lists.

## Gotchas (do not regress)

- **The host's own animation gates removal.** A child animation longer than the host's is cut
  when the host leaves.
- **`push` and `pull` use their own `-leave` class** instead of `dcf-animation-reverse`.
- **`animationChild` classes are added to the host class list**; the stylesheet targets the
  host's direct children (`> *`).
- **Styles order**: `@decaf-ts/styles/dist/components/animations.css` loads before the local
  `src/assets/theme/utils/animation.scss`; the theme stack and `main.no-core.scss` already
  follow this order.

## Stories

Default, Presets, Sizes, Speeds, Directions, LeaveSpeed, Child, Fallback, DarkMode.

## Spec

`tests/unit/components/animation.spec.tsx`
