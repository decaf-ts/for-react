import { Metadata, uses, type Constructor } from "@decaf-ts/decoration";
import { Model, Primitives } from "@decaf-ts/decorator-validation";
import type { PrimaryKeyType } from "@decaf-ts/db-decorators";
import { injectRepository } from "./decorators.js";
import { getDbAdapterFlavour as readDbAdapterFlavour } from "./providers.js";
import { DecafRepository } from "./types.js";

/**
 * @description Re-export of the shared decaf logger factory.
 * @summary Exposes {@link getLogger} from the common module so engine helpers
 * can import their logger from a single entry point.
 * @memberOf module:for-react
 */
export { getLogger } from "../for-react-common.js";

/**
 * @description Resolved model and repository bundle produced by the engine.
 * @summary Carries the repository instance, a materialised model instance, the model name and
 * the primary key metadata required to drive CRUD operations.
 * @memberOf module:for-react
 */
export interface IRepositoryModelProps<M extends Model = Model> {
  repository: DecafRepository<M>;
  model: M;
  modelName: string;
  pk: string;
  pkType: string;
}

/**
 * @description Holder that can be populated with resolved model metadata.
 * @summary Passed to {@link getModelAndRepository} so the caller receives the
 * repository, model instance, primary key and names in place. Only keys that
 * already exist on the holder are written.
 * @memberOf module:for-react
 */
export interface RepositoryAware {
  repository?: DecafRepository;
  model?: Model;
  pk?: string;
  modelName?: string;
  pkType?: string;
}

/**
 * @description Reads the currently registered database adapter flavour.
 * @summary Returns the flavour recorded by the adapter registry, falling back to the
 * `DB_ADAPTER_PROVIDER` window key, or an empty string when no adapter is registered.
 * @returns {string} The adapter flavour, or `""` when none is registered.
 * @memberOf module:for-react
 */
export { getDbAdapterFlavour } from "./providers.js";

/**
 * @description Coerces a primary key to its declared primitive type.
 * @summary Converts numeric and bigint metadata types to numbers while preserving other
 * primary-key values.
 * @param {PrimaryKeyType} value - Primary-key value to coerce.
 * @param {string} type - Declared primitive type name.
 * @return {PrimaryKeyType} Coerced primary-key value.
 * @memberOf module:for-react
 */
export function parsePkValue(
  value: PrimaryKeyType,
  type: string
): PrimaryKeyType {
  return [Primitives.NUMBER, Primitives.BIGINT].includes(
    `${type ?? ""}`.toLowerCase() as Primitives
  )
    ? Number(value)
    : value;
}

/**
 * @description Resolves the model constructor, repository and primary key for a
 * model name or instance.
 * @summary Looks up the registered model, resolves its repository through the active
 * adapter flavour, reads the primary key and declared key type and materialises a model
 * instance. When a {@link RepositoryAware} target is supplied, the keys it already
 * declares are populated in place.
 * @param {M | string} model - Model instance or registered model name.
 * @param {RepositoryAware} [target] - Optional holder populated with the resolved repository, model, primary key and names.
 * @returns {IRepositoryModelProps<Model> | undefined} The resolved bundle, or `undefined` when the model cannot be resolved.
 * @memberOf module:for-react
 */
export function getModelAndRepository<M extends Model>(
  model: M | string,
  target?: RepositoryAware
): IRepositoryModelProps<Model> | undefined {
  if (!model) return undefined;
  try {
    const modelName: string =
      typeof model === "string" ? model : (model as Model).constructor.name;
    const constructor = Model.get(
      modelName.charAt(0).toUpperCase() + modelName.slice(1)
    );
    if (!constructor) return undefined;
    const dbAdapterFlavour = readDbAdapterFlavour();
    if (dbAdapterFlavour) uses(dbAdapterFlavour)(constructor);
    const repository = injectRepository(constructor, dbAdapterFlavour);
    const instance = new constructor() as Model;
    const pk = Model.pk(repository.class) as string;
    if (!pk) return undefined;
    let pkType = "string";
    try {
      pkType =
        Metadata.type(repository.class, pk)?.name ??
        (
          Model as unknown as {
            pkProps?: (
              c: Constructor<Model>
            ) => { type?: { name?: string } } | undefined;
          }
        ).pkProps?.(repository.class as Constructor<Model>)?.type?.name ??
        "string";
    } catch {
      pkType = "string";
    }
    if (target) {
      if ("repository" in target)
        target.repository = repository as DecafRepository;
      if ("model" in target) target.model = instance;
      if ("pk" in target) target.pk = pk;
      if ("modelName" in target) target.modelName = modelName;
      if ("pkType" in target) target.pkType = pkType;
    }
    return {
      repository: repository as DecafRepository,
      model: instance,
      modelName,
      pk,
      pkType,
    };
  } catch {
    return undefined;
  }
}
