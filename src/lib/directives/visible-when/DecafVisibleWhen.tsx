/**
 * @module lib/directives/visible-when
 * @description Conditional wrapper evaluating named access rules.
 * @summary Exposes {@link DecafVisibleWhen}, the React counterpart of the for-angular
 * `*visibleWhen` structural directive. The library holds no access logic: the app provides
 * named rules through {@link RgxAccessRulesProvider} (merged by name with the nearest level
 * winning), and the component renders its children only when the resolved rule yields `true`.
 * The context passes data (`requires`), never a function.
 */
import React, { useEffect, useMemo, useState } from "react";
import { getLogger } from "../../for-react-common.js";
import { DEFAULT_ACCESS_RULE, useRgxAccessRules } from "./config.js";
import type { AccessRules, IRgxAccessContext, ObservableLike } from "./config.js";

/**
 * @description Public props accepted by {@link DecafVisibleWhen}.
 * @summary Keeps the for-angular `visibleWhen` inputs: the requirement, operation, rule name,
 * free data and the denied branch as the `else` render prop. React values become props and
 * projected content becomes `children`.
 * @memberOf module:for-react
 */
export interface DecafVisibleWhenProps {
  /** @description Requirement handed to the rule as `requires`. */
  requires?: unknown;
  /** @description Operation handed to the rule. */
  operation?: string;
  /** @description Name of the rule to resolve from the access rules; default `default`. */
  rule?: string;
  /** @description Free data handed to the rule as `data`. */
  data?: unknown;
  /** @description Content rendered while the rule denies. */
  else?: React.ReactNode;
  /** @description Content rendered only when the rule allows. */
  children?: React.ReactNode;
}

interface IEvaluation {
  sync: boolean | undefined;
  promise: Promise<boolean> | null;
  observable: ObservableLike<boolean> | null;
}

function isObservableLike(value: unknown): value is ObservableLike<boolean> {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { subscribe?: unknown }).subscribe === "function"
  );
}

interface ISettledDecision {
  deps: unknown[];
  value: boolean;
}

function sameDeps(left: unknown[], right: unknown[]): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => Object.is(value, right[index]))
  );
}

function evaluateRule(
  rules: AccessRules | undefined,
  ruleName: string,
  context: IRgxAccessContext
): IEvaluation {
  if (!rules) return { sync: true, promise: null, observable: null };
  const candidate = rules[ruleName];
  if (!candidate) return { sync: false, promise: null, observable: null };
  const result = candidate(context);
  if (typeof result === "boolean") {
    return { sync: result === true, promise: null, observable: null };
  }
  if (isObservableLike(result)) {
    return { sync: undefined, promise: null, observable: result };
  }
  const promise = Promise.resolve(result);
  // Observe rejections immediately so no created Promise is ever left unhandled, even when
  // the effect never attaches its own handlers (unmount before commit or stale state).
  void promise.then(
    () => undefined,
    () => undefined
  );
  return { sync: undefined, promise, observable: null };
}

/**
 * @description Renders its children only when the resolved access rule allows it.
 * @summary Without a rules provider the children always render. With a provider, the named rule
 * receives `{ requires, operation, route: undefined, data }` once per dependency identity;
 * boolean, Promise and Observable-like results are supported and only `true` allows the
 * children, otherwise `else` renders when given. Children are never mounted while denied (or
 * pending a Promise/Observable); input or rules changes unsubscribe/re-evaluate and discard a
 * late-resolved previous result; an unknown rule name logs a warning and hides.
 * @param {DecafVisibleWhenProps} props - Requirement, rule and branch props.
 * @returns {React.ReactNode} The allowed children, the `else` branch or nothing.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <RgxAccessRulesProvider rules={{ default: ({ requires }) => requires === "items.read" }}>
 *   <DecafVisibleWhen requires="items.read" else={<p>Access denied</p>}>
 *     <ItemList />
 *   </DecafVisibleWhen>
 * </RgxAccessRulesProvider>
 * ```
 */
export function DecafVisibleWhen({
  requires,
  operation,
  rule,
  data,
  else: deniedContent,
  children,
}: DecafVisibleWhenProps): React.ReactElement | null {
  const rules = useRgxAccessRules();
  const ruleName = rule || DEFAULT_ACCESS_RULE;
  const context: IRgxAccessContext = { requires, operation, route: undefined, data };
  const deps: unknown[] = [rules, ruleName, requires, operation, data];

  const evaluation = useMemo<IEvaluation>(
    () => evaluateRule(rules, ruleName, context),
    [rules, ruleName, requires, operation, data]
  );

  const [settled, setSettled] = useState<ISettledDecision | null>(null);

  useEffect(() => {
    if (!rules) return;
    const candidate = rules[ruleName];
    if (!candidate) {
      getLogger(DecafVisibleWhen).warn(
        `DecafVisibleWhen: no access rule named '${ruleName}'; element hidden.`
      );
      return;
    }
    let active = true;
    const currentDeps = [rules, ruleName, requires, operation, data];
    if (evaluation.observable) {
      const subscription = evaluation.observable.subscribe({
        next: (value) => {
          if (active) setSettled({ deps: currentDeps, value: value === true });
        },
        error: () => {
          if (active) setSettled({ deps: currentDeps, value: false });
        },
      });
      return () => {
        active = false;
        if (typeof subscription === "function") {
          subscription();
        } else if (subscription && typeof subscription.unsubscribe === "function") {
          subscription.unsubscribe();
        }
      };
    }
    const promise = evaluation.promise;
    if (!promise) return;
    promise.then(
      (value) => {
        if (active) setSettled({ deps: currentDeps, value: value === true });
      },
      () => {
        if (active) setSettled({ deps: currentDeps, value: false });
      }
    );
    return () => {
      active = false;
    };
  }, [evaluation, rules, ruleName, requires, operation, data]);

  if (!rules) {
    return <>{children}</>;
  }
  const settledValue =
    settled && sameDeps(settled.deps, deps) ? settled.value : undefined;
  const decision = evaluation.sync !== undefined ? evaluation.sync : settledValue;
  if (decision === undefined) {
    return null;
  }
  if (decision) {
    return <>{children}</>;
  }
  return <>{deniedContent ?? null}</>;
}
