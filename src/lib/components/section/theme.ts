/**
 * @module lib/components/section/theme
 * @description Theme classes for the section component.
 * @summary Holds the class slots consumed by {@link DecafSection}. Every visual part of the
 * section frame is its own slot so each one can be switched off independently, like the card.
 */

/**
 * @description Padding scale accepted by {@link DecafSection}.
 * @summary Selects the class emitted by {@link sectionTheme} `padding`; `blank` drops all padding.
 * @typeDef SectionPadding
 * @memberOf module:lib/components/section/theme
 */
export type SectionPadding = 'blank' | 'small' | 'default' | 'large';

/**
 * @description Class slots consumed by the section markup.
 * @property {string} root - Block surface that takes the full width of its parent.
 * @property {string} outline - Outer border, applied when `outline` (or `framed`) is on.
 * @property {string} rounded - Rounded corners, applied when `rounded` (or `framed`) is on.
 * @property {Function} padding - Padding class for a {@link SectionPadding} scale.
 * @property {string} layout - Class forwarded to the layout rows: row spacing and removal of the
 * ported grid's form-oriented column bottom margin.
 * @property {string} centered - Vertical centering of the columns, applied when `centered` is on.
 * @property {string} match - Match heigth of childs
 * @property {string} flex - Flex mode row corrections, applied only when the section renders in
 * `flexMode`: auto widths for the flex-width columns and removal of the card title bottom margin
 * so the title and its inline buttons share one baseline.
 * @interface ISectionTheme
 * @memberOf module:lib/components/section/theme
 */
export interface ISectionTheme {
  readonly root: string;
  readonly outline: string;
  readonly rounded: string;
  readonly padding: (padding: SectionPadding) => string;
  readonly layout: string;
  readonly centered: string;
  readonly match: string;
  readonly flex: string;
}

/**
 * @description Theme classes for the section component.
 * @type {ISectionTheme}
 * @const sectionTheme
 * @memberOf module:lib/components/section/theme
 */
export const sectionTheme = {
  root: 'dcf-section block w-full',
  outline: 'border border-gray-200 dark:border-gray-700',
  rounded: 'rounded-md',
  padding: (padding: SectionPadding): string => {
    switch (padding) {
      case 'blank':
        return '';
      case 'small':
        return 'p-2';
      case 'large':
        return 'p-6';
      default:
        return 'p-3';
    }
  },
  // Row gap between wrapped columns of the section's own grid; the small gap preset already gives
  // the gutter and the 12px between consecutive row grids (grid.scss).
  layout: 'gap-y-3',
  centered: 'dcf-flex dcf-flex-midlle items-center',
  match: 'dcf-grid-match-item',
  flex: '[&>[class*=dcf-width-auto]]:w-auto! [&>ngx-decaf-col:not(:only-child)>ngx-decaf-renderer>ngx-decaf-card-title>*]:mb-0!',
} as const satisfies ISectionTheme;

/**
 * @description React counterpart of the flex-mode card-title margin reset.
 * @summary Angular matches `ngx-decaf-col > ngx-decaf-renderer > ngx-decaf-card-title > *`; React
 * renders the column directly around the card title heading, so the equivalent selector targets
 * a non-only column child heading. Kept beside {@link sectionTheme} so the Angular-derived class
 * strings stay byte-identical to the reference.
 * @const sectionFlexReact
 * @type {string}
 * @memberOf module:lib/components/section/theme
 */
export const sectionFlexReact = '[&>:not(:only-child)>[role=heading]]:mb-0!';
