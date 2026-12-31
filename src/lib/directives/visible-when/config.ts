/**
 * @module lib/directives/visible-when/config
 * @description Access rule types, default rule name and the React rules context.
 * @summary Exposes the rule context, rule map, default rule name and the
 * {@link RgxAccessRulesProvider}/{@link useRgxAccessRules} pair merging rules by name through
 * the React context hierarchy.
 */
import React, { createContext, useContext, useMemo } from "react";

/**
 * @description Context handed to each named access rule.
 * @summary `requires` carries the explicit requirement, `operation` the explicit operation,
 * `route` stays in the context for the later route integration and `data` carries free data.
 * @template R - Requirement value type.
 * @interface IRgxAccessContext
 * @memberOf module:lib/directives/visible-when/config
 */
export interface IRgxAccessContext<R = unknown> {
  /** @description Explicit requirement handed to the rule. */
  requires: R | undefined;
  /** @description Optional explicit operation handed to the rule. */
  operation?: string;
  /** @description Route snapshot placeholder reserved for the route integration; `undefined` in this row. */
  route?: unknown;
  /** @description Optional free data handed to the rule. */
  data?: unknown;
}

/**
 * @description Minimal subscription contract of an Observable-like rule result.
 * @summary Matches RxJS `Observable<boolean>` structurally without adding rxjs as a React
 * dependency: `subscribe` receives an observer object and returns a subscription with
 * `unsubscribe` or a teardown function.
 * @template T - Emitted value type.
 * @interface ObservableLike
 * @memberOf module:lib/directives/visible-when/config
 */
export interface ObservableLike<T> {
  /** @description Subscribes to value, error and completion notifications. */
  subscribe(observer: {
    next?: (value: T) => void;
    error?: (error: unknown) => void;
    complete?: () => void;
  }): { unsubscribe(): void } | (() => void) | void;
}

/**
 * @description A synchronous or asynchronous rule that decides whether an element is visible.
 * @summary Returns a boolean, a `Promise<boolean>` or an Observable-like stream of booleans;
 * only values/decisions `=== true` allow the element.
 * @template R - Requirement value type.
 * @typeDef AccessRule
 * @memberOf module:lib/directives/visible-when/config
 */
export type AccessRule<R = unknown> = (
  ctx: IRgxAccessContext<R>
) => boolean | Promise<boolean> | ObservableLike<boolean>;

/**
 * @description Named access rules available to {@link DecafVisibleWhen}.
 * @typeDef AccessRules
 * @memberOf module:lib/directives/visible-when/config
 */
export type AccessRules = Record<string, AccessRule>;

/**
 * @description Default rule key used when the `rule` prop is omitted.
 * @const DEFAULT_ACCESS_RULE
 * @type {string}
 * @memberOf module:lib/directives/visible-when/config
 */
export const DEFAULT_ACCESS_RULE = "default";

/**
 * @description React context holding the merged access rules, or `undefined` without a provider.
 * @const RgxAccessRulesContext
 * @memberOf module:lib/directives/visible-when/config
 */
export const RgxAccessRulesContext = createContext<AccessRules | undefined>(undefined);

/**
 * @description Props accepted by {@link RgxAccessRulesProvider}.
 * @summary Declares the access rules at this level of the React tree.
 * @interface RgxAccessRulesProviderProps
 * @memberOf module:lib/directives/visible-when/config
 */
export interface RgxAccessRulesProviderProps {
  /** @description Rules declared at this level. */
  rules: AccessRules;
  /** @description Content receiving the merged rules. */
  children?: React.ReactNode;
}

/**
 * @description Declares named access rules at the app, route or component level.
 * @summary Merges the parent context rules with the given rules by name, so a nested provider
 * only declares what it adds or overrides; the nearest level wins per key.
 * @param {RgxAccessRulesProviderProps} props - Rules and children.
 * @returns {React.ReactElement} The context provider wrapping the children.
 * @memberOf module:lib/directives/visible-when/config
 */
export function RgxAccessRulesProvider({
  rules,
  children,
}: RgxAccessRulesProviderProps): React.ReactElement {
  const parent = useContext(RgxAccessRulesContext);
  const merged = useMemo<AccessRules>(
    () => ({ ...(parent ?? {}), ...rules }),
    [parent, rules]
  );
  return React.createElement(
    RgxAccessRulesContext.Provider,
    { value: merged },
    children
  );
}

/**
 * @description Returns the merged access rules from the nearest provider.
 * @returns {AccessRules | undefined} The merged rules or `undefined` without a provider.
 * @memberOf module:lib/directives/visible-when/config
 */
export function useRgxAccessRules(): AccessRules | undefined {
  return useContext(RgxAccessRulesContext);
}
