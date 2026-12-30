/**
 * @module lib/hooks/useRgxRenderable
 * @description Headless renderer hook exposing source selection, context merge, record refresh,
 * host node ownership, event routing and session ownership.
 * @summary Replaces the for-angular renderer directive in React. The hook accepts a decorated
 * model, direct tag or prepared definition, resolves the operation and source precedence,
 * loads READ/UPDATE/DELETE records once per refresh key through {@link useRgxModel}, owns a
 * stable host node for the transaction pipeline and routes normalized session events through
 * {@link useRgxModel.handleEvent} to handlers, submit or `onListen`.
 */
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ComponentType } from "react";
import {
  OperationKeys,
  type CrudOperations,
  type PrimaryKeyType,
} from "@decaf-ts/db-decorators";
import { Model } from "@decaf-ts/decorator-validation";
import { getLogger } from "../for-react-common.js";
import type { RgxFormControl, RgxFormParent } from "../engine/form-controls.js";
import type {
  IRgxNode,
  IRgxNodeEvent,
  IRgxRenderRequest,
  IRgxRenderSession,
} from "../engine/interfaces.js";
import { RgxRenderNode, RgxRenderSession } from "../engine/render-tree.js";
import { RgxComponentRegistry } from "../engine/ComponentRegistry.js";
import { resolveModelComponent } from "../engine/model-resolution.js";
import {
  getRgxRenderingEngine,
  RgxRenderingEngine,
} from "../engine/RgxRenderingEngine.js";
import type { HandlerLike, KeyValue, ReactFieldDefinition } from "../engine/types.js";
import { useRenderTree } from "./useRenderTree.js";
import {
  useRgxModel,
  type IRgxModel,
  type IRgxModelOptions,
} from "./useRgxModel.js";

/**
 * @description Options accepted by {@link useRgxRenderable}.
 * @summary Extends the model hook options with the renderer inputs: direct tag or component
 * type, prepared definition, structural child definitions, context props and globals, parent
 * form, shared parent session, modal-child flag and request identifier.
 * @interface IRgxRenderableOptions
 * @memberOf module:for-react
 */
export interface IRgxRenderableOptions extends IRgxModelOptions<Model> {
  tag?: string | ComponentType;
  definition?: ReactFieldDefinition;
  children?: ReactFieldDefinition[];
  props?: KeyValue;
  globals?: Record<string, unknown>;
  parentForm?: RgxFormParent | RgxFormControl;
  session?: IRgxRenderSession;
  isModalChild?: boolean;
  id?: string;
}

/**
 * @description Result returned by {@link useRgxRenderable}.
 * @summary Extends the model hook surface with the stable host node, the owned or shared
 * render session, the root node of the current tree and the rendered model instance.
 * @interface IRgxRenderable
 * @memberOf module:for-react
 */
export interface IRgxRenderable extends IRgxModel<Model> {
  host: IRgxNode;
  session?: IRgxRenderSession;
  root?: IRgxNode;
  renderModel?: Model;
}

interface IRefreshCacheEntry {
  key: string;
  status: "loading" | "ready" | "error";
  data?: Model;
}

interface IDefinitionCache {
  definition?: ReactFieldDefinition;
  session?: IRgxRenderSession;
  parent?: IRgxNode;
  operation?: string;
  node?: IRgxNode;
}

function hasTextValue(value: unknown): boolean {
  return (
    value !== undefined &&
    value !== null &&
    `${value}`.trim().length > 0
  );
}

function modelRefreshName(model: Model | string): string {
  if (typeof model === "string")
    return (Model.get(model)?.name as string | undefined) ?? model;
  return model.constructor.name;
}

/**
 * @description React hook returning the renderer state without rendering the host element.
 * @summary Selects a component source for a lone tag or a dual source without an operation
 * and the model source otherwise, with the explicit tag overriding the model component.
 * READ/UPDATE/DELETE model sources load once per refresh key; props and globals changes keep
 * the loaded record. A supplied parent session shares its tree without taking ownership or
 * replacing its sink.
 * @param {IRgxRenderableOptions} [options={}] - Renderer inputs and model hook options.
 * @return {IRgxRenderable} The renderer hook surface.
 * @memberOf module:for-react
 */
export function useRgxRenderable(
  options: IRgxRenderableOptions = {}
): IRgxRenderable {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const hostRef = useRef<{
    node: RgxRenderNode;
    session: RgxRenderSession;
  } | null>(null);
  if (!hostRef.current) {
    const hostSession = new RgxRenderSession((event) => {
      if (event.name === "listenEvent")
        optionsRef.current.onListen?.(event.event);
    });
    const hostNode = new RgxRenderNode({
      id: "rgx-renderable-host",
      tag: "rgx-renderable",
      kind: "display",
      session: hostSession,
      props: {},
    });
    hostRef.current = { node: hostNode, session: hostSession };
  }
  const host = hostRef.current.node;

  const stringModelRef = useRef<{ name?: string; instance?: Model }>({});
  const definitionCacheRef = useRef<IDefinitionCache>({});
  const cacheRef = useRef<IRefreshCacheEntry | undefined>(undefined);
  const tokenRef = useRef(0);
  const [cacheState, setCacheState] = useState<IRefreshCacheEntry | undefined>(
    undefined
  );

  const definition = options.definition;
  const model = options.model as Model | string | undefined;
  const tag = options.tag;
  const explicitOperation = (options.operation || undefined) as
    | CrudOperations
    | string
    | undefined;
  const globals = (options.globals ?? {}) as KeyValue;
  const {
    item: itemValue,
    props: wrappedProps,
    ...globalSiblings
  } = globals;
  const requestedOperation = (explicitOperation ??
    ((globals["operation"] as string | undefined) || undefined)) as
    | string
    | undefined;
  const useComponentSource =
    !model || (!!tag && !requestedOperation);
  const operation = useComponentSource
    ? requestedOperation
    : RgxRenderingEngine.resolveOperation(model, requestedOperation);
  const modelSource = !definition && !useComponentSource && !!model;
  const hasModelId = hasTextValue(options.modelId);
  const crudOperation = [
    OperationKeys.READ,
    OperationKeys.UPDATE,
    OperationKeys.DELETE,
  ].includes(operation as OperationKeys);
  const shouldRefresh =
    !definition && modelSource && crudOperation && hasModelId;

  const refreshKey = shouldRefresh
    ? JSON.stringify([
        options.modelName ?? modelRefreshName(model as Model | string),
        operation,
        String(options.modelId ?? ""),
      ])
    : undefined;

  const modelOptions: IRgxModelOptions<Model> = {
    node: host,
    model: options.model,
    modelName: options.modelName,
    modelId: options.modelId,
    repository: options.repository,
    filter: options.filter,
    filterBy: options.filterBy,
    start: options.start,
    limit: options.limit,
    sortDirection: options.sortDirection,
    sortBy: options.sortBy,
    indexes: options.indexes,
    searchValue: options.searchValue,
    operation: operation as CrudOperations | "" | undefined,
    operations: options.operations,
    blockOperations: options.blockOperations,
    handlers: options.handlers,
    notification: options.notification,
    isModalChild: options.isModalChild,
    componentName: options.componentName,
    data: options.data,
    onRefresh: options.onRefresh,
    onClick: options.onClick,
    onListen: options.onListen,
    transactionHandler: options.transactionHandler,
  };
  const modelApi = useRgxModel<Model>(modelOptions);
  const modelApiRef = useRef(modelApi);
  modelApiRef.current = modelApi;

  const ownedSessionRef = useRef<IRgxRenderSession | undefined>(undefined);
  const sink = useCallback((event: IRgxNodeEvent) => {
    const session = ownedSessionRef.current;
    if (session?.destroyed) return;
    const payload = (event.event && typeof event.event === "object"
      ? event.event
      : {}) as KeyValue;
    const payloadName =
      typeof payload["name"] === "string"
        ? (payload["name"] as string)
        : undefined;
    const carriesEventName =
      !!payloadName &&
      ["component", "role", "handler", "handlers"].some(
        (key) => payload[key] !== undefined
      );
    const normalized = {
      component: event.component,
      isModalChild:
        ((
          session as unknown as { globals?: KeyValue } | undefined
        )?.globals?.["isModalChild"] as boolean | undefined) ??
        optionsRef.current.isModalChild,
      ...payload,
      name: carriesEventName ? (payloadName as string) : event.name,
    };
    try {
      void Promise.resolve(modelApiRef.current.handleEvent(normalized)).catch(
        (error: unknown) => {
          getLogger("useRgxRenderable").error(
            "Failed to handle rendered component event",
            error as Error
          );
        }
      );
    } catch (error: unknown) {
      getLogger("useRgxRenderable").error(
        "Failed to handle rendered component event",
        error as Error
      );
    }
  }, []);

  useEffect(() => {
    if (!shouldRefresh || !refreshKey) return;
    if (!modelApiRef.current.repository) return;
    const current = cacheRef.current;
    if (
      current &&
      current.key === refreshKey &&
      (current.status === "loading" || current.status === "ready")
    )
      return;
    const token = ++tokenRef.current;
    const loading: IRefreshCacheEntry = {
      key: refreshKey,
      status: "loading",
    };
    cacheRef.current = loading;
    setCacheState(loading);
    const targetId = options.modelId as PrimaryKeyType;
    Promise.resolve(modelApiRef.current.load(targetId)).then(
      (loaded) => {
        if (tokenRef.current !== token) return;
        const resolved: IRefreshCacheEntry = loaded
          ? { key: refreshKey, status: "ready", data: loaded as Model }
          : { key: refreshKey, status: "error" };
        cacheRef.current = resolved;
        setCacheState(resolved);
      },
      () => {
        if (tokenRef.current !== token) return;
        const failed: IRefreshCacheEntry = {
          key: refreshKey,
          status: "error",
        };
        cacheRef.current = failed;
        setCacheState(failed);
      }
    );
  }, [shouldRefresh, refreshKey, modelApi.repository]);

  const cacheMatches =
    !!refreshKey && cacheState?.key === refreshKey;
  const waiting =
    shouldRefresh && (!cacheMatches || cacheState?.status === "loading");
  const loadedRecord =
    shouldRefresh && cacheMatches && cacheState?.status === "ready"
      ? cacheState.data
      : undefined;
  const effectiveModel = loadedRecord ?? model;

  let injectedModel: Model | undefined;
  if (effectiveModel instanceof Model) {
    injectedModel = effectiveModel;
  } else if (typeof effectiveModel === "string") {
    if (stringModelRef.current.name !== effectiveModel) {
      const constructor = Model.get(effectiveModel) as
        | (new () => Model)
        | undefined;
      stringModelRef.current = {
        name: effectiveModel,
        instance: constructor ? new constructor() : undefined,
      };
    }
    injectedModel = stringModelRef.current.instance;
  }

  const propsBag = (options.props ?? {}) as KeyValue;
  const context: KeyValue = {
    ...(modelSource && injectedModel ? { model: injectedModel } : {}),
    ...globalSiblings,
    ...(((wrappedProps || itemValue || {}) as KeyValue)),
    ...(itemValue ? { item: itemValue } : {}),
    ...propsBag,
  };

  const parentSession = options.session;
  let definitionNode: IRgxNode | undefined;
  if (definition && parentSession) {
    const parentNode = options.node;
    const defCache = definitionCacheRef.current;
    if (
      defCache.definition !== definition ||
      defCache.session !== parentSession ||
      defCache.parent !== parentNode ||
      defCache.operation !== requestedOperation
    ) {
      const built = getRgxRenderingEngine().renderNode(definition, {
        session: parentSession,
        ...(parentNode ? { parent: parentNode } : {}),
      });
      definitionCacheRef.current = {
        definition,
        session: parentSession,
        parent: parentNode,
        operation: requestedOperation,
        node: built,
      };
    }
    definitionNode = definitionCacheRef.current.node;
  }

  const tagIsRegistered = (
    candidate: string | ComponentType | undefined
  ): boolean =>
    typeof candidate !== "string" || !!RgxComponentRegistry.get(candidate);

  let request: IRgxRenderRequest | undefined;
  if (definition) {
    if (!parentSession && tagIsRegistered(definition.tag)) {
      request = {
        id: options.id ?? "rgx-renderable-definition",
        source: {
          kind: "component",
          component: definition.tag,
          props: (definition.props ?? {}) as unknown as KeyValue,
          children: (definition.children ?? []) as ReactFieldDefinition[],
        },
        operation: requestedOperation,
        handlers: options.handlers as Record<string, HandlerLike> | undefined,
        globals: context,
        parentForm: options.parentForm,
        sink,
      };
    }
  } else if (modelSource) {
    if (
      !waiting &&
      effectiveModel !== undefined &&
      tagIsRegistered(
        resolveModelComponent(effectiveModel as Model, {
          explicitTag: tag,
          operation,
        })
      )
    ) {
      request = {
        id: options.id ?? "rgx-renderable",
        source: { kind: "model", model: effectiveModel },
        operation,
        tag,
        handlers: options.handlers as Record<string, HandlerLike> | undefined,
        globals: context,
        parentForm: options.parentForm,
        sink,
      };
    }
  } else if (useComponentSource && tag && tagIsRegistered(tag)) {
    request = {
      id: options.id ?? "rgx-renderable",
      source: {
        kind: "component",
        component: tag,
        props: context,
        children: options.children ?? [],
      },
      operation,
      handlers: options.handlers as Record<string, HandlerLike> | undefined,
      globals: context,
      parentForm: options.parentForm,
      sink,
    };
  }

  const tree = useRenderTree(request);
  ownedSessionRef.current = tree?.session;

  const hostSnapshot = useSyncExternalStore(
    host.subscribe,
    host.getSnapshot,
    host.getSnapshot
  ) as KeyValue;
  const hostModelId = hostSnapshot["modelId"] as PrimaryKeyType | undefined;
  const modelId: PrimaryKeyType = hasTextValue(hostModelId)
    ? (hostModelId as PrimaryKeyType)
    : modelApi.modelId;

  const errorMessage =
    crudOperation && modelSource
      ? (modelApi.errorMessage ??
        (hasModelId ? undefined : "errors.not_found"))
      : undefined;
  const root = definitionNode ?? tree?.root;
  const session =
    definition && parentSession ? parentSession : tree?.session;
  const renderModel =
    modelSource && effectiveModel
      ? (loadedRecord ??
        (effectiveModel instanceof Model ? effectiveModel : injectedModel))
      : undefined;

  const api: IRgxRenderable = {
    ...modelApi,
    modelId,
    errorMessage,
    host,
    session,
    root,
    renderModel,
  };
  return api;
}
