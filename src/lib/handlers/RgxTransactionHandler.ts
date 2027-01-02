/**
 * @module lib/handlers/RgxTransactionHandler
 * @description Read and transaction pipeline for model components.
 * @summary Resolves direct and wrapper reads, transaction context and operation; runs before,
 * persistence and after steps; and finishes submit outcomes. An application may register a
 * subclass with {@link provideDecafModelTransactionHandler}; a per-hook input instance takes
 * precedence, then the registered class, then this default handler. Reads, hook execution, model
 * construction, context resolution and finalization are overridable.
 */
import {
  CrudOperations,
  OperationKeys,
  PrimaryKeyType,
} from "@decaf-ts/db-decorators";
import { DecorationKeys, Metadata } from "@decaf-ts/decoration";
import { Model } from "@decaf-ts/decorator-validation";
import { UIKeys, type UIFunctionLike } from "@decaf-ts/ui-decorators";
import { getLogger, getModelAndRepository, parsePkValue } from "../engine/helpers.js";
import { ErrorCodesTranslationKeys } from "../engine/constants.js";
import type { IRgxNode } from "../engine/interfaces.js";
import type {
  DecafRepository,
  DecafRepositoryAdapter,
  KeyValue,
} from "../engine/types.js";
import {
  defaultRouterService,
  RgxRouterService,
} from "../services/RgxRouterService.js";
import {
  defaultTranslateService,
  RgxTranslateService,
} from "../services/RgxTranslateService.js";
import { getRgxToast, type RgxToast } from "../utils/RgxToast.js";
import { RgxEventHandler } from "./RgxEventHandler.js";
import type {
  CrudEvent,
  IDcfResolvedTransactionContext,
  IDcfResolvedWrapperRepository,
  IDcfTransactionContext,
  IDcfTransactionFinishContext,
  IModelComponentSubmitEvent,
  TransactionResponse,
} from "./types.js";

/**
 * @description Injectable services accepted by {@link RgxTransactionHandler}.
 * @summary Lets callers replace the router, translation and toast services the handler uses
 * for navigation, messages and feedback; omitted services fall back to the shared singletons.
 * @interface IRgxTransactionHandlerOptions
 * @memberOf module:for-react
 */
export interface IRgxTransactionHandlerOptions {
  /** @description Router used for `backToLastPage()` redirects. */
  router?: RgxRouterService;
  /** @description Translation service used for outcome messages. */
  translate?: RgxTranslateService;
  /** @description Toast service used for user feedback. */
  toast?: Pick<RgxToast, "success" | "error">;
}

function nodeProp<T>(node: IRgxNode, key: string): T | undefined {
  return (node.props as KeyValue)?.[key] as T | undefined;
}

function isModalChildEvent<M extends Model>(event: unknown, ctx: IDcfTransactionContext<M>): boolean {
  const flag = (event as KeyValue | undefined)?.["isModalChild"];
  return !!(
    flag ||
    ctx.isModalChild ||
    nodeProp<boolean>(ctx.instance, "isModalChild")
  );
}

function isNotificationEnabled<M extends Model>(ctx: IDcfTransactionContext<M>): boolean {
  if (ctx.notification !== undefined) return ctx.notification !== false;
  return nodeProp<boolean>(ctx.instance, "notification") !== false;
}

/**
 * @description Default handler for the complete model submit pipeline.
 * @summary Override {@link RgxTransactionHandler.read} to own direct or wrapper reads,
 * {@link RgxTransactionHandler.getTransactionContext} to choose repository and payload,
 * `transactionBegin`/`transactionEnd`/`buildTransactionModel` for transaction hooks and model
 * construction, or {@link RgxTransactionHandler.finish} to shape feedback and outcomes.
 * @class RgxTransactionHandler
 * @extends {RgxEventHandler}
 * @template M - Model type the pipeline persists.
 * @param {IRgxNode} host - Node handle hosting this handler instance.
 * @param {IRgxTransactionHandlerOptions} [options={}] - Optional service overrides.
 * @memberOf module:for-react
 */
export class RgxTransactionHandler<M extends Model> extends RgxEventHandler<
  DecafRepositoryAdapter,
  M
> {
  readonly router: RgxRouterService;
  readonly translations: RgxTranslateService;
  readonly toast: Pick<RgxToast, "success" | "error">;

  /**
   * @description Creates a transaction handler bound to a node handle.
   * @param {IRgxNode} host - Node handle hosting this handler.
   * @param {IRgxTransactionHandlerOptions} [options={}] - Service overrides.
   */
  constructor(
    protected readonly host: IRgxNode,
    options: IRgxTransactionHandlerOptions = {}
  ) {
    super();
    this.router = options.router ?? defaultRouterService;
    this.translations = options.translate ?? defaultTranslateService;
    this.toast = options.toast ?? getRgxToast();
  }

  /**
   * @description Runs and finalizes a complete submit.
   * @summary Resolves repository and payload (including asynchronous overrides), selects the
   * operation, merges event hooks over context hooks, runs transaction steps and persistence,
   * then delegates outcomes and feedback to {@link RgxTransactionHandler.finish}.
   * @param {CrudEvent<M>} event - Submit event and payload.
   * @param {boolean} redirect - Whether a successful submission should navigate back.
   * @param {IDcfTransactionContext<M>} ctx - Node handle state and optional repository override.
   * @return {Promise<IModelComponentSubmitEvent<M>>} Completed submit outcome.
   */
  override async process(
    event: CrudEvent<M>,
    redirect: boolean,
    ctx: IDcfTransactionContext<M>
  ): Promise<IModelComponentSubmitEvent<M>> {
    let resolved: IDcfResolvedTransactionContext<M> | undefined;
    let resolvedEvent = event;
    let operation: CrudOperations | undefined;
    let result: M | M[] | null = null;
    let error: unknown;
    let failed = false;

    try {
      resolved = await this.getTransactionContext(event, ctx);
      if (resolved.data !== event.data)
        resolvedEvent = { ...event, data: resolved.data as M };
      operation = (resolvedEvent.role ||
        ctx.operation ||
        OperationKeys.READ) as CrudOperations;
      const transactionContext = {
        ...ctx,
        handlers: {
          ...ctx.handlers,
          ...((event.handlers ?? {}) as Record<string, UIFunctionLike>),
        },
      };
      result = await this.runTransaction(
        resolved,
        operation,
        transactionContext
      );
    } catch (caught: unknown) {
      error = caught;
      failed = true;
    }

    return this.finish({
      event: resolvedEvent,
      redirect,
      ctx,
      repository: resolved?.repository,
      operation,
      result,
      error,
      failed,
    });
  }

  /**
   * @description Resolves the repository and payload for a submit.
   * @summary Uses the repository captured by the context, then the first repository-backed
   * property for layout-wrapper models.
   * @param {CrudEvent<M>} event - Submit event and payload.
   * @param {IDcfTransactionContext<M>} ctx - Node handle state and optional repository override.
   * @return {IDcfResolvedTransactionContext<M> | Promise<IDcfResolvedTransactionContext<M>>}
   * Repository and transaction payload.
   * @throws {Error} When no repository resolves for the model.
   */
  getTransactionContext(
    event: CrudEvent<M>,
    ctx: IDcfTransactionContext<M>
  ):
    | IDcfResolvedTransactionContext<M>
    | Promise<IDcfResolvedTransactionContext<M>> {
    const directRepository = ctx.repository;
    if (directRepository)
      return {
        repository: directRepository as DecafRepository<M>,
        data: event.data as M,
      };

    const wrapper = this.getWrapperRepository(ctx);
    if (wrapper) {
      const eventData = (event.data as KeyValue) || {};
      return {
        repository: wrapper.repository as DecafRepository<M>,
        data: (eventData[wrapper.property] ?? eventData) as KeyValue,
      };
    }
    throw new Error(`No repository resolved for model ${ctx.modelName}`);
  }

  /**
   * @description Finds the first repository-backed property of a wrapper model.
   * @summary Reads reflected property types and falls back to the `@uichild` child name when
   * production metadata omits `design:type`.
   * @param {IDcfTransactionContext<M>} ctx - Captured model identity and caller state.
   * @return {IDcfResolvedWrapperRepository | undefined} First child repository context, if found.
   */
  protected getWrapperRepository(
    ctx: IDcfTransactionContext<M>
  ): IDcfResolvedWrapperRepository | undefined {
    const constructor = ctx.modelName ? Model.get(ctx.modelName) : undefined;
    if (!constructor) return undefined;
    const properties = (Metadata.properties(constructor) as string[]) ?? [];
    for (const property of properties) {
      let type = Metadata.type(constructor, property)?.name;
      if (!type) {
        const childKey = Metadata.key(
          UIKeys.REFLECT,
          DecorationKeys.PROPERTIES,
          property,
          UIKeys.CHILD
        );
        const child = (Metadata.get(constructor.prototype, childKey) ??
          Metadata.get(constructor, childKey)) as
          | { props?: { name?: string } }
          | undefined;
        type = child?.props?.name;
      }
      const context = (type && getModelAndRepository(type)) || getModelAndRepository(property);
      if (context?.repository) {
        return {
          property,
          repository: context.repository as DecafRepository<Model>,
          pk: String(context.pk),
          pkType: context.pkType || "",
        };
      }
    }
    return undefined;
  }

  /**
   * @description Reads a model directly or through a layout-wrapper property.
   * @summary Resolves the repository from the captured context, coerces the requested key, runs
   * the READ after-hook and rebuilds wrapper models with the loaded child. Read failures are
   * logged and returned as `undefined`.
   * @param {PrimaryKeyType} uid - Primary key of the requested record.
   * @param {IDcfTransactionContext<M>} ctx - Node handle state and optional repository.
   * @return {Promise<M | undefined>} Read model or wrapper, or undefined when absent or failed.
   */
  async read(uid: PrimaryKeyType, ctx: IDcfTransactionContext<M>): Promise<M | undefined> {
    const repository = ctx.repository;
    const wrapper = repository ? undefined : this.getWrapperRepository(ctx);
    const targetRepository = repository || wrapper?.repository;
    if (!targetRepository) return undefined;
    const pk = wrapper?.pk || ctx.pk || (Model.pk(targetRepository.class) as string);
    const pkType =
      wrapper?.pkType ||
      ctx.pkType ||
      Metadata.type(targetRepository.class, pk)?.name ||
      "";
    try {
      if (!nodeProp<string>(ctx.instance, "pk")) {
        if (wrapper) {
          ctx.instance.setInput("pk", wrapper.pk);
          ctx.instance.setInput("pkType", wrapper.pkType || "");
        } else {
          ctx.instance.setInput("pk", Model.pk(targetRepository.class) as string);
        }
      }
      const record = await targetRepository.read(parsePkValue(uid, pkType));
      if (!record) return undefined;
      if (wrapper) {
        const child = Model.build(
          record as unknown as KeyValue,
          targetRepository.class.name
        ) as Model;
        const afterRead = await this.transactionEnd(
          child as unknown as M,
          targetRepository as DecafRepository<M>,
          OperationKeys.READ,
          ctx
        );
        return Model.build(
          { [wrapper.property]: afterRead ?? child } as KeyValue,
          ctx.modelName
        ) as M;
      }
      const afterRead = await this.transactionEnd(
        record as M,
        targetRepository as DecafRepository<M>,
        OperationKeys.READ,
        ctx
      );
      return (afterRead ?? record) as M;
    } catch (error: unknown) {
      getLogger(ctx.instance)
        .for(this.read)
        .info(
          `Error getting model instance with id ${uid}: ${(error as Error).message}`
        );
      return undefined;
    }
  }

  /**
   * @description Shapes the submit outcome and performs feedback.
   * @summary Owns success/abort/error results, modelId updates, optional redirect, translated
   * messages, logging, notifications and modal-child completion through `listenEvent`.
   * @param {IDcfTransactionFinishContext<M>} outcome - Transaction result and submit context.
   * @return {Promise<IModelComponentSubmitEvent<M>>} Final submit event.
   */
  async finish(
    outcome: IDcfTransactionFinishContext<M>
  ): Promise<IModelComponentSubmitEvent<M>> {
    const { event, redirect, ctx, repository, operation, result } = outcome;
    const instance = ctx.instance;
    const modal = isModalChildEvent(event, ctx);
    if (!outcome.failed && !result) {
      const aborted = {
        ...event,
        success: false,
        aborted: true,
        model: null,
        message: "Operation aborted by before hook",
      };
      if (modal) instance.emit("listenEvent", { ...aborted, data: undefined });
      return aborted;
    }

    let success = false;
    let message = "";
    try {
      if (outcome.failed) throw outcome.error;
      if (!repository || !operation)
        throw new Error(
          `No repository resolved for model ${ctx.modelName || nodeProp<string>(instance, "modelName") || ""}`
        );
      success = !!result;
      if (success) {
        const modelResult = result as KeyValue;
        const pkName =
          (nodeProp<string>(instance, "pk") as string) ||
          ctx.pk ||
          (Model.pk(repository.class) as string);
        if (modelResult[pkName])
          instance.setInput("modelId", modelResult[pkName] as PrimaryKeyType);
      }
      const pk = Model.pk(repository.class) as keyof M;
      message = (await this.translations.translate(
        `operations.${operation}.${success ? "success" : "error"}`,
        {
          "0": repository.class.name || (pk as string),
          "1": nodeProp<PrimaryKeyType>(instance, "modelId") || "",
        }
      )) as string;
    } catch (error: unknown) {
      getLogger(instance)
        .for(this.finish)
        .error(
          `Error during ${operation} operation: ${error instanceof Error ? error.message : String(error)}`
        );
      const code = (error as KeyValue | null)?.["code"];
      if (code) {
        message = "errors.generic";
        if (
          Object.keys(ErrorCodesTranslationKeys).includes(`${code}`)
        ) {
          message = ErrorCodesTranslationKeys[`${code}`];
        }
      } else {
        message = error instanceof Error ? error.message : String(error);
      }
      success = false;
    }

    if (isNotificationEnabled(ctx)) {
      if (success)
        await Promise.resolve(this.toast.success(message)).catch(() => undefined);
      else
        await Promise.resolve(this.toast.error(message)).catch(() => undefined);
    }
    if (success && redirect && !modal) this.router.backToLastPage();
    const finalOutcome = {
      ...event,
      success,
      message,
      model: result,
      aborted: false,
    };
    if (modal) {
      instance.emit("listenEvent", {
        ...finalOutcome,
        data: success ? (result ?? undefined) : undefined,
      });
    }
    return finalOutcome;
  }

  /**
   * @description Builds transaction data and runs the operation's before hook.
   * @summary Converts raw payloads to model instances, then invokes the matching captured
   * `before<Operation>` callback with the model, repository and current model identifier. A false
   * result, missing result or hook error vetoes the transaction.
   * @param {KeyValue | M | M[] | undefined} data - Submitted transaction data.
   * @param {DecafRepository<M>} repository - Repository whose model describes the payload.
   * @param {CrudOperations} operation - Operation being prepared.
   * @param {IDcfTransactionContext<M>} ctx - Captured state and merged handlers.
   * @return {Promise<M | M[] | PrimaryKeyType | undefined>} Prepared model or delete key, or undefined when vetoed.
   */
  protected async transactionBegin(
    data: KeyValue | M | M[] | undefined,
    repository: DecafRepository<M>,
    operation: CrudOperations,
    ctx: IDcfTransactionContext<M>
  ): Promise<M | M[] | PrimaryKeyType | undefined> {
    try {
      const hook = `before${operation.charAt(0).toUpperCase() + operation.slice(1)}`;
      const handler = ctx.handlers[hook];
      const model = this.buildTransactionModel(
        (data || {}) as KeyValue,
        repository,
        operation,
        ctx
      );
      if (typeof handler === "function") {
        const result = await handler.bind(ctx.instance)(
          model,
          repository,
          ctx.modelId
        );
        if (result === false) return undefined;
        return result as M;
      }
      return model as M;
    } catch (error: unknown) {
      getLogger(ctx.instance)
        .for(ctx.instance)
        .error((error as Error)?.message || String(error));
      return undefined;
    }
  }

  /**
   * @description Runs the operation's after hook.
   * @summary Invokes the captured `after<Operation>` callback bound to the node handle; its
   * result replaces the persisted model, while false or an error returns undefined.
   * @param {M} model - Model returned by persistence.
   * @param {DecafRepository<M>} repository - Repository that completed the operation.
   * @param {CrudOperations} operation - Completed operation.
   * @param {IDcfTransactionContext<M>} ctx - Captured state and merged handlers.
   * @return {Promise<TransactionResponse<M>>} Transformed model, original model, or undefined on veto/error.
   */
  protected async transactionEnd(
    model: M,
    repository: DecafRepository<M>,
    operation: CrudOperations,
    ctx: IDcfTransactionContext<M>
  ): Promise<TransactionResponse<M>> {
    try {
      const hook = `after${operation.charAt(0).toUpperCase() + operation.slice(1)}`;
      const handler = ctx.handlers[hook];
      if (typeof handler === "function") {
        const result = await handler.bind(ctx.instance)(
          model,
          repository,
          ctx.modelId
        );
        if (result === false) return undefined;
        return result as M;
      }
      return model;
    } catch (error: unknown) {
      getLogger(ctx.instance)
        .for(ctx.instance)
        .error((error as Error)?.message || String(error));
      return undefined;
    }
  }

  /**
   * @description Builds model data or a primary key for transaction steps.
   * @summary Normalizes READ to DELETE data preparation, recursively builds arrays, uses captured
   * loaded data and identifiers to retain typed keys and relation values, and returns a parsed key
   * for DELETE operations. It writes `modelId` once when the context has no identifier.
   * @param {KeyValue | KeyValue[]} data - Raw model data or data array.
   * @param {DecafRepository<M>} repository - Repository model used for construction.
   * @param {CrudOperations} operation - Operation selected by the transaction pipeline.
   * @param {IDcfTransactionContext<M>} ctx - Captured model data, identifier and key metadata.
   * @return {TransactionResponse<M>} Built model(s), primary key, or undefined.
   */
  protected buildTransactionModel(
    data: KeyValue | KeyValue[],
    repository: DecafRepository<M>,
    operation: CrudOperations,
    ctx: IDcfTransactionContext<M>
  ): TransactionResponse<M> {
    operation = (
      [OperationKeys.READ, OperationKeys.DELETE].includes(
        operation as OperationKeys
      )
        ? OperationKeys.DELETE
        : operation.toLowerCase()
    ) as CrudOperations;

    if (Array.isArray(data)) {
      return data.map((item) =>
        this.buildTransactionModel(item, repository, operation, ctx)
      ) as M[];
    }

    const pk = Model.pk(repository.class) as string;
    const pkType = ctx.pkType || Metadata.type(repository.class, pk)?.name || "";
    const loaded = ctx.current;
    const readPk =
      operation !== OperationKeys.CREATE && loaded && !Array.isArray(loaded)
        ? (loaded as KeyValue)[pk]
        : undefined;
    const modelId = (readPk ?? (ctx.modelId || data[pk])) as PrimaryKeyType;
    if (!ctx.modelId) ctx.instance.setInput("modelId", modelId);
    const uid = parsePkValue(
      (operation === OperationKeys.DELETE ? data[pk] : modelId) as PrimaryKeyType,
      pkType
    );
    if (operation !== OperationKeys.DELETE) {
      const properties = Metadata.properties(repository.class) as string[];
      const selfPk = ctx.pk;
      const relation =
        pk === selfPk
          ? {}
          : properties.includes(selfPk) && !data[selfPk]
            ? { [selfPk]: modelId }
            : {};
      if (!String(data?.[pk] || "").trim().length) data[pk] = undefined;
      return Model.build(
        Object.assign(
          data || {},
          relation,
          modelId && !data[selfPk]
            ? { [selfPk]: pk === selfPk ? uid : modelId }
            : {}
        ),
        repository.class.name
      ) as M;
    }
    return uid;
  }

  /**
   * @description Runs the before, persistence and after steps for one operation.
   * @summary Routes CREATE and UPDATE through their overridable hooks, other operations through
   * the shared hook builders, then persists and applies the matching after hook.
   * @param {IDcfResolvedTransactionContext<M>} context - Repository and payload resolved for the operation.
   * @param {CrudOperations} operation - Operation selected for this transaction.
   * @param {IDcfTransactionContext<M>} ctx - Captured caller state and merged hook registry.
   * @return {Promise<M | M[] | null>} Persisted result, or null when a before hook vetoes.
   */
  protected async runTransaction(
    context: IDcfResolvedTransactionContext<M>,
    operation: CrudOperations,
    ctx: IDcfTransactionContext<M>
  ): Promise<M | M[] | null> {
    const { repository, data } = context;
    const pk = String(Model.pk(repository.class));
    let model: M | M[] | PrimaryKeyType | undefined;
    switch (operation) {
      case OperationKeys.CREATE:
        model = (await this.beforeCreate(data, repository, ctx)) as
          | M
          | M[]
          | undefined;
        break;
      case OperationKeys.UPDATE:
        model = (await this.beforeUpdate(data, repository, ctx)) as
          | M
          | M[]
          | undefined;
        break;
      default:
        model = (await this.transactionBegin(
          data,
          repository,
          operation,
          ctx
        )) as M | M[] | PrimaryKeyType | undefined;
    }
    if (!model) return null;

    let result: M | M[] | null;
    switch (operation) {
      case OperationKeys.CREATE:
        result = await this.create(repository, model as M | M[]);
        break;
      case OperationKeys.UPDATE:
        result = await this.update(repository, model as M | M[], pk, ctx);
        break;
      default:
        result = await this.delete(model as M | M[], repository);
    }

    if (result && !Array.isArray(result)) {
      let transformed: TransactionResponse<M>;
      switch (operation) {
        case OperationKeys.CREATE:
          transformed = (await this.afterCreate(
            result,
            repository,
            ctx
          )) as TransactionResponse<M>;
          break;
        case OperationKeys.UPDATE:
          transformed = (await this.afterUpdate(
            result,
            repository,
            ctx
          )) as TransactionResponse<M>;
          break;
        default:
          transformed = await this.transactionEnd(
            result,
            repository,
            operation,
            ctx
          );
      }
      result = (transformed ?? result) as M;
    }
    return result;
  }

  /**
   * @description Runs the CREATE pre-operation hook and builds transaction data.
   * @param {KeyValue | M | M[] | undefined} data - Submitted CREATE data.
   * @param {DecafRepository<M>} repository - Repository that will persist the model.
   * @param {IDcfTransactionContext<M>} ctx - Captured caller state and hooks.
   * @return {Promise<M | M[] | PrimaryKeyType | undefined>} Prepared data or undefined when vetoed.
   */
  override async beforeCreate(
    data: KeyValue | M | M[] | undefined,
    repository: DecafRepository<M>,
    ctx: IDcfTransactionContext<M>
  ): Promise<M | M[] | PrimaryKeyType | undefined> {
    return this.transactionBegin(data, repository, OperationKeys.CREATE, ctx);
  }

  /**
   * @description Runs the UPDATE pre-operation hook and builds transaction data.
   * @param {KeyValue | M | M[] | undefined} data - Submitted UPDATE data.
   * @param {DecafRepository<M>} repository - Repository that will persist the model.
   * @param {IDcfTransactionContext<M>} ctx - Captured caller state and hooks.
   * @return {Promise<M | M[] | PrimaryKeyType | undefined>} Prepared data or undefined when vetoed.
   */
  override async beforeUpdate(
    data: KeyValue | M | M[] | undefined,
    repository: DecafRepository<M>,
    ctx: IDcfTransactionContext<M>
  ): Promise<M | M[] | PrimaryKeyType | undefined> {
    return this.transactionBegin(data, repository, OperationKeys.UPDATE, ctx);
  }

  /**
   * @description Runs the CREATE post-operation hook.
   * @param {M} model - Persisted model.
   * @param {DecafRepository<M>} repository - Repository that persisted the model.
   * @param {IDcfTransactionContext<M>} ctx - Captured caller state and hooks.
   * @return {Promise<TransactionResponse<M>>} Hook result or original model.
   */
  override async afterCreate(
    model: M,
    repository: DecafRepository<M>,
    ctx: IDcfTransactionContext<M>
  ): Promise<TransactionResponse<M>> {
    return this.transactionEnd(model, repository, OperationKeys.CREATE, ctx);
  }

  /**
   * @description Runs the UPDATE post-operation hook.
   * @param {M} model - Persisted model.
   * @param {DecafRepository<M>} repository - Repository that persisted the model.
   * @param {IDcfTransactionContext<M>} ctx - Captured caller state and hooks.
   * @return {Promise<TransactionResponse<M>>} Hook result or original model.
   */
  override async afterUpdate(
    model: M,
    repository: DecafRepository<M>,
    ctx: IDcfTransactionContext<M>
  ): Promise<TransactionResponse<M>> {
    return this.transactionEnd(model, repository, OperationKeys.UPDATE, ctx);
  }

  /**
   * @description Persists a CREATE through the repository.
   * @summary Single model or bulk, mirroring the create/createAll split.
   * @param {DecafRepository<M>} repository - Repository that persists the model.
   * @param {M | M[]} model - Model or models to create.
   * @return {Promise<M | M[] | null>} Persisted model(s).
   */
  async create(
    repository: DecafRepository<M>,
    model: M | M[]
  ): Promise<M | M[] | null> {
    return (
      ((await (!Array.isArray(model)
        ? repository.create(model as M)
        : repository.createAll(model as M[]))) as M | M[]) ?? null
    );
  }

  /**
   * @description Persists an UPDATE through the repository.
   * @summary Uses a matching record already loaded into the transaction context; otherwise reads
   * to preserve UPDATE-as-upsert behavior for unknown primary keys.
   * @param {DecafRepository<M>} repository - Repository that persists the model.
   * @param {M | M[]} model - Model or models to update.
   * @param {string} pk - Primary-key property name.
   * @param {IDcfTransactionContext<M>} [ctx] - Captured caller state.
   * @return {Promise<M | M[] | null>} Persisted model(s).
   */
  async update(
    repository: DecafRepository<M>,
    model: M | M[],
    pk: string,
    ctx?: IDcfTransactionContext<M>
  ): Promise<M | M[] | null> {
    const models = (!Array.isArray(model) ? [model] : model) as M[];
    let result: M | undefined;
    const wrapper =
      ctx && ctx.modelName !== repository.class.name
        ? this.getWrapperRepository(ctx)
        : undefined;
    const contextCurrent = ctx?.current;
    const cachedCurrent =
      wrapper && contextCurrent && !Array.isArray(contextCurrent)
        ? (contextCurrent as KeyValue)[wrapper.property]
        : contextCurrent;
    const cachedModels = Array.isArray(cachedCurrent)
      ? cachedCurrent
      : cachedCurrent
        ? [cachedCurrent]
        : [];
    for (const m of models) {
      const uid = m[pk as keyof M] as PrimaryKeyType;
      const alreadyLoaded =
        !!uid &&
        cachedModels.some(
          (cached) =>
            typeof cached === "object" &&
            cached !== null &&
            String((cached as KeyValue)[pk]) === String(uid)
        );
      let check: unknown = alreadyLoaded;
      if (!check && uid) {
        try {
          check = await repository.read(uid);
        } catch {
          check = false;
        }
      }
      result = await (check
        ? repository.update(m as M)
        : repository.create(m as M));
    }
    return (result as M) ?? null;
  }

  /**
   * @description Persists a DELETE through the repository.
   * @summary The built transaction model for DELETE is the primary key itself.
   * @param {M | M[]} model - Primary key(s) or models to delete.
   * @param {DecafRepository<M>} repository - Repository that persists the model.
   * @return {Promise<M | M[] | null>} Deleted result.
   */
  override async delete(
    model: M | M[],
    repository: DecafRepository<M>
  ): Promise<M | M[] | null> {
    return (
      ((await (!Array.isArray(model)
        ? repository.delete(model as unknown as PrimaryKeyType)
        : repository.deleteAll(model as M[] as []))) as unknown as M | M[]) ??
      null
    );
  }
}
