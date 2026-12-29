/**
 * @module lib/directives/visible-when
 * @description Conditional wrapper evaluating named access rules.
 * @summary Exposes {@link DecafVisibleWhen}, the React counterpart of the for-angular
 * `*visibleWhen` structural directive. The library holds no access logic: the app provides
 * named rules through {@link RgxAccessRulesProvider} (merged by name with the nearest level
 * winning), and the component renders its children only when the resolved rule yields `true`.
 * The context passes data (`requires`), never a function.
 */
import React, { useEffect, useRef, useState } from "react";
import { getLogger } from "../../for-react-common.js";
import { DEFAULT_ACCESS_RULE, useRgxAccessRules } from "./config.js";
import type { IRgxAccessContext } from "./config.js";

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

interface IAsyncDecision {
  deps: unknown[];
  value: boolean | undefined;
}

function sameDeps(left: unknown[], right: unknown[]): boolean {
  return (
    left.length === right.length &&
    left.every((value, index) => Object.is(value, right[index]))
  );
}

/**
 * @description Renders its children only when the resolved access rule allows it.
 * @summary Without a rules provider the children always render. With a provider, the named rule
 * receives `{ requires, operation, route: undefined, data }`; only a boolean or resolved
 * Promise value `=== true` allows the children, otherwise `else` renders when given. Children are
 * never mounted while denied (or pending a Promise); input or rules changes re-evaluate and
 * discard a late-resolved previous Promise; an unknown rule name logs a warning and hides.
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

  const [asyncDecision, setAsyncDecision] = useState<IAsyncDecision>({
    deps,
    value: undefined,
  });
  let currentAsync = asyncDecision;
  if (!sameDeps(asyncDecision.deps, deps)) {
    currentAsync = { deps, value: undefined };
    setAsyncDecision(currentAsync);
  }

  const pendingRef = useRef<Promise<boolean> | null>(null);
  pendingRef.current = null;

  let decision: boolean | undefined;
  if (!rules) {
    decision = true;
  } else {
    const candidate = rules[ruleName];
    if (!candidate) {
      decision = false;
    } else {
      const result = candidate(context);
      if (typeof result === "boolean") {
        decision = result === true;
      } else {
        pendingRef.current = Promise.resolve(result);
        decision = sameDeps(currentAsync.deps, deps) ? currentAsync.value : undefined;
      }
    }
  }
  const pending = pendingRef.current;

  useEffect(() => {
    if (!rules) return;
    const candidate = rules[ruleName];
    if (!candidate) {
      getLogger(DecafVisibleWhen).warn(
        `DecafVisibleWhen: no access rule named '${ruleName}'; element hidden.`
      );
      return;
    }
    if (!pending) return;
    let active = true;
    pending.then(
      (value) => {
        if (active) setAsyncDecision({ deps, value: value === true });
      },
      () => {
        if (active) setAsyncDecision({ deps, value: false });
      }
    );
    return () => {
      active = false;
    };
  }, [rules, ruleName, requires, operation, data]);

  if (!rules) {
    return <>{children}</>;
  }
  if (decision === undefined) {
    return null;
  }
  if (decision) {
    return <>{children}</>;
  }
  return <>{deniedContent ?? null}</>;
}
