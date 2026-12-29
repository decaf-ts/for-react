/**
 * @module lib/components/form-elements/text-area/theme
 * @description Theme of the text area component.
 * @summary Holds the template class slots consumed by {@link DecafTextArea}: the read-only
 * branch, the field group wrappers of each editable branch and the hint text. Class strings
 * are copied byte for byte from the for-angular `text-area/theme.ts` at the pinned reference
 * commit.
 */

/**
 * @description Class map describing the visual contract of the text area component.
 * @summary Every slot is a plain Tailwind class string or a state record; a class that changes
 * between palettes carries its `dark:` counterpart in the same string.
 * @property {string} readonlyGroup - Wrapper of the read-only rendering branch.
 * @property {string} readonlyText - Wrapper of the read-only value text (keeps line breaks).
 * @property {Readonly<Record<'form' | 'standalone', string>>} group - Positioning wrapper of the editable field.
 * @property {string} hint - Helper/hint text classes below the field.
 * @interface ITextAreaTheme
 * @memberOf module:lib/components/form-elements/text-area/theme
 */
export interface ITextAreaTheme {
  readonly readonlyGroup: string;
  readonly readonlyText: string;
  readonly group: Readonly<Record<"form" | "standalone", string>>;
  readonly hint: string;
}

/**
 * @description Theme of the text area component.
 * @summary Written with `as const satisfies ITextAreaTheme` so the literal class strings
 * survive while the compiler checks the slot set against the interface.
 * @const textAreaTheme
 * @type {ITextAreaTheme}
 * @memberOf module:lib/components/form-elements/text-area/theme
 */
export const textAreaTheme = {
  readonlyGroup: "space-y-1",
  readonlyText:
    "text-sm text-gray-900 dark:text-gray-100 font-medium whitespace-pre-wrap",
  group: {
    form: "relative",
    standalone: "relative",
  },
  hint: "mt-1 text-xs text-gray-500 dark:text-gray-400",
} as const satisfies ITextAreaTheme;
