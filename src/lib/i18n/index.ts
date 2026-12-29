/**
 * @file I18n barrel.
 * @description Re-exports the translation loader contract, the translate
 * fallback helper and the fake loader used in tests and offline demos.
 * @summary Single import point for i18n loading helpers.
 */
export * from "./Loader.js";
export * from "./FakeLoader.js";
export * from "./agent-translate-fallback.js";
