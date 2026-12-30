# DecafSprintSelector (`ngx-decaf-sprint-selector`)

Controlled sprint selector rendered through the published `DecafSelect` combobox. The host owns the
sprint list and the selected id. `registerScrumComponents()` registers it as
`ngx-decaf-sprint-selector`.

## Consumer API

`sprints` defaults to `[]`, `selectedSprintId` to `null`, `label` and `placeholder` to `''`
(blank values use `component.scrum.selector.*`), `disabled` and `loading` to `false`, `instanceId`
to `''`, `className` to `''`, `uid` to a stable sanitized React `useId` value, `locale` to `''`,
`refreshing` to `false` and `enableDarkMode` to `true`. Optional props are `theme`, `node` and
`onSprintSelected`.

The callback `onSprintSelected({ sprintId })` is paired with
`node.emit('sprintSelectedEvent', { sprintId })`; `sprintId` is the chosen non-empty id or `null`
for the placeholder. The select uses `controlled` mode and keeps showing the host value after each
request until the host updates `selectedSprintId`.

## Accessibility

The select uses the visible translated label and a translated placeholder. Loading and empty-list
feedback render as a polite `role="status"` span with a per-instance id, referenced by the control
only while that status is present. The `theme.control` slot is on a wrapper around the select so
the component's `className` does not also style its label; the select keeps its own library
focus-visible behavior. The status ids use `instanceId` when set and `uid` otherwise.

## Theme override

`theme?: ThemeOverride<ISprintSelectorTheme>` merges one level deep over `sprintSelectorTheme`
(`root`, `status`, `control`); `undefined` restores the defaults. The root toggles
`dcf-palette-dark` through the media service only while `enableDarkMode` is not `false`.

## Do not regress

- Do not replace `DecafSelect` with a native select.
- Keep selection controlled and the displayed value on the host `selectedSprintId`.
- Keep status ids unique and render only the applicable loading/empty message.
- Keep the visible focus indicator on the select control only.
