/**
 * @module lib/hooks/useRgxModel
 * @description CRUD model hook for Decaf React components.
 * @summary Composes {@link useRgxRepository} with record loading, event routing and transaction
 * handler selection. For READ, UPDATE and DELETE the hook loads the record at the model id through
 * the transaction handler; for CREATE it exposes a new empty instance. Submits build the
 * {@link IDcfTransactionContext} whose `instance` is the node handle and delegate to the selected
 * {@link RgxTransactionHandler}.
 */
import { useCallback, useRef, useState } from "react";
import { Condition, type AttributeOption } from "@decaf-ts/core";
import { OperationKeys, type CrudOperations, type PrimaryKeyType } from "@decaf-ts/db-decorators";
import type { Constructor } from "@decaf-ts/decoration";
import { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { resolveHandler } from "../engine/callback-registry.js";
import { ComponentEventNames } from "../engine/constants.js";
import type { IRgxNode } from "../engine/interfaces.js";
import { RgxRenderNode, RgxRenderSession } from "../engine/render-tree.js";
import type {
  DecafRepository,
  HandlerLike,
  KeyValue,
} from "../engine/types.js";
import {
  getTransactionHandlerClass,
} from "../engine/providers.js";
import { RgxTransactionHandler } from "../handlers/RgxTransactionHandler.js";
import type {
  CrudEvent,
  IDcfTransactionContext,
  IModelComponentSubmitEvent,
} from "../handlers/types.js";
import {
  useRgxRepository,
  type IRgxRepository,
  type IRgxRepositoryOptions,
} from "./useRgxRepository.js";

/**
 * @description Resolves handler declarations into callbacks.
 * @summary Instantiates handler classes through {@link resolveHandler} using their registry
 * key, matching the reference resolution, so class handlers declared with `@uihandlers` or
 * route handlers run like their function counterparts; plain functions pass through unchanged.
 * @param {Record<string, unknown>} [handlers] - Handler declarations keyed by event name.
 * @return {Record<string, UIFunctionLike>} Resolved callbacks keyed by event name.
 */
function resolveHandlerMap(
  handlers?: Record<string, unknown>
): Record<string, UIFunctionLike> {
  const resolved: Record<string, UIFunctionLike> = {};
  for (const [key, value] of Object.entries(handlers ?? {})) {
    if (typeof value !== "function") continue;
    const callback = resolveHandler(key, value as HandlerLike);
    if (typeof callback === "function")
      resolved[key] = callback as UIFunctionLike;
  }
  return resolved;
}

/**
 * @description Options accepted by {@link useRgxModel}.
 * @summary Extends the repository options with the model operation, feedback flag and an
 * optional per-hook transaction handler instance.
 * @interface IRgxModelOptions
 * @template M - Model type handled by the hook.
 * @memberOf module:for-react
 */
export interface IRgxModelOptions<M extends Model>
  extends IRgxRepositoryOptions<M> {
  operation?: CrudOperations | "";
  notification?: boolean;
  transactionHandler?: RgxTransactionHandler<M>;
}

/**
 * @description Result returned by {@link useRgxModel}.
 * @summary Extends the repository hook surface with the error message, operations, refreshing
 * flag, notification flag, selected transaction handler and the model load, event and submit
 * methods.
 * @interface IRgxModel
 * @template M - Model type handled by the hook.
 * @memberOf module:for-react
 */
export interface IRgxModel<M extends Model> extends IRgxRepository<M> {
  errorMessage: string | undefined;
  activeOperation: CrudOperations | "";
  currentOperation: CrudOperations | "";
  refreshing: boolean;
  notification: boolean;
  transactionHandler: RgxTransactionHandler<M>;
  load(uid?: PrimaryKeyType): Promise<M | undefined>;
  refresh(uid?: PrimaryKeyType): Promise<void>;
  handleRead(uid: PrimaryKeyType): Promise<M | undefined>;
  handleEvent(
    evt: unknown,
    repository?: DecafRepository<M>,
    instance?: unknown
  ): Promise<void>;
  submit(
    event: CrudEvent<M>,
    repository?: DecafRepository<M>,
    redirect?: boolean
  ): Promise<IModelComponentSubmitEvent<M>>;
}

/**
 * @description React hook replacing the reference model directive.
 * @summary Owns the loaded record, error message and refreshing state; delegates reads and
 * submits to the transaction handler selected in the order option instance, application
 * provider class, then {@link RgxTransactionHandler}. When no node option is supplied the hook
 * builds a detached node handle whose `listenEvent` output reaches the `onListen` callback.
 * @template M - Model type handled by the hook.
 * @param {IRgxModelOptions<M>} [options={}] - Model and repository options and callbacks.
 * @return {IRgxModel<M>} The model hook surface.
 * @memberOf module:for-react
 */
export function useRgxModel<M extends Model = Model>(
  options: IRgxModelOptions<M> = {}
): IRgxModel<M> {
  type ModelData = M | M[] | KeyValue | KeyValue[] | undefined;
  const repo = useRgxRepository<M>(options);
  const optionsRef = useRef(options);
  optionsRef.current = options;
  const repoRef = useRef(repo);
  repoRef.current = repo;
  const apiRef = useRef<IRgxModel<M>>(undefined as never);

  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined
  );
  const [refreshing, setRefreshing] = useState(false);
  const [activeOperation] = useState<CrudOperations | "">("");
  const [modelState, setModelState] = useState<Model | string | undefined>(
    undefined
  );
  const [dataState, setDataState] = useState<ModelData>(options.data);
  const dataRef = useRef<ModelData>(dataState);

  const detachedRef = useRef<IRgxNode | undefined>(undefined);
  const defaultHandlerRef = useRef<RgxTransactionHandler<M> | undefined>(
    undefined
  );

  const updateData = useCallback((value: ModelData) => {
    dataRef.current = value;
    setDataState(value);
  }, []);

  const getHost = useCallback((): IRgxNode => {
    if (!optionsRef.current.node && !detachedRef.current) {
      const session = new RgxRenderSession((event) => {
        if (event.name === "listenEvent")
          optionsRef.current.onListen?.(event.event);
      });
      detachedRef.current = new RgxRenderNode({
        id: "rgx-model-detached",
        tag: "rgx-model",
        kind: "display",
        session,
        props: {},
      });
    }
    const host = (optionsRef.current.node ?? detachedRef.current) as IRgxNode;
    const target = host as IRgxNode & { submit?: IRgxModel<M>["submit"] };
    if (typeof target.submit !== "function") {
      target.submit = (event, repository, redirect = false) =>
        apiRef.current.submit(event, repository, redirect);
    }
    return host;
  }, []);

  if (!defaultHandlerRef.current) {
    const HandlerClass = (getTransactionHandlerClass() ??
      RgxTransactionHandler) as unknown as Constructor<RgxTransactionHandler<M>>;
    defaultHandlerRef.current = new HandlerClass(getHost());
  }

  const currentOperationValue = useCallback((): CrudOperations | "" => {
    return ((optionsRef.current.operation || activeOperation) ||
      "") as CrudOperations | "";
  }, [activeOperation]);

  const createTransactionContext = useCallback(
    (repository?: DecafRepository<M>): IDcfTransactionContext<M> => {
      const currentRepo = repoRef.current;
      const opts = optionsRef.current;
      const modelSource = currentRepo.model;
      const modelName =
        opts.modelName ||
        currentRepo.modelName ||
        (modelSource instanceof Model
          ? modelSource.constructor.name
          : typeof modelSource === "string"
            ? modelSource
            : "");
      return {
        instance: getHost(),
        repository: repository ?? currentRepo.repository,
        current: dataRef.current ?? currentRepo.data,
        modelId: currentRepo.modelId,
        operation: currentOperationValue(),
        pk: currentRepo.pk,
        pkType: currentRepo.pkType,
        handlers: resolveHandlerMap(opts.handlers),
        modelName,
        notification: opts.notification,
        isModalChild: opts.isModalChild,
        componentName: opts.componentName,
      };
    },
    [currentOperationValue, getHost]
  );

  const selectedHandler = useCallback((): RgxTransactionHandler<M> => {
    return optionsRef.current.transactionHandler ?? defaultHandlerRef.current!;
  }, []);

  const handleRead = useCallback(
    async (uid: PrimaryKeyType): Promise<M | undefined> => {
      return selectedHandler().read(uid, createTransactionContext());
    },
    [createTransactionContext, selectedHandler]
  );

  const load = useCallback(
    async (uid?: PrimaryKeyType): Promise<M | undefined> => {
      setErrorMessage(undefined);
      setRefreshing(true);
      try {
        const operation = currentOperationValue() as CrudOperations;
        if (operation === OperationKeys.CREATE) {
          const repository = repoRef.current.repository;
          return repository
            ? new (repository.class as Constructor<M>)()
            : undefined;
        }
        if (
          ![OperationKeys.READ, OperationKeys.UPDATE, OperationKeys.DELETE].includes(
            operation as OperationKeys
          )
        ) {
          return undefined;
        }
        const id = (uid ?? repoRef.current.modelId) as PrimaryKeyType;
        if (!id || !`${id}`.trim().length) {
          setErrorMessage("errors.not_found");
          return undefined;
        }
        updateData(undefined);
        const record = await handleRead(id);
        if (!record) {
          setErrorMessage("errors.not_found");
          return undefined;
        }
        updateData(record);
        return record;
      } finally {
        setRefreshing(false);
      }
    },
    [currentOperationValue, handleRead, updateData]
  );

  const initialize = useCallback(async (): Promise<void> => {
    const opts = optionsRef.current;
    const repoApi = repoRef.current;
    if (!repoApi.repository) return;
    const filter = opts.filter;
    if (!filter) return;
    const modelId = repoApi.modelId;
    const value = !modelId || !`${modelId}`.trim().length ? null : modelId;
    if (value === null) {
      updateData([]);
      return;
    }
    const results = await repoApi.query(
      (filter as unknown as AttributeOption<M>).eq(
        value as PrimaryKeyType
      ) as unknown as Condition<M>
    );
    updateData(results as unknown as ModelData);
    if (dataRef.current) {
      await apiRef.current.refresh();
    }
  }, [updateData]);

  const refresh = useCallback(
    async (uid?: PrimaryKeyType): Promise<void> => {
      const loaded = await load(uid);
      if (loaded) setModelState(loaded);
    },
    [load]
  );

  const submit = useCallback(
    async (
      event: CrudEvent<M>,
      repository?: DecafRepository<M>,
      redirect: boolean = false
    ): Promise<IModelComponentSubmitEvent<M>> => {
      const handlers = event.handlers
        ? resolveHandlerMap(event.handlers)
        : event.handlers;
      const normalized = handlers
        ? ({ ...event, handlers } as CrudEvent<M>)
        : event;
      return selectedHandler().process(
        normalized,
        redirect,
        createTransactionContext(repository)
      );
    },
    [createTransactionContext, selectedHandler]
  );

  const handleEvent = useCallback(
    async (
      evt: unknown,
      repository?: DecafRepository<M>,
      instance?: unknown
    ): Promise<void> => {
      const raw = evt as CrudEvent<M>;
      const handlers = raw.handlers
        ? resolveHandlerMap(raw.handlers)
        : raw.handlers;
      const handler = raw.handler
        ? ((resolveHandler(raw.name, raw.handler as HandlerLike) ??
            raw.handler) as UIFunctionLike)
        : undefined;
      const event =
        handlers || handler
          ? ({
              ...raw,
              ...(handler ? { handler } : {}),
              ...(handlers ? { handlers } : {}),
            } as CrudEvent<M>)
          : raw;
      const { name, role } = event;
      if (handler && role) {
        const clazz = instance || getHost();
        return (await handler.bind(clazz)(
          event,
          event.data || {},
          clazz,
          role
        )) as void;
      }
      switch (name) {
        case ComponentEventNames.SUBMIT:
          await submit(event, repository, true);
          break;
        default:
          getHost().emit("listenEvent", event);
      }
    },
    [getHost, submit]
  );

  const setModel = useCallback(
    (model?: Model | string): void => {
      setModelState(undefined);
      repoRef.current.setModel(model);
    },
    []
  );

  const currentOperation = currentOperationValue();
  const transactionHandler = options.transactionHandler ?? defaultHandlerRef.current!;
  const api: IRgxModel<M> = {
    ...repo,
    model: modelState ?? repo.model,
    data: dataState,
    errorMessage,
    activeOperation,
    currentOperation,
    refreshing,
    notification: options.notification ?? true,
    transactionHandler,
    setModel,
    initialize,
    load,
    refresh,
    handleRead,
    handleEvent,
    submit,
  };
  apiRef.current = api;
  return api;
}
