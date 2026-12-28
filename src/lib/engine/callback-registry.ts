/**
 * @module engine/callback-registry
 * @description Lazy resolution of handler and event declarations into callbacks.
 * @summary Declarations stay untouched while a tree is built: a handler class is instantiated
 * and an event factory is invoked only when its callback is requested (emit, render hook or
 * `handleClick`). Resolution is cached per key.
 */
import {
  isClassConstructor,
  type UIFunctionLike,
} from "@decaf-ts/ui-decorators";
import type { HandlerLike } from "./types.js";

/**
 * @description Declaration map carried by a node's props (`handlers` or `events`).
 * @memberOf module:for-react
 */
export type CallbackDeclarations = Record<string, HandlerLike>;

/**
 * @description Resolver turning one declaration into a callback.
 * @memberOf module:for-react
 */
export type CallbackResolver = (
  key: string,
  value: HandlerLike
) => UIFunctionLike | undefined;

/**
 * @description Resolves a handler declaration.
 * @summary A handler class is instantiated and its member named like the key is used, falling
 * back to `handle`. Plain functions are kept as is. The callback stays unbound; callers bind it
 * to the node when invoking it.
 * @param {string} key - Handler key.
 * @param {HandlerLike} value - Handler declaration.
 * @return {UIFunctionLike | undefined} The resolved callback.
 * @memberOf module:for-react
 */
export function resolveHandler(
  key: string,
  value: HandlerLike
): UIFunctionLike | undefined {
  if (typeof value !== "function") return undefined;
  if (!isClassConstructor<Record<string, UIFunctionLike | undefined>>(value as never)) {
    return value as UIFunctionLike;
  }
  const instance = new (value as new () => Record<string, UIFunctionLike | undefined>)();
  const member = key in instance ? instance[key] : instance["handle"];
  return typeof member === "function" ? member : undefined;
}

/**
 * @description Resolves an event factory declaration.
 * @summary The factory is invoked once. A class result resolves to the member named like the
 * event key; a promise resolving to a class resolves the same way; any other result keeps the
 * original function so inline callbacks later receive the emitted arguments.
 * @param {string} key - Event key.
 * @param {HandlerLike} value - Event factory declaration.
 * @return {UIFunctionLike | undefined} The resolved callback.
 * @memberOf module:for-react
 */
export function resolveEvent(
  key: string,
  value: HandlerLike
): UIFunctionLike | undefined {
  if (typeof value !== "function") return undefined;
  const factory = value as UIFunctionLike;
  const evt = factory();
  if (evt && typeof (evt as { then?: unknown }).then === "function") {
    return async function resolvingEvent(
      this: { session?: { destroyed?: boolean } } | undefined,
      ...args: unknown[]
    ): Promise<unknown> {
      const resolved = await evt;
      if (this?.session?.destroyed) return undefined;
      if (isClassConstructor<Record<string, UIFunctionLike | undefined>>(resolved as never)) {
        return new (resolved as new () => Record<string, UIFunctionLike | undefined>)()[key]?.apply(this, args);
      }
      return (
        (typeof resolved === "function" ? resolved : factory) as UIFunctionLike
      ).apply(this, args);
    };
  }
  if (isClassConstructor<Record<string, UIFunctionLike | undefined>>(evt as never)) {
    return new (evt as new () => Record<string, UIFunctionLike | undefined>)()[key];
  }
  return factory;
}

/**
 * @description Registry of handler or event declarations with lazy, cached resolution.
 * @summary `keys()` reports declared names without resolving anything, so building a tree has
 * no side effect. `get(name)` resolves only that key; `resolve()` resolves every declaration.
 * @memberOf module:for-react
 */
export class CallbackRegistry {
  private readonly declarations: CallbackDeclarations;
  private readonly resolved = new Map<string, UIFunctionLike | undefined>();

  /**
   * @description Creates a registry over a declaration map.
   * @param {CallbackDeclarations} [declarations] - Raw declarations keyed by handler/event name.
   * @param {CallbackResolver} resolver - Resolver for one declaration.
   */
  constructor(
    declarations: CallbackDeclarations | undefined,
    private readonly resolver: CallbackResolver
  ) {
    const copy: CallbackDeclarations = {};
    if (declarations && typeof declarations === "object") {
      for (const [key, value] of Object.entries(declarations)) {
        if (typeof value === "function") copy[key] = value;
      }
    }
    this.declarations = copy;
  }

  /**
   * @description Lists the declared callback names without resolving them.
   * @return {string[]} Declared names.
   */
  keys(): string[] {
    return Object.keys(this.declarations);
  }

  /**
   * @description Reports whether a declaration exists for a name.
   * @param {string} name - Callback name.
   * @return {boolean} Whether the declaration exists.
   */
  has(name: string): boolean {
    return Object.prototype.hasOwnProperty.call(this.declarations, name);
  }

  /**
   * @description Resolves and returns one callback, caching the result.
   * @param {string} name - Callback name.
   * @return {UIFunctionLike | undefined} The resolved callback.
   */
  get(name: string): UIFunctionLike | undefined {
    if (!this.has(name)) return undefined;
    if (this.resolved.has(name)) return this.resolved.get(name);
    const callback = this.resolver(name, this.declarations[name]);
    this.resolved.set(name, callback);
    return callback;
  }

  /**
   * @description Resolves every declared callback.
   * @return {Record<string, UIFunctionLike>} Resolved callbacks keyed by name.
   */
  resolve(): Record<string, UIFunctionLike> {
    const out: Record<string, UIFunctionLike> = {};
    for (const name of this.keys()) {
      const callback = this.get(name);
      if (typeof callback === "function") out[name] = callback;
    }
    return out;
  }
}
