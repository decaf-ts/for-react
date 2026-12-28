import type React from "react";
import { InternalError } from "@decaf-ts/db-decorators";

/**
 * @description Component kinds the React engine distinguishes at registration.
 * @summary `field` components take part in form state; `display` components only render
 * markup. The kind is declared at registration (POLICY E3).
 * @memberOf module:for-react
 */
export type RgxComponentKind = "field" | "display";

/**
 * @description Registry entry for one registered component.
 * @summary Pairs the tag (the for-angular selector, `ngx-decaf-*`) with its React component
 * and declared kind.
 * @memberOf module:for-react
 */
export interface IRgxComponentEntry {
  tag: string;
  component: React.ComponentType<any>;
  kind: RgxComponentKind;
}

/**
 * @description Options accepted when registering a component through the engine.
 * @summary `kind` defaults to `display`; `override` allows replacing a different component
 * already registered under the same tag.
 * @memberOf module:for-react
 */
export interface IRgxRegisterComponentOptions {
  kind?: RgxComponentKind;
  override?: boolean;
}

/**
 * @description Simple registry that maps component tags to React components.
 * @summary `RgxComponentRegistry` enables the rendering engine to look up components
 * at runtime by tag name. Components should be registered during application boot.
 * The strict engine API (`RgxRenderingEngine.registerComponent`) and the legacy
 * `register` share this map; `register` keeps replacing silently until R16.
 */
export class RgxComponentRegistry {
  private static registry = new Map<string, IRgxComponentEntry>();

  /**
   * @description Registers a component implementation for the provided tag.
   * @summary Legacy registration: silently replaces an existing entry and keeps its kind.
   * @param tag Component tag as defined in the decorator metadata.
   * @param component React component implementation.
   */
  static register<T extends React.ComponentType<any>>(tag: string, component: T): T {
    const existing = this.registry.get(tag);
    this.registry.set(tag, {
      tag,
      component,
      kind: existing?.kind ?? "display",
    });
    return component;
  }

  /**
   * @description Strict registration used by `RgxRenderingEngine.registerComponent`.
   * @summary Refuses a different component under a used tag unless `override` is true.
   * Registering the same component under the same tag is a no-op and never throws.
   * @param {string} tag - Component tag.
   * @param {React.ComponentType<any>} component - React component implementation.
   * @param {IRgxRegisterComponentOptions} [options] - Kind and override flags.
   * @throws {InternalError} When a different component is already registered under the tag.
   */
  static registerStrict(
    tag: string,
    component: React.ComponentType<any>,
    options: IRgxRegisterComponentOptions = {}
  ): void {
    const existing = this.registry.get(tag);
    if (existing) {
      if (existing.component === component) return;
      if (!options.override)
        throw new InternalError(`Component already registered under ${tag}`);
    }
    this.registry.set(tag, {
      tag,
      component,
      kind: options.kind ?? "display",
    });
  }

  /**
   * @description Fetches the component implementation for a tag.
   * @param tag Component tag that was provided to {@link register}.
   */
  static get(tag: string): React.ComponentType<any> | undefined {
    return this.registry.get(tag)?.component;
  }

  /**
   * @description Returns a snapshot of every registered entry.
   * @return {IRgxComponentEntry[]} Copies of the registered entries.
   */
  static entries(): IRgxComponentEntry[] {
    return [...this.registry.values()].map((entry) => ({ ...entry }));
  }

  /**
   * @description Resolves the entry registered under a tag.
   * @param {string} tag - Registered tag.
   * @return {IRgxComponentEntry} A copy of the matching entry.
   * @throws {InternalError} When no component is registered under the tag.
   */
  static entry(tag: string): IRgxComponentEntry {
    const entry = this.registry.get(tag);
    if (!entry) throw new InternalError(`No Component registered under ${tag}`);
    return { ...entry };
  }

  /**
   * @description Resets the registry, mostly used in tests.
   */
  static clear(): void {
    this.registry.clear();
  }
}
