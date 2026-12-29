# DecafTooltip

Guide for LLM agents using this component. Read this before writing consumer code or touching
the component internals.

## What it is

React counterpart of the for-angular `[ngx-decaf-tooltip]` directive. It clones its single child
element as the host (or renders a `<span>` host carrying the visible text) and builds a
`.dcf-tooltip` help bubble inside the host only while it is shown (host hover or keyboard focus).
The bubble is lifted into the top layer through the shared overlay-panel helper
(`openOverlayPanel`) and removed from the DOM when hidden. Escape dismisses it until pointer and
keyboard focus leave. Host semantics and names are only written when the host has none of its
own, and cleanup removes only what the component wrote. Not registered as an engine tag.

## Consumer API

```tsx
<DecafTooltip
  options={{ text: help, position: "top", color: "info" }} // string | ITooltipConfig
  className="extra"
  theme={{ base: "..." }}          // ThemeOverride<ITooltipTheme>
  ref={hostRef}                    // React 19 ref on the host element
>
  <span tabIndex={0}>?</span>
</DecafTooltip>
```

| Option | Default | Meaning |
| --- | --- | --- |
| `text` | required | Tooltip text and source for the optional truncation |
| `truncate` | `false` | Replace the host visible content with the cut text + trail |
| `limit` | `30` | Minimum sanitized text length that renders the bubble; `0` always shows it for non-empty text |
| `trail` | `'...'` | Suffix appended to truncated host text |
| `position` | `'top'` | `'top'`, `'bottom'` or `'over'` (`over` maps to `top`); a string input defaults to `'bottom'` |
| `color` | `'dark'` | `TooltipColor`: `primary`, `success`, `error`, `warning`, `info`, `light`, `dark` |
| `announce` | `true` | Write host semantics and `aria-describedby`; `false` writes nothing and hides the bubble from assistive technology |

- Text is tag-stripped and trimmed before rendering; the bubble renders plain text only, never
  HTML.
- An empty or whitespace-only text leaves the host untouched (no bubble, no tooltip classes,
  no semantics; the host still receives the `className` prop like any other component).

## Behavior contracts

- The bubble exists in the DOM only while shown: hover (or keyboard focus) builds the
  `.dcf-tooltip` span with `dcf-tooltip-<top|bottom>`, `tooltipTheme.base`, `tooltipTheme.color[color]`,
  id `dcf-tooltip-<n>` from a module counter and `aria-hidden="true"`, writes `aria-describedby`
  when `announce` is not `false`, and lifts the span to the top layer with
  `openOverlayPanel(bubble, host, { align: 'center', placement, matchWidth: false, gap: 0,
  inheritColor: false, constrain: false, onPlace })`. `onPlace` updates the side class and
  `--dcf-tooltip-arrow` to `anchorRect.left + anchorRect.width / 2 - left` in px.
- Hiding runs the placement cleanup, removes the span and restores `aria-describedby`.
- Pointer enter/leave control hover, focusin/focusout control keyboard focus; a pointer press
  does not count as keyboard focus (a later keydown clears the pointer origin). Escape on the
  host or the document while shown dismisses the bubble until both pointer and keyboard focus
  leave; leaving and re-entering with the pointer clears a pointer-held dismissal while keyboard
  focus keeps it dismissed across pointer leave and re-entry.
- Naming ports the for-angular rules: a plain `div`, `span` or `i` host with a bubble, no role
  and no name receives `role="img"` plus `aria-label` (unless it holds an interactive descendant
  or a non-hidden custom element); hosts with their own role or name keep them; twice-named
  hosts are left untouched; icon-only native controls and nameless `ion-*` elements get
  `aria-label` without a role change; an icon-only `ngx-decaf-button` and a wrapper around an
  unnamed control get `role="group"`; table cells, roles `none`/`presentation`/`generic`, and
  hosts with their own text stay untouched.
- Cleanup removes only the values the component wrote and removes `dcf-tooltip-parent`.

## Gotchas (do not regress)

- Keep the visual rules in `tooltip.css` at single-class specificity with no `:root` palette.
- `over` maps to `top`; the `:not([popover])` fallback rules apply only without the Popover API.
- The bubble is component-driven, not CSS-hover-driven: synthetic `mouseenter`/`mouseleave` and
  `focusin`/`focusout` events drive the reveal.

## Testing

Spec: `tests/unit/components/tooltip.spec.tsx`. Story: `DecafTooltip.stories.tsx`.

```bash
NODE_ENV=test npx jest --watchman=false --verbose --runInBand tests/unit/components/tooltip.spec.tsx
```
