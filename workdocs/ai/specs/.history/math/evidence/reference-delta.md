# Reference delta - R20 math

- Reference checkout: `../for-angular`, branch `DECAF-26_newForAngular`, HEAD
  `80bb2db404cd56d2f7347ad83dcd7ac2c470dfb9` (`80bb2db4 DECAF-26 fix(graph): address reviewer notes on port-field
  teardown and docs`), inspected 2026-12-30.
- The roadmap records `b618a724`. `git -C ../for-angular diff --name-only b618a724..80bb2db4 -- src/math
  src/assets/theme/utils/math-keyboard.scss` printed no path (exit 0, empty output); the R20 reference files are
  identical at both commits. `git -C ../for-angular status --short -- src/math
  src/assets/theme/utils/math-keyboard.scss` is clean.
- `git -C ../for-angular diff --stat b618a724..80bb2db4` touches only `src/lib/i18n/data/en.json` and `pt.json`
  (+5 lines each: the unrelated `component.context_menu` keys) among catalog files; no `component.math_input` path
  changed. The for-react catalogs already carry `component.math_input.field` and `component.math_input.keyboard_close`
  in both languages (`src/lib/i18n/data/en.json:1455`, `src/lib/i18n/data/pt.json:1455`).
- R20 reference paths inspected at `80bb2db4` (read-only):
  - `src/math/public-api.ts`
  - `src/math/README.md`
  - `src/math/ng-package.json`
  - `src/math/components/math-input/math-input.component.ts` (460 lines)
  - `src/math/components/math-input/math-input.component.html` (36 lines)
  - `src/math/components/math-input/math-input.component.scss` (130 lines)
  - `src/math/components/math-input/math-input.component.spec.ts` (446 lines, 23 cases)
  - `src/math/components/math-input/math-input.stories.ts` (85 lines)
  - `src/math/components/math-input/math-input.stories.spec.ts` (38 lines)
  - `src/math/components/math-input/theme.ts` (61 lines)
  - `src/math/components/math-input/virtual-keyboard.ts` (247 lines)
  - `src/math/components/math-input/README.md` (176 lines)
  - `src/assets/theme/utils/math-keyboard.scss` (body-level close button styles)
- Supporting React files read for the React adaptation: `src/lib/components/form-elements/input-field/`,
  `src/lib/components/form-elements/label/`, `src/lib/components/form-elements/error-message/`,
  `src/lib/components/form-elements/form-field-props.ts`, `src/lib/hooks/{useRgxField,useRgxBase}.ts`,
  `src/lib/services/{RgxContext,RgxMediaService,RgxRouterService,RgxTranslateService}.ts`,
  `src/lib/components/utils/helpers.ts` (`mergeTheme`), `src/lib/engine/{ComponentRegistry,RgxRenderingEngine}.tsx`,
  `src/math/**` today, `tests/unit/math*.spec.tsx`, `tests/integration/math-packaging.spec.ts`,
  `demo/pages/MathPage.tsx`, `scripts/bundle-styles.mjs`, `package.json`, `src/tailwind.lib.css`.
- Reference shapes observed for the row (committed `80bb2db4` files):
  - `DcfMathInputComponent` (`ngx-decaf-math-input`) extends `DcfInputFieldComponent`; `size` defaults to `large`;
    `theme` is a partial merge of `inputFieldTheme` + `mathInputTheme`; `elementClass` is the input-field class string
    plus `mathInputTheme.field`; template renders optional `ngx-decaf-label`, group wrapper (`group.standalone`),
    `<math-field>` with `data-size`, `id`, aria-label fallback `component.math_input.field` when no label, aria-invalid
    and aria-describedby, input/change/blur/focus handlers, hint paragraph and the crud-field error comment.
  - `ngAfterViewInit` lazily imports `mathlive` (memoized, failures swallowed), forces the initial value through
    `executeCommand('selectAll')` + `['insert', next]`/`deleteAll` (falling back to `.value`), syncs placeholder
    (translated when `translatable`), readOnly (`disabled || readonly`) and `mathVirtualKeyboardPolicy='manual'`,
    then binds the virtual keyboard. On destroy it hides the global keyboard, detaches listeners and clears the
    promise; a router `NavigationStart` hides the visible keyboard.
  - `virtual-keyboard.ts`: constants `MATH_KEYBOARD_CLOSE_CLASS='dcf-math-keyboard-close'`,
    `MATH_KEYBOARD_CLOSE_LABEL_KEY='component.math_input.keyboard_close'`, `IMathVirtualKeyboard`,
    `getMathVirtualKeyboard`, `rememberMathFieldFocus`, `forgetMathKeyboardFocus`, `removeMathKeyboardCloseButton`,
    `hideMathVirtualKeyboard`, `syncMathKeyboardCloseButton`; the close button is a body sibling of `.ML__keyboard`,
    positioned from `boundingRect` on show/geometrychange with a 450 ms tracking loop, Escape capture listener hides
    and restores focus, click hides and restores focus.
  - `theme.ts`: `IMathInputTheme { field; size? }`, `IMathfieldElementLike`, `mathInputTheme = { field: 'block',
    size: { small: 'min-h-[calc(var(--dcf-control-height)-0.25rem)]', default:
    'min-h-[calc(var(--dcf-control-height)+0.25rem)]', large: 'min-h-[calc(var(--dcf-control-height)+0.75rem)]' } }`.
  - `math-input.component.scss`: `@import url("mathlive/fonts.css")`, `--ML__static-fonts: true`, column flex
    `math-field`, overridable `--dcf-math-*` properties (font sizes, padding, toggle size/gap), `::part(container)`
    relative/min-height 0/right padding, absolutely centered `::part(menu-toggle)` and
    `::part(virtual-keyboard-toggle)`, size data attributes, dark palette overrides, palette tokens only.
  - `math-keyboard.scss`: `.ML__keyboard .MLK__toolbar` right padding and `.dcf-math-keyboard-close` fixed,
    `--_dcf-math-keyboard-close-size: max(2rem, ...)`, primary palette, focus-visible outline.
  - Reference spec: 23 cases covering creation, custom element render, input emission, empty string on null target,
    two-way value, forced initial command path, placeholder/disabled sync, translated placeholder, size floors,
    single focus contract, size theme override, typography/padding/toggle custom properties, centered toggles, no
    second focus indicator, className join, translated accessible name, `IDecafComponent` signals, dark palette,
    `enableDarkMode=false`, close button label/focus return, Escape dismissal, destroy teardown and route close.
  - Reference stories: `Libraries/Math/Math Input`; Default, Empty, Disabled, Sizes, States, CallerClasses
    (`Caller classes`), DarkMode; meta args `value='\\frac{1}{2} x^{2}'`, `placeholder='Type a formula'`,
    `disabled=false`, `className=''`, `enableDarkMode=true`, `valueChange=fn()`.
- R20 local paths are clean at base (`git status --short -- src/math tests/unit/math*.spec.tsx
  tests/integration/math-packaging.spec.ts demo/pages/MathPage.tsx package.json scripts/bundle-styles.mjs` is empty);
  the uncommitted R13/R14/R15 work in the working tree touches none of them.
