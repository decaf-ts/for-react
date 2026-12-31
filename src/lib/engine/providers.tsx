import React, { createContext, useContext, useEffect, useMemo } from "react";
import { Adapter } from "@decaf-ts/core";
import { Constructor } from "@decaf-ts/decoration";
import type { Model } from "@decaf-ts/decorator-validation";
import { getOnWindow, getWindowDocument, setOnWindow } from "../utils/helpers.js";
import {
  defaultMediaService,
  RgxMediaService,
  type WindowColorScheme,
} from "../services/RgxMediaService.js";
import { DB_ADAPTER_PROVIDER } from "../for-react-common.js";
import { ReactEngineKeys } from "./constants.js";
import type { DecafRepositoryAdapter, KeyValue } from "./types.js";
import type { RgxTransactionHandler } from "../handlers/RgxTransactionHandler.js";

let registeredAdapter: DecafRepositoryAdapter | undefined;
let registeredFlavour: string | undefined;
let registeredTransactionHandler:
  | Constructor<RgxTransactionHandler<Model>>
  | undefined;

/**
 * @description Registers dynamically provided components with the React engine.
 * @summary Marks the engine as loaded on the window and returns the components
 * unchanged for consumption by the renderer.
 * @param {...T} components - Components to expose to the engine.
 * @returns {T[]} The same components that were provided.
 * @memberOf module:for-react
 */
export function provideDecafDynamicComponents<T>(
  ...components: T[]
): T[] {
  setOnWindow(ReactEngineKeys.LOADED, true);
  return components;
}

/**
 * @description Registers and instantiates a database adapter for the React engine.
 * @summary Constructs the adapter, tolerating an already-registered adapter by
 * reusing the current one, then records the adapter and flavour in the module
 * registry and the window `DB_ADAPTER_PROVIDER` key.
 * @param {Constructor<DbAdapter>} clazz - Adapter constructor to instantiate.
 * @param {KeyValue} [options] - Constructor options passed to the adapter.
 * @param {string} [flavour] - Optional flavour override; defaults to the adapter's own flavour.
 * @returns {DbAdapter} The active adapter instance.
 * @throws {Error} Re-throws any constructor error that is not a duplicate registration.
 * @memberOf module:for-react
 */
export function provideDecafDbAdapter<DbAdapter extends { flavour: string }>(
  clazz: Constructor<DbAdapter>,
  options: KeyValue = {},
  flavour?: string
): DbAdapter {
  let adapter: DbAdapter;
  try {
    adapter = new clazz(options);
  } catch (e: unknown) {
    if (e instanceof Error && /already registered/.test(e.message) && Adapter.current) {
      adapter = Adapter.current as unknown as DbAdapter;
    } else {
      throw e;
    }
  }
  const resolvedFlavour = flavour || adapter.flavour;
  registeredAdapter = adapter as unknown as DecafRepositoryAdapter;
  registeredFlavour = resolvedFlavour;
  setOnWindow(DB_ADAPTER_PROVIDER, resolvedFlavour);
  return adapter;
}

/**
 * @description Reads the database adapter registered through {@link provideDecafDbAdapter}
 * or {@link RgxDbAdapterProvider}.
 * @summary The single accessor handlers and hooks use to reach the provided adapter instead of
 * asking the decaf adapter registry for the current flavour.
 * @returns {DecafRepositoryAdapter | undefined} The registered adapter, or `undefined` when none was provided.
 * @memberOf module:for-react
 */
export function getDbAdapter(): DecafRepositoryAdapter | undefined {
  return registeredAdapter;
}

/**
 * @description Reads the flavour of the registered database adapter.
 * @summary Prefers the flavour registered with the adapter (or provider), falling back to the
 * `DB_ADAPTER_PROVIDER` window key for callers running before registration.
 * @returns {string} The active adapter flavour, or `""` when none is registered.
 * @memberOf module:for-react
 */
export function getDbAdapterFlavour(): string {
  return (
    registeredFlavour ||
    registeredAdapter?.flavour ||
    ((getOnWindow(DB_ADAPTER_PROVIDER) as string) || "")
  );
}

/**
 * @description Registers the application-wide model transaction handler class.
 * @summary The type system requires this class to extend {@link RgxTransactionHandler}. Each
 * model hook constructs it with its node handle as the handler host. Precedence is an explicit
 * `transactionHandler` option, then this class, then the built-in handler. Passing `undefined`
 * clears the registration.
 * @template T - Handler class instantiated per model hook.
 * @param {Constructor<T>} [clazz] - Handler class to register, or `undefined` to clear it.
 * @returns {void}
 * @memberOf module:for-react
 */
export function provideDecafModelTransactionHandler<
  T extends RgxTransactionHandler<Model>,
>(clazz?: Constructor<T>): void {
  registeredTransactionHandler = clazz as
    | Constructor<RgxTransactionHandler<Model>>
    | undefined;
}

/**
 * @description Reads the registered application model transaction handler class.
 * @returns {Constructor<RgxTransactionHandler<Model>> | undefined} The registered class, or
 * `undefined` when none was registered.
 * @memberOf module:for-react
 */
export function getTransactionHandlerClass():
  | Constructor<RgxTransactionHandler<Model>>
  | undefined {
  return registeredTransactionHandler;
}

/**
 * @description Enables dark mode and initializes the active color scheme at application boot.
 * @summary Mirrors the for-angular `provideDecafDarkMode`: marks dark mode as opted in, adds the
 * `has-dark-mode` class to the document element when a document is available, and hydrates the
 * shared {@link defaultMediaService} from storage, the explicit default or the OS preference.
 * @param {WindowColorScheme} [defaultScheme] - Optional fallback scheme when no stored preference exists.
 * @returns {void}
 * @memberOf module:for-react
 */
export function provideDecafDarkMode(defaultScheme?: WindowColorScheme): void {
  RgxMediaService.allowDarkMode();
  const doc = getWindowDocument();
  doc?.documentElement?.classList?.add("has-dark-mode");
  void defaultMediaService.initTheme(defaultScheme);
}

const RgxDbAdapterContext = createContext<{ flavour?: string }>({});

/**
 * @description Props for {@link RgxDbAdapterProvider}.
 * @summary Carries the adapter instance to publish, the flavour to expose to descendant
 * components and the wrapped children.
 * @memberOf module:for-react
 */
export interface RgxDbAdapterProviderProps {
  flavour?: string;
  adapter?: DecafRepositoryAdapter;
  children?: React.ReactNode;
}

/**
 * @description React context provider that publishes the active database adapter.
 * @summary Stores the supplied adapter and flavour in the module registry on mount and
 * exposes the flavour through {@link useDbAdapterFlavour} to descendant components.
 * Clears the registry entries on unmount.
 * @param {RgxDbAdapterProviderProps} props - Provider props.
 * @returns {React.ReactElement} The provider wrapping its children.
 * @memberOf module:for-react
 */
export const RgxDbAdapterProvider: React.FC<RgxDbAdapterProviderProps> = ({
  flavour,
  adapter,
  children,
}) => {
  useEffect(() => {
    if (adapter) registeredAdapter = adapter;
    if (flavour) registeredFlavour = flavour;
    return () => {
      registeredAdapter = undefined;
      registeredFlavour = undefined;
    };
  }, [adapter, flavour]);
  const value = useMemo(() => ({ flavour }), [flavour]);
  return (
    <RgxDbAdapterContext.Provider value={value}>
      {children}
    </RgxDbAdapterContext.Provider>
  );
};

/**
 * @description Reads the database adapter flavour from the surrounding provider.
 * @summary Returns the flavour supplied to the nearest {@link RgxDbAdapterProvider}.
 * @returns {string | undefined} The active adapter flavour, if any.
 * @memberOf module:for-react
 */
export function useDbAdapterFlavour(): string | undefined {
  return useContext(RgxDbAdapterContext).flavour;
}
