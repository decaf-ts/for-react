# Reference delta - for-angular since the roadmap commit

- Roadmap recorded reference: `b618a724` (`DECAF-26_newForAngular`).
- Reference at planner run: `dade7939` (HEAD of `DECAF-26_newForAngular`).
- Commits between them: `dade7939 DECAF-26 fix(menu): space and size of the group titles`.

Changed files between `b618a724..dade7939`:

```
src/assets/core.css
src/lib/components/imenu/README.md
src/lib/components/menu/README.md
src/lib/components/menu/menu.component.spec.ts
src/lib/components/menu/theme.ts
```

Of the R05 reference paths (`src/tailwind.theme.css`, `src/tailwind.css`, `src/lib/tailwind.lib.css`,
`src/assets/**`, `src/lib/shared/theme-testing.ts`, `.storybook/**`, `bin/build-lib-css.mjs`,
`bin/check-lib-css.mjs`, `bin/build-icons-sprites.mjs`), only the generated `src/assets/core.css` changed between
`b618a724` and `dade7939` (one generated utility line). All copied R05 theme sources are unchanged at `dade7939`:

- `src/tailwind.theme.css` (219 lines)
- `src/tailwind.css` (11)
- `src/lib/tailwind.lib.css` (30)
- `src/assets/theme/breakpoints.scss` (25)
- `src/assets/theme/variables.scss` (404)
- `src/assets/theme/overrides/ionic.scss` (1124)
- `src/lib/shared/theme-testing.ts` (126)
- `.storybook/main.ts` (76), `.storybook/preview.ts` (140), `.storybook/preview-head.html` (51)
- `bin/build-lib-css.mjs` (31), `bin/check-lib-css.mjs` (75), `bin/tailwind-consumer-entry.mjs` (31),
  `bin/build-consumer-tailwind.mjs` (12), `bin/build-icons-sprites.mjs` (28)

`inventory.md` records the R05 path note beside the R02/R03/R04 note; this plan records `dade7939`. The reference
`src/tailwind.lib.css` lives at for-angular `src/lib/tailwind.lib.css`; for-react places the library entry at
`src/tailwind.lib.css` to stay inside the R05 `scopes.json` target (`src/tailwind`).

Tool versions used for the dependency plan (npm registry, 2026-12-29): `@ionic/react` 9.1.2, `@ionic/react-router`
9.1.2, `react-router` 7.18.8 (7.x line), `tailwindcss`/`@tailwindcss/cli`/`@tailwindcss/vite` 4.3.5, `sass`
1.97.3/2.3.0 line (plan pins `^1.97.3`), Storybook 10.6.x (`@storybook/react-vite` 10.6.9 / 10.6.11),
`@tabler/icons-sprite` 3.63.0 (plan pins `^3.47.0`, same range as for-angular).
