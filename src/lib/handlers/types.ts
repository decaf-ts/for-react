/**
 * @module lib/handlers/types
 * @description Contract types shared by the event and transaction handlers.
 * @summary Defines the transaction context carried by {@link RgxTransactionHandler},
 * the resolved repository/payload pair, the finish outcome, the model submit outcome
 * and the CRUD event and response aliases used by the React handler pipeline.
 */
import type { CrudOperations, PrimaryKeyType } from "@decaf-ts/db-decorators";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import type {
  IBaseCustomEvent,
  ICrudFormEvent,
  IRgxNode,
} from "../engine/interfaces.js";
import type { DecafRepository, KeyValue } from "../engine/types.js";

/**
 * @description Runtime context supplied to a model transaction handler.
 * @summary Gives the handler the node handle plus the values needed for reads and
 * transactions, captured when the caller delegates the operation. `operation` supplies
 * the resolved route operation and `modelName` lets wrapper resolution inspect the
 * registered model metadata.
 * @interface IDcfTransactionContext
 * @template M - Model type submitted by the caller.
 * @memberOf module:for-react
 */
export interface IDcfTransactionContext<M extends Model> {
  /** @description Node handle that owns the handler and the state channel. */
  instance: IRgxNode;
  /** @description Optional repository override supplied by the caller. */
  repository?: DecafRepository<M>;
  /** @description Current data value held by the caller. */
  current: M | M[] | KeyValue | KeyValue[] | undefined;
  /** @description Current model identifier. */
  modelId: PrimaryKeyType;
  /** @description Current resolved operation used when a submit event has no explicit role. */
  operation: CrudOperations | "";
  /** @description Current primary-key property name. */
  pk: string;
  /** @description Declared primary-key primitive type. */
  pkType: string;
  /** @description Handler registry captured from the caller. */
  handlers: Record<string, UIFunctionLike>;
  /** @description Registered name of the model, used to inspect wrapper properties. */
  modelName: string;
  /** @description Whether the host is rendered inside a modal. */
  isModalChild?: boolean;
  /** @description Whether toast feedback is enabled; defaults to true. */
  notification?: boolean;
  /** @description Name of the hosting component, when supplied. */
  componentName?: string;
}

/**
 * @description Repository metadata for a wrapper model's first repository-backed property.
 * @summary Identifies the child property and carries its repository and key metadata for both
 * wrapper submits and wrapper reads.
 * @interface IDcfResolvedWrapperRepository
 * @memberOf module:for-react
 */
export interface IDcfResolvedWrapperRepository {
  /** @description Wrapper property containing the repository-backed child model. */
  property: string;
  /** @description Repository that stores the child model. */
  repository: DecafRepository<Model>;
  /** @description Primary-key field of the child model. */
  pk: string;
  /** @description Primitive type of the child model's primary key. */
  pkType: string;
}

/**
 * @description Resolved repository and payload for a transaction.
 * @interface IDcfResolvedTransactionContext
 * @template M - Model type submitted by the caller.
 * @memberOf module:for-react
 */
export interface IDcfResolvedTransactionContext<M extends Model> {
  /** @description Repository selected for this submit. */
  repository: DecafRepository<M>;
  /** @description Payload, optionally narrowed to a child model for wrapper submissions. */
  data: KeyValue | M | M[] | undefined;
}

/**
 * @description Transaction outcome and caller state passed to finalization.
 * @interface IDcfTransactionFinishContext
 * @template M - Model type submitted by the caller.
 * @memberOf module:for-react
 */
export interface IDcfTransactionFinishContext<M extends Model> {
  /** @description Submit event. */
  event: ICrudFormEvent & { data: M };
  /** @description Whether success should navigate back. */
  redirect: boolean;
  /** @description Node handle state and optional repository override. */
  ctx: IDcfTransactionContext<M>;
  /** @description Resolved repository, absent if context resolution failed. */
  repository?: DecafRepository<M>;
  /** @description Selected operation, absent if resolution failed first. */
  operation?: CrudOperations;
  /** @description Persisted model or null for a before-hook abort. */
  result: M | M[] | null;
  /** @description Processing error, when one was thrown. */
  error?: unknown;
  /** @description Whether processing threw, including an undefined thrown value. */
  failed: boolean;
}

/**
 * @description Outcome of a model component submit.
 * @summary Extends the custom event with success, message, abort and model fields.
 * @interface IModelComponentSubmitEvent
 * @template M - Model type submitted by the caller.
 * @memberOf module:for-react
 */
export interface IModelComponentSubmitEvent<M extends Model>
  extends Omit<IBaseCustomEvent, "name"> {
  /** @description Whether the submission completed successfully. */
  success: boolean;
  /** @description Optional user-facing result message. */
  message?: string;
  /** @description Whether the submission was intentionally aborted. */
  aborted?: boolean;
  /** @description Model or models produced by the submission, or `null` when none was produced. */
  model: M | M[] | null;
}

/**
 * @description Custom CRUD event emitted by form components and handlers.
 * @summary Extends the base custom and CRUD form events with the submitted model data and
 * an optional operation role.
 * @template M - Model payload carried by the event.
 * @memberOf module:for-react
 */
export type CrudEvent<M extends Model> = IBaseCustomEvent &
  ICrudFormEvent & { data: M; role?: CrudOperations };

/**
 * @description Result returned by a model transaction.
 * @summary Allows a transaction to return one model, multiple models, a primary key, or no value.
 * @template M - Model type returned by the transaction.
 * @memberOf module:for-react
 */
export type TransactionResponse<M extends Model> =
  | M
  | M[]
  | PrimaryKeyType
  | PrimaryKeyType[]
  | undefined;
