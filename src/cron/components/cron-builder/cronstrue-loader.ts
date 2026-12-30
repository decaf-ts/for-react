/**
 * @module cron/components/cron-builder/cronstrue-loader
 * @description Lazy loader and description helpers for the optional `cronstrue/i18n` peer.
 * @summary This module owns the only dynamic `import("cronstrue/i18n")` of the cron entry.
 * The shared in-flight promise is cleared after a rejection so a later description can retry;
 * `describeCronExpressions` loads and describes, `describeCronSync` describes with an already
 * loaded module, and `resolveCronLocale` maps a translation language to a `cronstrue` locale.
 * The named exports delegate to the {@link cronstrueLoader} object so specs can spy on the
 * lazy boundary without touching the component.
 */

/**
 * @description Module shape of the locale-aware `cronstrue/i18n` entry point.
 * @summary Type-only reference used by the builder and the sync description helper.
 * @type CronstrueModule
 * @memberOf module:for-react.cron
 */
export type CronstrueModule = typeof import("cronstrue/i18n");

/** @description Shared in-flight import; cleared after rejection so a later request can retry. */
let cronstruePromise: Promise<CronstrueModule> | undefined;

/**
 * @description Lazy loader boundary of the optional `cronstrue/i18n` peer.
 * @summary Method host for the shared import promise and the description helpers; its methods
 * are spied on in the lazy specs.
 * @const cronstrueLoader
 * @memberOf module:for-react.cron
 */
export const cronstrueLoader = {
  /**
   * @description Resets the shared in-flight/cached module promise.
   * @summary Intended for tests that need to exercise the first-load fallback after a
   * successful load; production code never calls it.
   * @return {void}
   */
  resetCronstrueLoader(): void {
    cronstruePromise = undefined;
  },

  /**
   * @description Resolves the `cronstrue` locale code from a translation language.
   * @summary `pt*` maps to `pt_BR`, `en*` maps to `en` and any other code replaces `-` with
   * `_`. An empty language falls back to `en`.
   * @param {string} language - Active translation language code.
   * @return {string} The `cronstrue` locale code.
   */
  resolveCronLocale(language: string): string {
    const locale = (language || "en").toLowerCase();
    if (locale.startsWith("pt")) return "pt_BR";
    if (locale.startsWith("en")) return "en";
    return locale.replace("-", "_");
  },

  /**
   * @description Describes every `;`-separated expression using an already loaded module.
   * @summary Parses each non-empty expression with 24-hour time and disabled parse
   * exceptions, falling back to the raw expression when one cannot be described; joins the
   * results with `; `.
   * @param {CronstrueModule} module - Loaded `cronstrue/i18n` module.
   * @param {string} cron - Raw cron expression or `;`-separated list.
   * @param {string} locale - Active translation language or resolved `cronstrue` locale.
   * @return {string} The joined human-readable description, or the raw expression on failure.
   */
  describeCronSync(
    module: CronstrueModule,
    cron: string,
    locale: string
  ): string {
    const resolvedLocale = cronstrueLoader.resolveCronLocale(locale);
    return cron
      .split(";")
      .map((expression) => expression.trim())
      .filter(Boolean)
      .map((expression) => {
        try {
          return module.default.toString(expression, {
            locale: resolvedLocale,
            throwExceptionOnParseError: false,
            use24HourTimeFormat: true,
          });
        } catch {
          return expression;
        }
      })
      .join("; ");
  },

  /**
   * @description Imports the locale module.
   * @summary Kept as its own method so tests can exercise import rejection and retry.
   * @return {Promise<CronstrueModule>} The locale module.
   */
  importCronstrue(): Promise<CronstrueModule> {
    return import("cronstrue/i18n");
  },

  /**
   * @description Loads the locale-aware `cronstrue` module on first use.
   * @summary Shares concurrent imports; clears the shared promise after a rejection so a
   * later description can retry.
   * @return {Promise<CronstrueModule>} The loaded locale module.
   */
  loadCronstrue(): Promise<CronstrueModule> {
    if (!cronstruePromise) {
      cronstruePromise = cronstrueLoader
        .importCronstrue()
        .catch((error: unknown) => {
          cronstruePromise = undefined;
          throw error;
        });
    }
    return cronstruePromise;
  },

  /**
   * @description Loads the locale module and describes every `;`-separated expression.
   * @param {string} cron - Raw cron expression or `;`-separated list.
   * @param {string} locale - Active translation language.
   * @return {Promise<string>} The joined human-readable description.
   * @throws {Error} When the optional `cronstrue` peer cannot be imported.
   */
  async describeCronExpressions(
    cron: string,
    locale: string
  ): Promise<string> {
    const module = await cronstrueLoader.loadCronstrue();
    return cronstrueLoader.describeCronSync(module, cron, locale);
  },
};

/**
 * @description Resets the shared in-flight/cached module promise.
 * @summary Delegates to {@link cronstrueLoader.resetCronstrueLoader}.
 * @return {void}
 * @function resetCronstrueLoader
 * @memberOf module:for-react.cron
 */
export function resetCronstrueLoader(): void {
  cronstrueLoader.resetCronstrueLoader();
}

/**
 * @description Resolves the `cronstrue` locale code from a translation language.
 * @param {string} language - Active translation language code.
 * @return {string} The `cronstrue` locale code.
 * @function resolveCronLocale
 * @memberOf module:for-react.cron
 */
export function resolveCronLocale(language: string): string {
  return cronstrueLoader.resolveCronLocale(language);
}

/**
 * @description Describes every `;`-separated expression using an already loaded module.
 * @param {CronstrueModule} module - Loaded `cronstrue/i18n` module.
 * @param {string} cron - Raw cron expression or `;`-separated list.
 * @param {string} locale - Active translation language or resolved `cronstrue` locale.
 * @return {string} The joined human-readable description.
 * @function describeCronSync
 * @memberOf module:for-react.cron
 */
export function describeCronSync(
  module: CronstrueModule,
  cron: string,
  locale: string
): string {
  return cronstrueLoader.describeCronSync(module, cron, locale);
}

/**
 * @description Imports the locale module.
 * @return {Promise<CronstrueModule>} The locale module.
 * @function importCronstrue
 * @memberOf module:for-react.cron
 */
export function importCronstrue(): Promise<CronstrueModule> {
  return cronstrueLoader.importCronstrue();
}

/**
 * @description Loads the locale-aware `cronstrue` module on first use.
 * @return {Promise<CronstrueModule>} The loaded locale module.
 * @function loadCronstrue
 * @memberOf module:for-react.cron
 */
export function loadCronstrue(): Promise<CronstrueModule> {
  return cronstrueLoader.loadCronstrue();
}

/**
 * @description Loads the locale module and describes every `;`-separated expression.
 * @param {string} cron - Raw cron expression or `;`-separated list.
 * @param {string} locale - Active translation language.
 * @return {Promise<string>} The joined human-readable description.
 * @throws {Error} When the optional `cronstrue` peer cannot be imported.
 * @function describeCronExpressions
 * @memberOf module:for-react.cron
 */
export async function describeCronExpressions(
  cron: string,
  locale: string
): Promise<string> {
  return cronstrueLoader.describeCronExpressions(cron, locale);
}
