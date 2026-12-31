/**
 * @module lib/components/crud-form/field-options-store
 * @description Subscribable field-options registry store of the CRUD form.
 * @summary Creates the store {@link DecafCrudForm} publishes in the render session globals
 * under `fieldOptionsRegistry`; the snapshot is immutable and referentially stable until a
 * write so fields can subscribe through `useSyncExternalStore`.
 */
import type {
  CrudFormFieldOptions,
  RgxFieldOptionsStore,
} from "./types.js";

/**
 * @description Creates a field-options registry store.
 * @summary Keeps an immutable snapshot of `name -> CrudFormFieldOptions`, notifies every
 * subscriber on each write and exposes the `subscribe`/`getSnapshot`/`set`/`reset` contract
 * consumed by the CRUD field through `useSyncExternalStore`.
 * @param {Record<string, CrudFormFieldOptions>} [initial={}] - Initial registry entries.
 * @return {RgxFieldOptionsStore} The new store instance.
 * @function createRgxFieldOptionsStore
 * @memberOf module:lib/components/crud-form/field-options-store
 * @example
 * ```ts
 * const store = createRgxFieldOptionsStore();
 * store.set("category", [{ value: "1", text: "One" }]);
 * store.getSnapshot().category; // [{ value: "1", text: "One" }]
 * ```
 */
export function createRgxFieldOptionsStore(
  initial: Record<string, CrudFormFieldOptions> = {}
): RgxFieldOptionsStore {
  let snapshot: Readonly<Record<string, CrudFormFieldOptions>> = Object.freeze({
    ...initial,
  });
  const listeners = new Set<() => void>();
  const notify = (): void => {
    for (const listener of Array.from(listeners)) listener();
  };
  return {
    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot(): Readonly<Record<string, CrudFormFieldOptions>> {
      return snapshot;
    },
    set(name: string, options: CrudFormFieldOptions): void {
      if (snapshot[name] === options) return;
      snapshot = Object.freeze({ ...snapshot, [name]: options });
      notify();
    },
    replace(options: Record<string, CrudFormFieldOptions>): void {
      snapshot = Object.freeze({ ...options });
      notify();
    },
    reset(): void {
      if (Object.keys(snapshot).length === 0) return;
      snapshot = Object.freeze({});
      notify();
    },
  };
}
