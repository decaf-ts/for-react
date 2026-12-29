/**
 * @module lib/handlers/RgxEventHandler
 * @description Event handler base class used by Decaf React components.
 * @summary Defines {@link RgxEventHandler} which standardizes event handling logic and
 * provides logging support for handlers that process custom events emitted by components.
 * The adapter is read from the module registry fed by the providers.
 */
import { InternalError } from "@decaf-ts/db-decorators";
import { Model } from "@decaf-ts/decorator-validation";
import { DecafEventHandler } from "@decaf-ts/ui-decorators";
import type { IRgxNode } from "../engine/interfaces.js";
import { getDbAdapter } from "../engine/providers.js";
import type { DecafRepositoryAdapter, KeyValue } from "../engine/types.js";

/**
 * @description Abstract handler class extending DecafEventHandler for React environments.
 * @summary Integrates the module adapter registry with Decaf event routing.
 * @class RgxEventHandler
 * @extends {DecafEventHandler}
 * @template A - Application database adapter type.
 * @template M - Model type carried by CRUD form events.
 * @memberOf module:for-react
 */
export abstract class RgxEventHandler<
  A extends DecafRepositoryAdapter = DecafRepositoryAdapter,
  M extends Model = Model,
> extends DecafEventHandler {
  /** @description Last transaction payload captured by the handler. */
  _data: Model | KeyValue | KeyValue[] | null = null;

  /**
   * @description The db adapter the application provided, read from the module registry.
   * @throws {InternalError} when no adapter was provided.
   */
  protected get adapter(): A {
    const adapter = getDbAdapter();
    if (!adapter)
      throw new InternalError(
        "No db adapter provided: add provideDecafDbAdapter(...) to the application providers."
      );
    return adapter as A;
  }

  /**
   * @description Logs a render hook call and resolves `undefined`.
   * @param {...unknown[]} args - Hook arguments.
   * @returns {Promise<unknown>} Always `undefined`.
   */
  override async render(...args: unknown[]): Promise<unknown> {
    this.log.for(this.handle).info(`Handle called with args:, ${args}`);
    return undefined;
  }

  /**
   * @description Logs a custom event dispatched through the handler.
   * @param {unknown} event - Event payload.
   * @param {M} [data] - Optional model payload.
   * @param {T} [instance] - Optional node handle.
   * @param {...unknown[]} args - Extra arguments.
   * @returns {Promise<void>} Resolves after logging.
   */
  override async handle<T extends IRgxNode>(
    event: unknown,
    data?: M,
    instance?: T,
    ...args: unknown[]
  ): Promise<void> {
    this.log
      .for(this.handle)
      .info(`Handle called with args: ${event}, ${data}, ${instance}, ${args}`);
  }

  /**
   * @description Returns the same handler instance for fluent chaining.
   * @param {...unknown[]} args - Ignored arguments.
   * @returns {RgxEventHandler<A, M>} This handler.
   */
  from(...args: unknown[]): RgxEventHandler<A, M> {
    this.log.for(this.process).info(`Process called with args: ${args}`);
    return this as RgxEventHandler<A, M>;
  }

  /**
   * @description Logs a process call and resolves `undefined`.
   * @param {...unknown[]} args - Process arguments.
   * @returns {Promise<unknown>} Always `undefined`.
   */
  async process(...args: unknown[]): Promise<unknown> {
    this.log.for(this.process).info(`Process called with args: ${args}`);
    return undefined;
  }

  /**
   * @description Logs a delete call and resolves `undefined`.
   * @param {...unknown[]} args - Delete arguments.
   * @returns {Promise<unknown>} Always `undefined`.
   */
  async delete(...args: unknown[]): Promise<unknown> {
    this.log.for(this.delete).info(`Delete called with args: ${args}`);
    return undefined;
  }

  /**
   * @description Logs a batch operation call and resolves `undefined`.
   * @param {...unknown[]} args - Batch arguments.
   * @returns {Promise<unknown>} Always `undefined`.
   */
  async batchOperation(...args: unknown[]): Promise<unknown> {
    this.log
      .for(this.batchOperation)
      .info(`batchOperation called with args: ${args}`);
    return undefined;
  }

  /**
   * @description Logs a beforeCreate hook call and resolves `undefined`.
   * @param {...unknown[]} args - Hook arguments.
   * @returns {Promise<unknown>} Always `undefined`.
   */
  async beforeCreate(...args: unknown[]): Promise<unknown> {
    this.log.for(this.beforeCreate).info(`beforeCreate called with args: ${args}`);
    return undefined;
  }

  /**
   * @description Logs a beforeUpdate hook call and resolves `undefined`.
   * @param {...unknown[]} args - Hook arguments.
   * @returns {Promise<unknown>} Always `undefined`.
   */
  async beforeUpdate(...args: unknown[]): Promise<unknown> {
    this.log.for(this.beforeUpdate).info(`beforeUpdate called with args: ${args}`);
    return undefined;
  }

  /**
   * @description Logs an afterCreate hook call and resolves `undefined`.
   * @param {...unknown[]} args - Hook arguments.
   * @returns {Promise<unknown>} Always `undefined`.
   */
  async afterCreate(...args: unknown[]): Promise<unknown> {
    this.log.for(this.afterCreate).info(`afterCreate called with args: ${args}`);
    return undefined;
  }

  /**
   * @description Logs an afterUpdate hook call and resolves `undefined`.
   * @param {...unknown[]} args - Hook arguments.
   * @returns {Promise<unknown>} Always `undefined`.
   */
  async afterUpdate(...args: unknown[]): Promise<unknown> {
    this.log.for(this.afterUpdate).info(`afterUpdate called with args: ${args}`);
    return undefined;
  }
}
