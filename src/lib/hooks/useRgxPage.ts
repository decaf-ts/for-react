/**
 * @module lib/hooks/useRgxPage
 * @description Headless page hook for routed model pages.
 * @summary Replaces the page directive contract in React. Selects the active list or CRUD view,
 * resolves view model sources (including lazy loaders with caching and stale completion discard),
 * derives the list and CRUD renderer globals without blocked operations, resolves the page title
 * and browser tab title asynchronously (discarding stale results), loads the CRUD record and
 * exposes the page state transitions (`resolveState`) and navigation helpers.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import {
  OperationKeys,
  type CrudOperations,
  type PrimaryKeyType,
} from "@decaf-ts/db-decorators";
import type { Constructor } from "@decaf-ts/decoration";
import type { Model } from "@decaf-ts/decorator-validation";
import type { UIFunctionLike } from "@decaf-ts/ui-decorators";
import { isModelLoader } from "../engine/decorators.js";
import { RgxRenderingEngine } from "../engine/RgxRenderingEngine.js";
import type { KeyValue, ModelLoader } from "../engine/types.js";
import type { IDcfUiRouteView } from "../engine/uidecorators/interfaces.js";
import { CrudOperationRoles } from "../utils/constants.js";
import { getComponentFinalTitle, getWindow } from "../utils/helpers.js";
import { useRgxBase } from "./useRgxBase.js";
import { useRgxModel } from "./useRgxModel.js";

/**
 * @description Resolved route view consumed by the page renderer.
 * @summary Extends the route view configuration with the resolved model source accepted by
 * {@link DecafRenderer}: a registered name, class, instance or lazy loader.
 * @interface IDcfPageView
 * @memberOf module:for-react
 */
export interface IDcfPageView extends IDcfUiRouteView {
  /** @description Resolved model name or instance accepted by the renderer. */
  model?: string | Model | Constructor<unknown> | ModelLoader;
}

/**
 * @description Options accepted by {@link useRgxPage}.
 * @summary Carries the route data bound to a routed page: model identity, loaded model or
 * record, operation, record id, merged views, title inputs, blocked and allowed operations,
 * handlers and the event callback.
 * @interface IRgxPageOptions
 * @memberOf module:for-react
 */
export interface IRgxPageOptions {
  /** @description Explicit page title override; empty keeps the locale-driven title. */
  title?: string;
  /** @description Whether the title is translated through the active language; default `true`. */
  translatable?: boolean;
  /** @description Locale root used for the title keys (`${locale}.${operation}` / `${locale}.title`); default `""`. */
  locale?: string;
  /** @description Base route path used by the list create button and the page navigation helpers; default `""`. */
  route?: string;
  /** @description Registered route model name used to resolve the repository and CRUD titles. */
  modelName?: string;
  /** @description Model instance or registered name bound to the page. */
  model?: Model | string;
  /** @description Record id the page targets; the `:modelId` route param is used when omitted. */
  modelId?: PrimaryKeyType;
  /** @description Declared CRUD operation; the `:operation` route param is used when omitted. */
  operation?: CrudOperations | "" | string;
  /** @description Merged list and CRUD view configuration from the route data. */
  views?: IDcfPageView;
  /** @description CRUD operations the route blocks from the list and CRUD globals. */
  blockOperations?: CrudOperations[];
  /** @description Operations the page supports; default {@link CrudOperationRoles}. */
  allowedOperations?: CrudOperations[];
  /** @description Event handlers forwarded to the model pipeline. */
  handlers?: Record<string, UIFunctionLike>;
  /** @description Receives unmatched events bubbled through the model pipeline. */
  onListen?: (event: unknown) => void;
}

/**
 * @description Result returned by {@link useRgxPage}.
 * @summary Exposes the active view, the list and CRUD view configurations, the resolved
 * operation and list flag, the page title key and resolved title, the record loading state,
 * the state transition and refresh methods and the page navigation helpers.
 * @interface IRgxPage
 * @memberOf module:for-react
 */
export interface IRgxPage {
  /** @description Active view: the CRUD view while an operation is resolved, otherwise the list view. */
  view: IDcfPageView;
  /** @description List view configuration with its reducer globals and merged view props. */
  list: IDcfPageView;
  /** @description CRUD view configuration with its form globals and merged view props. */
  crud: IDcfPageView;
  /** @description Operation resolved by the engine; a form-only model resolves to `create`. */
  resolvedOperation: CrudOperations | "" | string;
  /** @description Declared or state-resolved operation before engine resolution. */
  currentOperation: CrudOperations | "";
  /** @description Whether the list view is active (no resolved operation). */
  isList: boolean;
  /** @description Unresolved title key: the explicit title or `${locale}.${operation}` / `${locale}.title`. */
  pageTitle: string;
  /** @description Resolved (and, when translatable, translated) page title. */
  finalTitle: string;
  /** @description Loaded record or the bound model input. */
  model?: Model | string;
  /** @description Registered route model name, when supplied. */
  modelName?: string;
  /** @description Active record id (declared, route param or resolved by {@link IRgxPage.resolveState}). */
  modelId: PrimaryKeyType;
  /** @description Error key for the last record load (`errors.not_found`), cleared on success and list state. */
  errorMessage?: string;
  /** @description Whether a record load is in flight. */
  refreshing: boolean;
  /** @description Loads the record for the current operation and model id. */
  refresh(uid?: PrimaryKeyType): Promise<Model | undefined>;
  /** @description Maps a route operation and model id onto the page state. */
  resolveState(operation?: string, modelId?: string): Promise<void>;
  /** @description Navigates to the CREATE operation route. */
  navigateToCreate(): void;
  /** @description Navigates back to the list route. */
  navigateBack(): void;
}

/** @description Mutable page state kept in a ref so async transitions never read stale values. */
interface IPageState {
  operation: string;
  modelId: PrimaryKeyType;
  record?: Model;
  errorMessage?: string;
  refreshing: boolean;
}

/**
 * @description Headless hook implementing the routed page rules.
 * @summary Selects `views.crud` while an operation is resolved and `views.list` otherwise;
 * builds the list globals (`model`, unblocked `operations`, `type: "infinite"`,
 * `createButton: true`, `route`, then the view props) and the CRUD globals (`operation`,
 * unblocked `operations`, `modelId`, `allowClear: false`, then the view props). View `model`
 * sources accept a registered name, class, instance or lazy loader: each loader is called once
 * per hook lifetime and a completion that arrives after the active view or operation changed is
 * discarded. The page title is the explicit `title` or `${locale}.${operation}` /
 * `${locale}.title`, translated when `translatable` with stale results discarded, and pushed to
 * {@link RgxMenuService.setPageTitle} for the browser tab. `resolveState` maps route
 * operations: unknown or absent operations clear the record and error state and show the list
 * view, known CRUD operations set the operation and model id and refresh the record. Navigation
 * uses the route input or derives the page base from the current URL.
 * @param {IRgxPageOptions} [options={}] - Page inputs from the route data.
 * @return {IRgxPage} The page hook surface.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * const page = useRgxPage({
 *   modelName: "Category",
 *   route: "/categories",
 *   locale: "category",
 *   views: { list: { tag: "ngx-decaf-list" } },
 * });
 * ```
 */
export function useRgxPage(options: IRgxPageOptions = {}): IRgxPage {
  const {
    title = "",
    translatable = true,
    locale = "",
    route = "",
    modelName,
    model: modelProp,
    modelId: modelIdProp,
    operation: operationProp,
    views,
    blockOperations,
    allowedOperations = CrudOperationRoles,
    handlers,
    onListen,
  } = options;

  const params = useParams();
  const declaredOperation = (
    operationProp || (params["operation"] ?? "")
  ) as string;
  const declaredModelId: PrimaryKeyType =
    modelIdProp !== undefined &&
    modelIdProp !== null &&
    `${modelIdProp}`.length > 0
      ? modelIdProp
      : (params["modelId"] ?? "");

  const stateRef = useRef<IPageState>({
    operation: "",
    modelId: "",
    refreshing: false,
  });
  const declaredRef = useRef<{
    operation?: string;
    modelId?: PrimaryKeyType;
  }>({});
  if (
    declaredRef.current.operation !== declaredOperation ||
    declaredRef.current.modelId !== declaredModelId
  ) {
    declaredRef.current = {
      operation: declaredOperation,
      modelId: declaredModelId,
    };
    stateRef.current.operation = declaredOperation;
    stateRef.current.modelId = declaredModelId;
  }

  const [, forceRender] = useState(0);
  const rerender = useCallback(() => forceRender((tick) => tick + 1), []);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const currentOperation = stateRef.current.operation as CrudOperations | "";
  const currentModelId = stateRef.current.modelId;
  const state = stateRef.current;

  const base = useRgxBase({
    locale,
    route,
    operation: currentOperation,
    operations: allowedOperations,
    blockOperations,
    modelId:
      currentModelId !== undefined && currentModelId !== null
        ? String(currentModelId)
        : undefined,
  });

  const modelApi = useRgxModel<Model>({
    model: modelProp as Model | string | undefined,
    modelName,
    modelId: currentModelId,
    operation: currentOperation,
    handlers,
    onListen,
  });
  const modelApiRef = useRef(modelApi);
  modelApiRef.current = modelApi;
  const allowedOperationsRef = useRef(allowedOperations);
  allowedOperationsRef.current = allowedOperations;

  const record = state.record;
  const modelValue = record ?? modelProp;
  const modelSource = modelValue || modelName;
  const resolvedOperation = (RgxRenderingEngine.resolveOperation(
    modelSource as Model | string | undefined,
    currentOperation
  ) || "") as CrudOperations | "" | string;
  const isList = !resolvedOperation;

  const activeView = resolvedOperation ? views?.crud : views?.list;
  const viewModelSource = activeView?.model as
    | string
    | Constructor<unknown>
    | Model
    | ModelLoader
    | undefined;

  const [resolvedViewModelName, setResolvedViewModelName] = useState<
    string | undefined
  >(undefined);
  const viewModelResolutionRef = useRef(0);
  const resolvedSourceRef = useRef<unknown>(undefined);
  const loaderResultsRef = useRef(
    new WeakMap<ModelLoader, Promise<string | undefined>>()
  );

  useEffect(() => {
    const resolution = ++viewModelResolutionRef.current;
    const source = viewModelSource;
    if (!source) {
      resolvedSourceRef.current = undefined;
      setResolvedViewModelName(undefined);
      return;
    }
    if (isModelLoader(source)) {
      if (source !== resolvedSourceRef.current) {
        resolvedSourceRef.current = source;
        setResolvedViewModelName(undefined);
      }
      let result = loaderResultsRef.current.get(source);
      if (!result) {
        try {
          result = Promise.resolve(source())
            .then((loaded) =>
              RgxRenderingEngine.modelNameOf(loaded as Constructor<unknown>)
            )
            .catch(() => undefined);
        } catch {
          result = Promise.resolve(undefined);
        }
        loaderResultsRef.current.set(source, result);
      }
      void result.then((name) => {
        if (resolution !== viewModelResolutionRef.current) return;
        setResolvedViewModelName(name);
      });
      return;
    }
    resolvedSourceRef.current = source;
    const name = RgxRenderingEngine.modelNameOf(
      source as Model | Constructor<unknown> | string
    );
    setResolvedViewModelName((previous) =>
      previous === name ? previous : name
    );
  }, [viewModelSource, isList]);

  const listView = views?.list;
  const listHasModelOverride = !!listView?.model;
  const listViewModelName = listHasModelOverride
    ? resolvedViewModelName
    : undefined;
  const list: IDcfPageView = {
    tag: listView?.tag,
    model: listHasModelOverride
      ? listViewModelName
      : (modelValue ?? modelName),
    globals: {
      model: listHasModelOverride ? listViewModelName : modelName,
      operations: base.withoutBlocked(allowedOperations),
      type: "infinite",
      createButton: true,
      route,
      ...listView?.props,
    },
  };

  const crudView = views?.crud;
  const crudHasModelOverride = !!crudView?.model;
  const crudModel = crudHasModelOverride
    ? resolvedViewModelName
    : modelValue || modelName;
  const crud: IDcfPageView = {
    tag: crudView?.tag,
    model: crudModel,
    globals: {
      operation: resolvedOperation,
      operations: base.withoutBlocked(allowedOperations),
      modelId: currentModelId,
      allowClear: false,
      ...crudView?.props,
    },
  };

  const view = resolvedOperation ? crud : list;

  const pageTitle =
    title ||
    (currentOperation
      ? `${locale}.${currentOperation}`
      : `${locale}.title`);
  const [finalTitle, setFinalTitle] = useState("");
  const titleResolutionRef = useRef(0);
  const translateService = base.translate;
  const menuService = base.menu;

  useEffect(() => {
    const resolution = ++titleResolutionRef.current;
    const titleSource = title || (locale ? pageTitle : "");
    if (!titleSource?.length) {
      setFinalTitle("");
      return;
    }
    const titleKey =
      titleSource.includes(".") || !locale
        ? titleSource
        : `${locale}.${titleSource}`;
    void getComponentFinalTitle(
      titleSource,
      locale,
      translatable,
      translateService
    )
      .then((value) => {
        if (resolution !== titleResolutionRef.current) return;
        setFinalTitle(value);
        menuService.setPageTitle(
          translatable && value === titleKey ? "" : value
        );
      })
      .catch(() => undefined);
  }, [
    title,
    locale,
    translatable,
    currentOperation,
    pageTitle,
    translateService,
    menuService,
  ]);

  const refreshInternal = useCallback(
    async (uid?: PrimaryKeyType): Promise<Model | undefined> => {
      const current = stateRef.current;
      current.errorMessage = undefined;
      current.refreshing = true;
      if (mountedRef.current) rerender();
      let loaded: Model | undefined;
      try {
        const operation = current.operation;
        if (operation === OperationKeys.CREATE) {
          const repository = modelApiRef.current.repository as
            | { class?: Constructor<Model> }
            | undefined;
          const ctor = repository?.class;
          loaded = ctor ? new ctor() : undefined;
        } else if (
          [
            OperationKeys.READ,
            OperationKeys.UPDATE,
            OperationKeys.DELETE,
          ].includes(operation as OperationKeys)
        ) {
          const id = (uid ?? current.modelId) as PrimaryKeyType;
          if (!id || !`${id}`.trim().length) {
            current.errorMessage = "errors.not_found";
          } else {
            loaded = (await modelApiRef.current.handleRead(id)) as
              | Model
              | undefined;
            if (!loaded) current.errorMessage = "errors.not_found";
          }
        }
      } finally {
        current.record = loaded;
        current.refreshing = false;
        if (mountedRef.current) rerender();
      }
      return loaded;
    },
    [rerender]
  );

  const refresh = useCallback(
    (uid?: PrimaryKeyType): Promise<Model | undefined> => refreshInternal(uid),
    [refreshInternal]
  );

  const resolveState = useCallback(
    async (operation?: string, modelId?: string): Promise<void> => {
      const cleanOp = (operation ?? "").replace(/\/$/, "").toLowerCase();
      const knownOp = allowedOperationsRef.current.includes(
        cleanOp as CrudOperations
      )
        ? cleanOp
        : "";
      const current = stateRef.current;
      if (!knownOp) {
        current.operation = "";
        current.modelId = "";
        current.record = undefined;
        current.errorMessage = undefined;
        if (mountedRef.current) rerender();
        return;
      }
      current.modelId = modelId ? String(modelId).replace(/\/$/, "") : "";
      current.operation = knownOp;
      if (mountedRef.current) rerender();
      try {
        await refreshInternal();
      } catch {
        // A failed refresh leaves the not-found state on errorMessage.
      }
    },
    [rerender, refreshInternal]
  );

  const resolvePageRoute = useCallback((): string => {
    if (route) return route;
    const pathname =
      (getWindow() as (Window & KeyValue) | undefined)?.location?.pathname ??
      "";
    const operations = allowedOperations.map((op) => op.toLowerCase());
    const segments = pathname
      .split("?")[0]
      .split("#")[0]
      .split("/")
      .filter(Boolean);
    while (segments.length) {
      const last = segments[segments.length - 1].toLowerCase();
      if (operations.includes(last) || /^\d+$/.test(last)) segments.pop();
      else break;
    }
    return `/${segments.join("/")}`;
  }, [route, allowedOperations]);

  const navigateToCreate = useCallback((): void => {
    void base.router.navigate(`${resolvePageRoute()}/${OperationKeys.CREATE}/`);
  }, [base.router, resolvePageRoute]);

  const navigateBack = useCallback((): void => {
    void base.router.navigate(resolvePageRoute());
  }, [base.router, resolvePageRoute]);

  return {
    view,
    list,
    crud,
    resolvedOperation,
    currentOperation,
    isList,
    pageTitle,
    finalTitle,
    model: modelValue,
    modelName,
    modelId: currentModelId,
    errorMessage: state.errorMessage,
    refreshing: state.refreshing,
    refresh,
    resolveState,
    navigateToCreate,
    navigateBack,
  };
}
