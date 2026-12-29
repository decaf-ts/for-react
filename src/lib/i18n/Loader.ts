/**
 * @module lib/i18n/Loader
 * @description Internationalization loader and locale helpers for the for-react package.
 * @summary Fetches, deep-merges and caches translation catalogs for the library defaults
 * (the for-angular `en` and `pt` JSON catalogs) and every configured application resource,
 * and exposes the locale helpers used to derive translation keys from component names.
 * @link {@link I18nLoader}
 */
import type { I18nResourceConfig } from "../engine/interfaces.js";
import { FunctionLike, KeyValue } from "../engine/types.js";
import { cleanSpaces, getLocaleFromClassName } from "../utils/helpers.js";
import en from "./data/en.json" with { type: "json" };
import pt from "./data/pt.json" with { type: "json" };

const libLanguage: Record<string, KeyValue> = {
  en: en as KeyValue,
  pt: pt as KeyValue,
};

const UNSAFE_KEYS = ["__proto__", "constructor", "prototype"];

/**
 * @description A single translation resource descriptor or a list of them.
 * @summary Normalises the two shapes accepted by {@link I18nLoader} and
 * {@link provideI18nLoader} so callers may pass one config object or many
 * without branching.
 * @memberOf module:for-react
 */
export type I18nResourceConfigType = I18nResourceConfig | I18nResourceConfig[];

/**
 * @description Resolves the locale/context key for a class, instance or name.
 * @summary Delegates to {@link getLocaleFromClassName} so i18n keys can be
 * derived from a component class consistently across the library.
 * @param {FunctionLike | object | string} clazz - Class, instance or name to derive the context from.
 * @param {string} [suffix] - Optional suffix appended to the derived context.
 * @returns {string} The locale context string for the supplied class.
 * @memberOf module:for-react
 */
export function getLocaleContext(
  clazz: FunctionLike | object | string,
  suffix?: string
): string {
  return getLocaleFromClassName(clazz as unknown as KeyValue, suffix);
}

/**
 * @description Builds a dotted translation key from a locale and a phrase.
 * @summary Returns the phrase untouched when no phrase, no locale, or an
 * already-prefixed phrase is supplied; otherwise prefixes the locale and
 * collapses whitespace into dots.
 * @param {string} locale - Locale prefix to prepend to the phrase.
 * @param {string} [phrase] - Human-readable phrase to convert into a key.
 * @returns {string} The locale-prefixed, dot-separated translation key.
 * @memberOf module:for-react
 */
export function getLocaleContextByKey(locale: string, phrase?: string): string {
  if (!phrase) return locale;
  if (!locale || phrase.includes(`${locale}.`)) return phrase;
  const parts = phrase.split(" ");
  return `${locale}.${cleanSpaces(parts.join("."), true)}`;
}

/**
 * @description Convenience factory for an i18n loader configuration token.
 * @summary Wraps one or more resource descriptors and the versioned-suffix
 * flag into the plain object consumed when the translation loader is mounted.
 * @param {I18nResourceConfigType} [resources=[]] - Resource descriptor(s) to load translations from.
 * @param {boolean} [versionedSuffix=false] - When `true`, cache-busts each resource request with a version query.
 * @returns {object} A configuration object with `resources` and `versionedSuffix` fields.
 * @memberOf module:for-react
 */
export function provideI18nLoader(
  resources: I18nResourceConfigType = [],
  versionedSuffix = false
) {
  const arr = Array.isArray(resources) ? resources : [resources];
  return {
    resources: [...arr],
    versionedSuffix,
  };
}

/**
 * @description Recursively merges the source object into the target object.
 * @summary Plain objects are merged key by key at every depth; any other value
 * type (string, number, boolean, null, array) replaces the target value
 * wholesale, so a scalar from the app can override an entire library section.
 * Values already inside `target` are reused — pass a fresh target (e.g. `{}`)
 * when the inputs must not be mutated. Prototype-polluting keys (`__proto__`,
 * `constructor`, `prototype`) are skipped so untrusted payloads cannot alter
 * object prototypes.
 * @param {KeyValue} target - The object to merge into.
 * @param {KeyValue} source - The object to merge from.
 * @returns {KeyValue} The `target` reference with `source` merged in.
 * @memberOf module:for-react
 */
export function recursiveMerge(target: KeyValue, source: KeyValue): KeyValue {
  for (const key of Object.keys(source)) {
    if (UNSAFE_KEYS.includes(key)) continue;
    const sourceValue: unknown = source[key];
    const sourceIsPlainObject =
      sourceValue !== null &&
      typeof sourceValue === "object" &&
      !Array.isArray(sourceValue);
    if (!sourceIsPlainObject) {
      target[key] = sourceValue;
      continue;
    }
    const targetValue: unknown = target[key];
    const targetIsPlainObject =
      targetValue !== null &&
      typeof targetValue === "object" &&
      !Array.isArray(targetValue);
    target[key] = recursiveMerge(
      targetIsPlainObject ? (targetValue as KeyValue) : {},
      sourceValue as KeyValue
    );
  }
  return target;
}

/**
 * @description Fetches, merges and caches translation dictionaries per locale.
 * @summary Loads the library's built-in catalogs plus every configured remote
 * resource for a language, deep-merges them through {@link recursiveMerge}
 * (library catalog first, resources in order, later resources win), and stores
 * the merged result in {@link I18nLoader.cache}. Failed or non-OK requests
 * contribute an empty object rather than throwing, and app overrides never
 * mutate the shared library catalogs.
 * @class I18nLoader
 * @memberOf module:for-react
 */
export class I18nLoader {
  /**
   * @description Global switch for translation lookups.
   * @summary When `false`, {@link getTranslation} skips the library defaults and
   * the translation pipes pass values through unchanged.
   * @memberOf module:for-react
   */
  static enabled = true;

  /**
   * @description In-memory dictionary of merged translations keyed by language.
   * @summary Populated by {@link getTranslation} and read by the translation
   * service when resolving keys.
   * @memberOf module:for-react
   */
  static cache: Record<string, KeyValue> = {};

  /**
   * @description Creates a loader bound to a set of resources.
   * @summary Stores the resources and versioning preference used on every
   * subsequent {@link getTranslation} call.
   * @param {I18nResourceConfig[]} [resources=[]] - Remote translation resources to fetch.
   * @param {boolean} [versionedSuffix=false] - Whether to append a cache-busting version to resource URLs.
   * @memberOf module:for-react
   */
  constructor(
    private resources: I18nResourceConfig[] = [],
    private versionedSuffix = false
  ) {}

  private getSuffix(suffix: string): string {
    if (!this.versionedSuffix) {
      return suffix;
    }
    const today = new Date();
    return `${suffix}?version=${today.getFullYear()}${today.getMonth()}${today.getDay()}`;
  }

  private async fetchResource(url: string): Promise<KeyValue> {
    try {
      const response = await fetch(url);
      if (!response.ok) return {};
      return (await response.json()) as KeyValue;
    } catch {
      return {};
    }
  }

  /**
   * @description Fetches and merges translations for the specified language.
   * @summary Resolves every configured resource path, deep-merges them on top of
   * a fresh copy of the library catalog (later resources win), stores the merged
   * catalog at `I18nLoader.cache[lang]` and returns it.
   * @param {string} lang - Language code to load (for example `"en"`).
   * @returns {Promise<KeyValue>} The merged translation dictionary for the language.
   * @memberOf module:for-react
   */
  async getTranslation(lang: string): Promise<KeyValue> {
    const libKeys: KeyValue = !I18nLoader.enabled
      ? {}
      : libLanguage[lang] || libLanguage["en"] || {};
    const results = await Promise.all(
      this.resources.map((config) =>
        this.fetchResource(
          `${config.prefix}${lang}${this.getSuffix(config.suffix || ".json")}`
        )
      )
    );

    const merged = results.reduce<KeyValue>(
      (acc, resource) => recursiveMerge(acc, resource),
      recursiveMerge({}, libKeys)
    );
    I18nLoader.cache[lang] = merged;
    return merged;
  }
}
