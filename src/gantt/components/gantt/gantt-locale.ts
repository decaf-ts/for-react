/**
 * @module gantt/components/gantt/gantt-locale
 * @description Resolves the timeline locale from the active application language.
 * @summary Maps supported application language tags onto the bundled dhtmlx locale keys and
 * carries a local Portuguese timeline table (scale labels and tick formats). Unknown tags fall
 * back to English. The module imports nothing from a date library or an Angular-only package.
 */
import type { GanttViewScale } from './theme.js';

/**
 * @description Localized timeline view labels and tick formats.
 * @summary One entry per {@link GanttViewScale}; the label names the scale and `tickFormats`
 * describes the period and unit tick labels.
 * @interface GanttViewLocaleEntry
 * @memberOf module:gantt/components/gantt/gantt-locale
 */
export interface GanttViewLocaleEntry {
  readonly label: string;
  readonly tickFormats: { readonly period?: string; readonly unit?: string };
}

/**
 * @description Localized timeline tables keyed by {@link GanttViewScale}.
 * @memberOf module:gantt/components/gantt/gantt-locale
 */
export type GanttLocaleViews = Record<GanttViewScale, GanttViewLocaleEntry>;

/**
 * @description Resolved timeline locale configuration.
 * @property id - Locale tag used for `Intl` date formatting (for example `en-US`, `pt`).
 * @property dateLocale - Date locale tag used by the host date formatting.
 * @property key - Bundled dhtmlx locale key the renderer receives.
 * @property views - Local table of scale labels and tick formats, when supplied.
 * @interface GanttLocaleConfig
 * @memberOf module:gantt/components/gantt/gantt-locale
 */
export interface GanttLocaleConfig {
  readonly id: string;
  readonly dateLocale: string;
  readonly key: string;
  readonly views?: GanttLocaleViews;
}

/**
 * @description English timeline table.
 * @summary Reference keys used by the local Portuguese table for parity checks.
 * @constant
 * @memberOf module:gantt/components/gantt/gantt-locale
 */
export const GANTT_EN_LOCALE: GanttLocaleConfig = {
  id: 'en-US',
  dateLocale: 'en-US',
  key: 'en',
  views: {
    hour: { label: 'Hourly', tickFormats: { period: 'd MMM', unit: 'HH:mm' } },
    day: { label: 'Daily', tickFormats: { period: 'MMM yyyy', unit: 'd' } },
    week: { label: 'Weekly', tickFormats: { period: 'yyyy', unit: "wo 'week'" } },
    month: { label: 'Monthly', tickFormats: { period: "yyyy 'Q'Q", unit: 'MMM' } },
    quarter: { label: 'Quarterly', tickFormats: { period: 'yyyy', unit: "yyyy 'Q'Q" } },
    year: { label: 'Yearly', tickFormats: { unit: 'yyyy' } },
  },
};

/**
 * @description Portuguese timeline table.
 * @summary Local table replacing a date-library locale dependency; carries every key the
 * English table has.
 * @constant
 * @memberOf module:gantt/components/gantt/gantt-locale
 */
export const GANTT_PT_LOCALE: GanttLocaleConfig = {
  id: 'pt',
  dateLocale: 'pt-BR',
  key: 'pt',
  views: {
    hour: { label: 'Por hora', tickFormats: { period: 'd MMM', unit: 'HH:mm' } },
    day: { label: 'Diário', tickFormats: { period: 'MMM yyyy', unit: 'd' } },
    week: { label: 'Semanal', tickFormats: { period: 'yyyy', unit: "wo 'semana'" } },
    month: { label: 'Mensal', tickFormats: { period: "yyyy 'T'Q", unit: 'MMM' } },
    quarter: { label: 'Trimestral', tickFormats: { period: 'yyyy', unit: "yyyy 'T'Q" } },
    year: { label: 'Anual', tickFormats: { unit: 'yyyy' } },
  },
};

/**
 * @description Resolves an application language tag to the timeline locale configuration.
 * @summary `pt`/`pt-*` resolves to the local Portuguese table, `de`, `ja`, `ru`, `zh`/`zh-Hans`
 * and `zh-Hant`/`zh-TW` resolve to their bundled dhtmlx locale keys, and any other tag falls
 * back to English. Tags are trimmed, `_` normalised to `-` and compared case-insensitively.
 * @param {string} language - Active application language tag.
 * @return {GanttLocaleConfig} The resolved locale id, date locale and renderer locale key.
 * @function resolveGanttLocale
 * @memberOf module:gantt/components/gantt/gantt-locale
 * @example
 * ```ts
 * resolveGanttLocale('pt-BR').key; // 'pt'
 * resolveGanttLocale('ja-JP').key; // 'jp'
 * resolveGanttLocale('xx').key; // 'en'
 * ```
 */
export function resolveGanttLocale(language: string): GanttLocaleConfig {
  const tag = String(language ?? '')
    .trim()
    .replace('_', '-')
    .toLowerCase();
  if (tag === 'pt' || tag.startsWith('pt-')) return GANTT_PT_LOCALE;
  if (tag === 'de' || tag.startsWith('de-')) return { id: 'de-DE', dateLocale: 'de-DE', key: 'de' };
  if (tag === 'ja' || tag.startsWith('ja-')) return { id: 'ja-JP', dateLocale: 'ja-JP', key: 'jp' };
  if (tag === 'ru' || tag.startsWith('ru-')) return { id: 'ru-RU', dateLocale: 'ru-RU', key: 'ru' };
  if (tag === 'zh-tw' || tag === 'zh-hant' || tag.startsWith('zh-hant-')) {
    return { id: 'zh-TW', dateLocale: 'zh-TW', key: 'zh_tw' };
  }
  if (tag === 'zh' || tag === 'zh-cn' || tag === 'zh-hans' || tag.startsWith('zh-hans-')) {
    return { id: 'zh-CN', dateLocale: 'zh-CN', key: 'cn' };
  }
  return GANTT_EN_LOCALE;
}
