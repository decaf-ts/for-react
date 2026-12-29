/**
 * @module lib/components/form-elements/multi-select/theme
 * @description Theme of the multi-select component.
 * @summary Holds the template class slots consumed by {@link DecafMultiSelect}; the panel and
 * option rows come from the select theme (`../select/theme`), expanded inline so this module
 * stays type-only. The chevron slot is local because the multi-select paints it as an inline
 * sprite icon inside its toggle button, not as the select's absolutely positioned overlay.
 */

/**
 * @description Class map describing the visual contract of the multi-select component.
 * @summary Every slot is a plain Tailwind class string or a state record; the `trigger` state
 * entries are appended to `trigger.base` according to the disabled/error inputs.
 * @property {string} readonlyGroup - Wrapper of the read-only rendering branch.
 * @property {string} readonlyChipsRow - Chip row shown in the read-only branch.
 * @property {string} chipStatic - Read-only chip (no remove affordance).
 * @property {string} readonlyEmpty - Text shown when no value is selected in the read-only branch.
 * @property {string} row - Control row of each rendering branch.
 * @property {string} dropdownWrap - Positioning wrapper of the trigger and dropdown panel.
 * @property {string} triggerCol - Column wrapper holding the trigger and the dropdown panel.
 * @property {string} triggerWrap - Width/focus target appended to the trigger box.
 * @property {Readonly<Record<'base' | 'disabled' | 'error' | 'default', string>>} trigger - Trigger box classes.
 * @property {string} chipsWrap - Chip container inside the trigger box.
 * @property {string} chip - Selected-value chip rendered inside the trigger.
 * @property {string} chipText - Text span of a selected-value chip.
 * @property {string} chipRemoveWrap - Wrapper aligning the chip remove affordance.
 * @property {string} chipRemove - Remove affordance of a chip.
 * @property {string} chipRemoveIcon - Icon of the chip remove affordance.
 * @property {string} placeholder - Placeholder text shown when nothing is selected.
 * @property {string} placeholderDisabled - Text classes appended to the placeholder while disabled.
 * @property {string} chevronWrap - Wrapper of the chevron toggle button.
 * @property {string} chevronButton - Chevron toggle button.
 * @property {string} chevron - Chevron icon classes; `chevronOpen` is appended when open.
 * @property {string} chevronOpen - Rotation applied to the chevron while the dropdown is open.
 * @property {string} dropdown - Options panel.
 * @property {string} dropdownInner - Inner list wrapper of the options panel.
 * @property {string} search - Wrapper of the panel search box.
 * @property {string} searchInput - Search box input.
 * @property {string} empty - Row shown when the search matches no option.
 * @property {string} option - Option row classes.
 * @property {string} optionSelected - Accent classes appended to a selected option row.
 * @property {string} optionUnselected - Text classes appended to an unselected option row.
 * @property {string} optionCheck - Check icon of a selected option row.
 * @property {string} hint - Helper/hint text below the control.
 * @interface IMultiSelectTheme
 * @memberOf module:lib/components/form-elements/multi-select/theme
 */
export interface IMultiSelectTheme {
  readonly readonlyGroup: string;
  readonly readonlyChipsRow: string;
  readonly chipStatic: string;
  readonly readonlyEmpty: string;
  readonly row: string;
  readonly dropdownWrap: string;
  readonly triggerCol: string;
  readonly triggerWrap: string;
  readonly trigger: Readonly<Record<"base" | "disabled" | "error" | "default", string>>;
  readonly chipsWrap: string;
  readonly chip: string;
  readonly chipText: string;
  readonly chipRemoveWrap: string;
  readonly chipRemove: string;
  readonly chipRemoveIcon: string;
  readonly placeholder: string;
  readonly placeholderDisabled: string;
  readonly chevronWrap: string;
  readonly chevronButton: string;
  readonly chevron: string;
  readonly chevronOpen: string;
  readonly dropdown: string;
  readonly dropdownInner: string;
  readonly search: string;
  readonly searchInput: string;
  readonly empty: string;
  readonly option: string;
  readonly optionSelected: string;
  readonly optionUnselected: string;
  readonly optionCheck: string;
  readonly hint: string;
}

/**
 * @description Theme of the multi-select component.
 * @summary Written with `as const satisfies IMultiSelectTheme` so the literal class strings
 * survive while the compiler checks the slot set against the interface.
 * @const multiSelectTheme
 * @type {IMultiSelectTheme}
 * @memberOf module:lib/components/form-elements/multi-select/theme
 */
export const multiSelectTheme = {
  readonlyGroup: "space-y-1",
  readonlyChipsRow: "flex flex-wrap gap-1.5",
  chipStatic:
    "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-50 text-primary-500 dark:bg-primary-500/15 dark:text-primary-300",
  readonlyEmpty: "text-sm text-gray-500",
  row: "w-full",
  dropdownWrap: "relative z-20 inline-block w-full",
  triggerCol: "relative flex flex-col items-center",
  triggerWrap: "w-full",
  trigger: {
    base: "mb-1 flex min-h-(--dcf-control-height) rounded-lg border py-0.5 pl-3 pr-3 text-sm shadow-theme-xs transition",
    disabled:
      "cursor-not-allowed bg-gray-100 border-gray-300 dark:bg-gray-800 dark:border-gray-700 text-gray-600! placeholder:text-gray-600! dark:text-gray-400! dark:placeholder:text-gray-400!",
    error:
      "border-error-500 focus:outline-hidden focus:border-error-500 focus:ring-3 focus:ring-error-500/20 dark:bg-gray-900 dark:border-error-500 dark:focus:border-error-400",
    default:
      "border-gray-300 bg-transparent cursor-pointer focus:outline-hidden focus:border-primary-500 focus:ring-3 focus:ring-primary-500/20 dark:border-gray-700 dark:bg-gray-900 dark:focus:border-primary-300",
  },
  chipsWrap: "flex flex-wrap flex-auto items-center gap-1.5",
  chip: "group flex min-h-[calc(var(--dcf-control-height)*5/9)] items-center justify-center rounded-md bg-primary-50 py-0.5 pl-2 pr-1 text-xs text-primary-500 dark:bg-primary-500/15 dark:text-primary-300",
  chipText: "flex-initial max-w-full",
  chipRemoveWrap: "flex flex-row-reverse flex-auto",
  chipRemove:
    "inline-flex items-center justify-center pl-1.5 text-primary-500 cursor-pointer hover:text-primary-600 dark:text-primary-300 dark:hover:text-primary-200 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-shade dark:focus-visible:outline-primary-tint",
  chipRemoveIcon: "text-xs leading-none",
  placeholder:
    "flex items-center text-sm text-gray-500 dark:text-white/50 select-none",
  placeholderDisabled:
    "text-gray-600! placeholder:text-gray-600! dark:text-gray-400! dark:placeholder:text-gray-400!",
  chevronWrap: "flex items-center pl-1 w-[calc(var(--dcf-control-height)*7/9)]",
  chevronButton:
    "flex h-[max(1.5rem,calc(var(--dcf-control-height)*2/3))] w-[max(1.5rem,calc(var(--dcf-control-height)*2/3))] items-center justify-center rounded-md text-primary-shade cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-shade dark:text-primary-tint dark:focus-visible:outline-primary-tint",
  chevron:
    "text-base text-primary-shade dark:text-primary-tint transition-transform motion-reduce:transition-none",
  chevronOpen: "rotate-180",
  dropdown:
    "absolute left-0 z-40 w-max min-w-full max-w-[calc(100vw-1rem)] bg-white rounded-lg shadow-lg border border-gray-200 top-full dark:bg-gray-900 dark:border-gray-700 forced-colors:border-[CanvasText] overflow-y-auto max-h-60",
  dropdownInner: "flex flex-col py-1",
  search: "border-b border-gray-200 p-2 dark:border-gray-700",
  searchInput:
    "min-h-[calc(var(--dcf-control-height)*8/9)] w-full rounded-md border border-gray-300 bg-transparent px-3 py-1.5 text-[length:calc(var(--dcf-control-height)*7/18)] text-gray-800 placeholder:text-gray-500 focus:outline-hidden focus:ring-3 focus:border-primary-500 focus:ring-primary-500/20 dark:border-gray-700 dark:text-white/90 dark:placeholder:text-white/50 dark:focus:border-primary-300",
  empty: "cursor-default px-3 py-2 text-sm text-gray-500 dark:text-gray-400",
  option:
    "min-h-(--dcf-control-height) w-full cursor-pointer px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors flex items-center justify-between",
  optionSelected:
    "bg-primary-50 text-primary-600 dark:bg-primary-900/20 dark:text-primary-300 forced-colors:text-[HighlightText]",
  optionUnselected: "text-gray-800 dark:text-white/90",
  optionCheck: "ti ti-check text-primary-500 text-sm",
  hint: "mt-1 text-xs text-gray-500 dark:text-gray-400",
} as const satisfies IMultiSelectTheme;
