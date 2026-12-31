# DecafSection (`ngx-decaf-section`)

Wraps one `DecafLayout` in a themed `<section>` without form semantics. It reuses the CRUD form
child pipeline (node children, session, events) but renders no form group, helper text, button
bar or card. Use it as a root or as a child of a layout-only model.

## Props

| Prop            | Default     | Effect                                                                 |
| --------------- | ----------- | ---------------------------------------------------------------------- |
| `className`     | `''`        | Appended to the root classes.                                          |
| `framed`        | `false`     | Master switch: turns `outline`, `rounded` and default `padding` on.    |
| `outline`       | `undefined` | Outer border; `undefined` follows `framed`.                            |
| `rounded`       | `undefined` | Rounded corners; same rule as `outline`.                               |
| `padding`       | `undefined` | `blank`, `small`, `default`, `large`; unset: `default` if framed else `blank`. |
| `centered`      | `true`      | Vertical centering of the layout columns.                              |
| `match`         | `false`     | Forwarded to the layout: columns match the tallest one.                |
| `borders`       | `false`     | Forwarded to the layout: rows render bordered.                         |
| `gap`           | `small`     | Gap preset in the form vocabulary (`default \\| small \\| medium \\| large \\| none`). |
| `flexMode`      | `false`     | Flex row mode; the `flex` theme slot applies only in flex mode.        |

In flex mode the React layout grid also carries `sectionFlexReact`
(`[&>:not(:only-child)>[role=heading]]:mb-0!`), the React counterpart of the Angular
`ngx-decaf-col > ngx-decaf-renderer > ngx-decaf-card-title > *` selector inside `flex`; it is
applied only while `flex` is not overridden. `src/assets/theme/utils/grid.scss` keeps
`.dcf-grid > * > :last-child` from resetting a direct `role="heading"` card title, matching the
Angular host wrapper behaviour.
| `rows`, `cols`, `breakpoint` |  | Forwarded to the layout.                                     |
| `isModalChild`  | `false`     | Forwarded to the layout as the modal-child flag.                       |
| `uid`           | `undefined` | Id of the `<section>` host only; never repeated inside.                |

The layout always renders in `read` operation. A `theme` override replaces every slot of
`sectionTheme` through `mergeTheme`.

## Stories

Default, Framed, Padding, FlexMode, ThemeOverride, Dark mode.

## Spec

`tests/unit/components/section.spec.tsx`
