/**
 * @module lib/engine/decorators
 * @description Decaf service and repository resolvers and model-loader type guard.
 * @summary Resolves Decaf services or repositories from the framework registries for use
 * inside React classes and hooks. React has no DI tree; these plain functions work over
 * decaf's synchronous registries. Exports `injectService`, `injectRepository` and
 * `isModelLoader`.
 */
import {
  Repository as CoreRepository,
  Service as CoreService,
  ModelService,
} from "@decaf-ts/core";
import { InternalError } from "@decaf-ts/db-decorators";
import { Constructor } from "@decaf-ts/decoration";
import { Model } from "@decaf-ts/decorator-validation";
import type { DecafRepository, ModelLoader } from "./types.js";

/**
 * @description Checks whether a value is a Decaf model constructor.
 * @param {unknown} value - Value to inspect.
 * @returns {boolean} Whether `value` is a constructor whose prototype extends `Model`.
 * @function isModelConstructor
 * @private
 */
function isModelConstructor(value: unknown): value is Constructor<unknown> {
  return typeof value === "function" && value.prototype instanceof Model;
}

/**
 * @description Checks whether a value is a lazy model loader.
 * @summary A loader is a function without a `prototype`; `ModelLoader` returns a promise for a model constructor.
 * @param {unknown} model - Candidate model source.
 * @returns {boolean} Whether `model` is a lazy model loader.
 * @function isModelLoader
 * @memberOf module:for-react
 */
export function isModelLoader(model: unknown): model is ModelLoader {
  return typeof model === "function" && !("prototype" in model);
}

/**
 * @description Resolves a decaf {@link CoreService} or {@link ModelService}.
 * @summary React analogue of the reference property initializers: resolves from decaf's
 * `Injectables` registry rather than a framework DI tree.
 *
 * - `injectService(SomeModel)` returns the `ModelService<SomeModel>` singleton via {@link ModelService.forModel}.
 * - `injectService(SomeServiceClass)` or `injectService('alias')` returns the matching decaf
 *   {@link CoreService} via {@link CoreService.get}.
 *
 * @param {string | Constructor} key - Model constructor (resolves a `ModelService`), service constructor, or registry alias.
 * @returns {ModelService | CoreService} The model service for a model constructor, or the registered service for a service constructor or alias.
 * @throws {InternalError} When `key` is nullish.
 * @function injectService
 * @example
 * ```typescript
 * class ProductComponent {
 *   private modelService = injectService(Product);
 *   private authService = injectService(AuthService);
 *   private aliasService = injectService('auth');
 * }
 * ```
 * @memberOf module:for-react
 */
export function injectService<M extends Model>(model: Constructor<M>): ModelService<M>;
export function injectService<S extends CoreService>(service: Constructor<S>): S;
export function injectService<S extends CoreService>(alias: string): S;
export function injectService(key: string | Constructor<unknown>): unknown {
  if (key == null)
    throw new InternalError(
      "injectService() requires a model class, service class, or alias string"
    );
  if (typeof key === "string") return CoreService.get(key);
  if (isModelConstructor(key))
    return ModelService.forModel(key as Constructor<Model>);
  return CoreService.get(key);
}

/**
 * @description Resolves a decaf {@link CoreRepository} for a Model.
 * @summary React analogue of the reference property initializers: resolves via
 * {@link CoreRepository.forModel} from decaf's registry rather than a framework DI tree.
 *
 * @template M extends Model
 * @param {Constructor<M>} model - Model class to resolve a repository for.
 * @param {string} [flavour] - Optional adapter flavour or alias forwarded to {@link CoreRepository.forModel}.
 * @returns {DecafRepository<M>} The repository resolved for `model` and `flavour`.
 * @throws {InternalError} When `model` is nullish.
 * @function injectRepository
 * @example
 * ```typescript
 * class ProductComponent {
 *   private repo = injectRepository(Product);
 *   private pgRepo = injectRepository(Product, 'postgres');
 * }
 * ```
 * @memberOf module:for-react
 */
export function injectRepository<M extends Model>(
  model: Constructor<M>,
  flavour?: string
): DecafRepository<M> {
  if (model == null)
    throw new InternalError("injectRepository() requires a model class");
  return CoreRepository.forModel(model, flavour) as DecafRepository<M>;
}
