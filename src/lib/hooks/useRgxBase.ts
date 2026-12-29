import { useCallback, useMemo, useSyncExternalStore } from "react";
import { CrudOperations, OperationKeys } from "@decaf-ts/db-decorators";
import { WindowColorSchemes } from "../engine/constants.js";
import type { IRgxNode } from "../engine/interfaces.js";
import { getLocaleContext } from "../i18n/Loader.js";
import type { WindowColorScheme } from "../services/RgxMediaService.js";
import type { RgxMediaService } from "../services/RgxMediaService.js";
import type { RgxMenuService } from "../services/RgxMenuService.js";
import type { RgxRouterService } from "../services/RgxRouterService.js";
import {
  RgxTranslateService,
  TranslateParams,
} from "../services/RgxTranslateService.js";
import { useRgxServices } from "../services/RgxContext.js";
import { isOperationAllowed } from "./helpers.js";

/**
 * @description Options accepted by {@link useRgxBase}.
 * @summary Configures the node handle, locale resolution, dark-mode gate and
 * the CRUD operation context used by the permission and navigation helpers.
 * @memberOf module:for-react
 */
export interface IRgxBaseOptions {
  node?: IRgxNode;
  name?: string;
  locale?: string;
  enableDarkMode?: boolean;
  operation?: string;
  operations?: CrudOperations[];
  blockOperations?: CrudOperations[];
  route?: string;
  modelId?: string;
}

/**
 * @description Result returned by {@link useRgxBase}.
 * @summary Exposes the shared services, resolved locale, theme state, operation
 * permission helpers, node lookups and operation navigation for component rows.
 * @memberOf module:for-react
 */
export interface IRgxBase {
  node?: IRgxNode;
  locale: string;
  translate: RgxTranslateService;
  router: RgxRouterService;
  media: RgxMediaService;
  menu: RgxMenuService;
  isDarkMode: boolean;
  colorScheme: WindowColorScheme;
  translateKey(key: string, params?: TranslateParams): string;
  isAllowed(operation: string, operations?: CrudOperations[]): boolean;
  withoutBlocked(operations?: CrudOperations[]): CrudOperations[];
  findElement(target: string | IRgxNode): Element | undefined;
  findComponent(name: string): IRgxNode | undefined;
  changeOperation(operation: string, id?: string): Promise<boolean>;
}

/**
 * @description Shared base hook for Decaf React components.
 * @summary Combines the services supplied by {@link RgxServicesProvider} (or the
 * default singletons outside a provider), resolves the component locale, tracks
 * media, menu and translation changes, applies the operation permission rules,
 * delegates node lookups to the optional node handle and builds operation routes.
 * Safe to call during server rendering where `window` and `document` are absent.
 * @param {IRgxBaseOptions} [options={}] - Node handle, locale, theme and operation options.
 * @returns {IRgxBase} The base hook surface.
 * @memberOf module:for-react
 * @example
 * ```typescript
 * const base = useRgxBase({ name: "RgxList", operation: "read", route: "categories" });
 * const title = base.translateKey("list.search");
 * ```
 */
export function useRgxBase(options: IRgxBaseOptions = {}): IRgxBase {
  const {
    node,
    name,
    locale: localeOption,
    enableDarkMode = true,
    operation = "",
    operations,
    blockOperations,
    route,
    modelId,
  } = options;
  const { translate, router, media, menu } = useRgxServices();

  const subscribeTranslate = useCallback(
    (listener: () => void) => translate.subscribe(listener),
    [translate]
  );
  const getTranslateSnapshot = useCallback(
    () => translate.getSnapshot(),
    [translate]
  );
  const subscribeMedia = useCallback(
    (listener: () => void) => media.subscribe(listener),
    [media]
  );
  const getMediaSnapshot = useCallback(() => media.getSnapshot(), [media]);
  const subscribeMenu = useCallback(
    (listener: () => void) => menu.subscribe(listener),
    [menu]
  );
  const getMenuSnapshot = useCallback(() => menu.getSnapshot(), [menu]);

  useSyncExternalStore(
    subscribeTranslate,
    getTranslateSnapshot,
    getTranslateSnapshot
  );
  useSyncExternalStore(subscribeMedia, getMediaSnapshot, getMediaSnapshot);
  useSyncExternalStore(subscribeMenu, getMenuSnapshot, getMenuSnapshot);

  const locale = useMemo(
    () => localeOption ?? (name ? getLocaleContext(name) : ""),
    [localeOption, name]
  );

  const mediaSnapshot = media.getSnapshot();
  const isDarkMode =
    enableDarkMode !== false ? mediaSnapshot.isDark : false;
  const colorScheme: WindowColorScheme =
    enableDarkMode !== false
      ? mediaSnapshot.colorScheme
      : WindowColorSchemes.light;

  const translateKey = useCallback(
    (key: string, params?: TranslateParams): string =>
      translate.instant(key, params),
    [translate]
  );

  const withoutBlocked = useCallback(
    (available?: CrudOperations[]): CrudOperations[] => {
      const source = available ?? operations ?? [];
      const blocked = blockOperations ?? [];
      return source.filter((candidate) => !blocked.includes(candidate));
    },
    [operations, blockOperations]
  );

  const isAllowed = useCallback(
    (candidate: string, available?: CrudOperations[]): boolean =>
      isOperationAllowed(
        candidate,
        withoutBlocked(available ?? operations),
        operation as CrudOperations | ""
      ),
    [withoutBlocked, operations, operation]
  );

  const findElement = useCallback(
    (target: string | IRgxNode): Element | undefined =>
      node ? node.findElement(target) : undefined,
    [node]
  );

  const findComponent = useCallback(
    (componentName: string): IRgxNode | undefined =>
      node ? node.findComponent(componentName) : undefined,
    [node]
  );

  const changeOperation = useCallback(
    async (nextOperation: string, id?: string): Promise<boolean> => {
      const trimmedRoute = (route ?? "").replace(/^\/+|\/+$/g, "");
      let page = `/${trimmedRoute ? `${trimmedRoute}/` : ""}${nextOperation}/`;
      if (nextOperation !== OperationKeys.CREATE) {
        const resolvedId = id ?? modelId;
        if (
          resolvedId !== undefined &&
          resolvedId !== null &&
          resolvedId !== ""
        ) {
          page = `${page}${resolvedId}`;
        }
      }
      return router.navigate(page);
    },
    [route, modelId, router]
  );

  return {
    node,
    locale,
    translate,
    router,
    media,
    menu,
    isDarkMode,
    colorScheme,
    translateKey,
    isAllowed,
    withoutBlocked,
    findElement,
    findComponent,
    changeOperation,
  };
}
