/**
 * @module lib/shared/theme-testing
 * @description Test helper that proves a React component's `theme` override reaches the rendered DOM.
 * @summary Walks every string leaf of the component's base theme map, applies a `theme-probe-slot`
 * sentinel override through the supplied rerender callback and checks the container class lists.
 * Every slot whose default classes are rendered must swap to the sentinel; inactive or duplicate
 * slots are skipped; restoring `undefined` must remove every sentinel class. The module imports
 * neither a test runner nor React so it stays safe in the published build.
 */
import type { ThemeOverride } from "../utils/helpers.js";

/** Sentinel class token written into each leaf override to detect when an override reaches the DOM. */
const THEME_PROBE_SLOT = "theme-probe-slot";

/**
 * @description Target describing the component under test and how to rerender it with a theme override.
 * @summary Carries the component's base theme map, a rerender callback that accepts a partial
 * override (or `undefined` to restore the defaults) and an optional root element to inspect.
 * @template T - Component theme object type.
 * @property {T} theme - Base theme object the component renders without an override.
 * @property {function(ThemeOverride<T> | undefined): void} rerender - Rerenders the component with the
 * given override, or restores the default theme when called with `undefined`.
 * @property {HTMLElement} [container] - Element to inspect; defaults to `document.body`.
 * @interface IThemeOverrideTarget
 * @memberOf module:for-react
 */
export interface IThemeOverrideTarget<T extends object> {
  theme: T;
  rerender: (theme?: ThemeOverride<T>) => void;
  container?: HTMLElement;
}

/**
 * @description Deep-clones a theme map so a leaf override never mutates the base theme.
 * @param {unknown} value - Value to clone.
 * @return {unknown} A cloned value for plain objects and arrays; primitives pass through.
 * @function cloneThemeValue
 */
function cloneThemeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneThemeValue);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, cloneThemeValue(child)])
    );
  }
  return value;
}

/**
 * @description Proves `theme` override rendering for a React component.
 * @summary Asserts the theme has string leaves, wraps each leaf slot in the `theme-probe-slot`
 * sentinel through `rerender` and verifies the inspected container reacts for an active slot;
 * an active slot whose default classes render without the override throws the slot error. Slots
 * whose default classes are not rendered, lack a unique token or share a duplicate default value
 * are skipped. The defaults are restored with `rerender(undefined)`; a remaining sentinel or a
 * run that proves no leaf throws.
 * @template T - Component theme object type.
 * @param {IThemeOverrideTarget<T>} target - Base theme, rerender callback and optional container.
 * @return {void}
 * @throws {Error} When the theme has no string leaf, an active slot's override does not reach the
 * DOM, the restored theme keeps a sentinel, or no leaf was proven.
 * @function expectThemeOverrideRendered
 * @memberOf module:for-react
 */
export function expectThemeOverrideRendered<T extends object>(
  target: IThemeOverrideTarget<T>
): void {
  const defaults = target.theme;
  const rerender = target.rerender;
  const root = target.container ?? document.body;

  const leaves: string[][] = [];
  const walk = (value: unknown, path: string[]): void => {
    if (typeof value === "string") {
      leaves.push(path);
      return;
    }
    if (value && typeof value === "object" && !Array.isArray(value)) {
      for (const [key, child] of Object.entries(value)) walk(child, [...path, key]);
    }
  };
  walk(defaults, []);
  if (leaves.length === 0)
    throw new Error("theme has no string leaves to probe");

  const valueAt = (source: unknown, path: string[]): unknown =>
    path.reduce<unknown>(
      (acc, key) => (acc as Record<string, unknown>)[key],
      source
    );

  const elementTokenSets = (): string[][] => {
    const elements: Element[] = [root, ...Array.from(root.querySelectorAll("*"))];
    return elements.map((element) => Array.from(element.classList).sort());
  };

  const domTokens = (): string[] => {
    const tokens = new Set<string>();
    for (const elementTokens of elementTokenSets()) {
      for (const token of elementTokens) tokens.add(token);
    }
    return Array.from(tokens).sort();
  };

  const initialElements = elementTokenSets();
  const initialTokens = domTokens();
  const leafValues = leaves.map((path) => String(valueAt(defaults, path) ?? ""));
  const duplicateValues = new Set(
    leafValues.filter(
      (value) =>
        value.length > 0 &&
        leafValues.indexOf(value) !== leafValues.lastIndexOf(value)
    )
  );
  const leafTokenSets = leafValues.map(
    (value) => new Set(value.split(/\s+/).filter(Boolean))
  );
  let domProven = 0;

  for (const path of leaves) {
    const defaultVal = String(valueAt(defaults, path) ?? "");
    const pathIndex = leaves.findIndex(
      (candidate) => candidate.join(".") === path.join(".")
    );
    const pathTokens = Array.from(leafTokenSets[pathIndex] ?? []);
    const otherTokenSet = new Set<string>();
    leafTokenSets.forEach((tokens, index) => {
      if (index !== pathIndex)
        tokens.forEach((token) => otherTokenSet.add(token));
    });
    const hasUniqueToken = pathTokens.some(
      (token) => !otherTokenSet.has(token)
    );
    const defaultRenderedOnElement =
      pathTokens.length > 0 &&
      hasUniqueToken &&
      !duplicateValues.has(defaultVal) &&
      initialElements.some((tokens) =>
        pathTokens.every((token) => tokens.includes(token))
      );
    const override = cloneThemeValue(defaults) as Record<string, unknown>;
    let cursor = override;
    path.forEach((key, index) => {
      if (index === path.length - 1) cursor[key] = THEME_PROBE_SLOT;
      else cursor = cursor[key] as Record<string, unknown>;
    });
    rerender(override as ThemeOverride<T>);
    const overriddenTokens = domTokens();
    if (overriddenTokens.some((token) => token.includes(THEME_PROBE_SLOT))) {
      domProven++;
    } else if (defaultRenderedOnElement) {
      throw new Error(
        `slot ${path.join(".")} default classes were rendered but the theme override did not reach the DOM`
      );
    }
  }

  rerender(undefined);
  const restoredTokens = domTokens();
  if (restoredTokens.some((token) => token.includes(THEME_PROBE_SLOT)))
    throw new Error(
      "theme override sentinel remained after restoring the default theme"
    );
  if (initialTokens.length > 0 && restoredTokens.length === 0)
    throw new Error("restored default theme rendered no classes");
  if (domProven === 0)
    throw new Error(
      "no theme override reached the DOM (no theme-probe-slot class was rendered)"
    );
}
