/**
 * @module for-react/i18n/agent-translate-fallback
 * @summary Translation fallback helper for library templates and components
 * that resolve `agent.*` keys (the terminal entry).
 * @description Resolves a translation key through the optional translate
 * service and renders the given fallback string whenever the key is missing
 * (or not yet loaded), so `agent.*` consumers never render a raw key.
 */
import type { RgxTranslateService } from "../services/RgxTranslateService.js";

/**
 * @description Minimal translation service contract used by {@link translateFallback}.
 * @summary Accepts any object exposing the synchronous `instant` lookup, such as
 * {@link RgxTranslateService}.
 * @memberOf module:for-react
 */
export type TranslateFallbackService = Pick<RgxTranslateService, "instant">;

/**
 * @description Resolves a translation key with a mandatory fallback.
 * @summary Usage: `translateFallback('agent.terminal.surface.title', 'Terminal')`.
 * @param {string | undefined} key - Translation key (the `agent.*` subtree); missing, empty or undefined keys render the fallback directly without consulting the service.
 * @param {string} fallback - Text rendered when the key is absent or empty, when no translate service is supplied, or when the key has no translation.
 * @param {TranslateFallbackService} [translate] - Translation service providing `instant(key)`.
 * @returns {string} The translated string, or the fallback.
 * @memberOf module:for-react
 */
export function translateFallback(
  key: string | undefined,
  fallback: string,
  translate?: TranslateFallbackService
): string {
  if (!key) return fallback;
  if (!translate) return fallback;
  const translated = translate.instant(key);
  return translated === key ? fallback : translated;
}
