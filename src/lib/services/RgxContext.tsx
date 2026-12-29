import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { KeyValue } from "../engine/types.js";
import { I18nLoader } from "../i18n/Loader.js";
import type { I18nResourceConfig } from "../engine/interfaces.js";
import {
  defaultTranslateService,
  RgxTranslateService,
  TranslateParams,
} from "./RgxTranslateService.js";
import { defaultRouterService, RgxRouterService } from "./RgxRouterService.js";
import { defaultMediaService, RgxMediaService } from "./RgxMediaService.js";
import { defaultMenuService, RgxMenuService } from "./RgxMenuService.js";
import { RgxStorage } from "../storage/RgxStorage.js";
import { DCF_LANG_STORAGE_KEY } from "../utils/constants.js";

/**
 * @description Services distributed by the React services context.
 * @summary Bundles the translation, routing, media and menu services consumed
 * by the rendering engine, the base hook and UI components.
 * @memberOf module:for-react
 */
export interface RgxServices {
  translate: RgxTranslateService;
  router: RgxRouterService;
  media: RgxMediaService;
  menu: RgxMenuService;
}

const defaultServices: RgxServices = {
  translate: defaultTranslateService,
  router: defaultRouterService,
  media: defaultMediaService,
  menu: defaultMenuService,
};

const RgxServicesContext = createContext<RgxServices>(defaultServices);

/**
 * @description Props accepted by {@link RgxServicesProvider}.
 * @summary Allows callers to override the default translation, router, media
 * and menu services, or to inherit the built-in singletons.
 * @memberOf module:for-react
 */
export interface RgxServicesProviderProps {
  translateService?: RgxTranslateService;
  routerService?: RgxRouterService;
  mediaService?: RgxMediaService;
  menuService?: RgxMenuService;
  children?: React.ReactNode;
}

/**
 * @description Provides the shared React services to the component tree.
 * @summary Places {@link RgxTranslateService}, {@link RgxRouterService},
 * {@link RgxMediaService} and {@link RgxMenuService} instances on the services
 * context, falling back to the default singletons when overrides are not supplied.
 * @param {RgxServicesProviderProps} props - The provider props containing optional service overrides and children.
 * @returns {React.ReactElement} The context provider wrapping the given children.
 * @memberOf module:for-react
 */
export const RgxServicesProvider: React.FC<RgxServicesProviderProps> = ({
  translateService,
  routerService,
  mediaService,
  menuService,
  children,
}) => {
  const value = useMemo<RgxServices>(
    () => ({
      translate: translateService || defaultTranslateService,
      router: routerService || defaultRouterService,
      media: mediaService || defaultMediaService,
      menu: menuService || defaultMenuService,
    }),
    [translateService, routerService, mediaService, menuService]
  );
  return (
    <RgxServicesContext.Provider value={value}>
      {children}
    </RgxServicesContext.Provider>
  );
};

/**
 * @description Returns the shared services from the current context.
 * @summary Reads the nearest {@link RgxServicesProvider} value, or the default
 * services when no provider is present.
 * @returns {RgxServices} The translation, routing, media and menu services in scope.
 * @memberOf module:for-react
 */
export function useRgxServices(): RgxServices {
  return useContext(RgxServicesContext);
}

/**
 * @description Returns the translate service from the current context.
 * @summary Convenience hook that selects the translation service from
 * {@link useRgxServices}.
 * @returns {RgxTranslateService} The active translation service.
 * @memberOf module:for-react
 */
export function useRgxTranslateService(): RgxTranslateService {
  return useRgxServices().translate;
}

/**
 * @description Returns the router service from the current context.
 * @summary Convenience hook that selects the routing service from
 * {@link useRgxServices}.
 * @returns {RgxRouterService} The active router service.
 * @memberOf module:for-react
 */
export function useRgxRouterService(): RgxRouterService {
  return useRgxServices().router;
}

/**
 * @description Returns the media service from the current context.
 * @summary Convenience hook that selects the media service from
 * {@link useRgxServices}.
 * @returns {RgxMediaService} The active media service.
 * @memberOf module:for-react
 */
export function useRgxMediaService(): RgxMediaService {
  return useRgxServices().media;
}

/**
 * @description Returns the menu service from the current context.
 * @summary Convenience hook that selects the menu service from
 * {@link useRgxServices}.
 * @returns {RgxMenuService} The active menu service.
 * @memberOf module:for-react
 */
export function useRgxMenuService(): RgxMenuService {
  return useRgxServices().menu;
}

/**
 * @description Signature of the translation function returned by {@link useTranslate}.
 * @summary Resolves a translation key to a localized string, interpolating any
 * supplied parameters.
 * @memberOf module:for-react
 */
export type TranslateFn = (key: string, params?: TranslateParams) => string;

/**
 * @description Returns a reactive translation function.
 * @summary Subscribes the calling component to translation changes and returns a
 * memoized function that resolves keys against the current language.
 * @returns {TranslateFn} A function that translates a key with optional parameters.
 * @memberOf module:for-react
 */
export function useTranslate(): TranslateFn {
  const service = useRgxTranslateService();
  useSyncExternalStore(
    (listener) => service.subscribe(listener),
    () => service.getSnapshot(),
    () => service.getSnapshot()
  );
  return useMemo<TranslateFn>(
    () => (key: string, params?: TranslateParams) => service.instant(key, params),
    [service, service.getCurrentLang()]
  );
}

/**
 * @description Returns the currently active translation language.
 * @summary Subscribes the calling component to translation changes and yields the
 * active language code.
 * @returns {string} The current language code.
 * @memberOf module:for-react
 */
export function useCurrentLang(): string {
  const service = useRgxTranslateService();
  useSyncExternalStore(
    (listener) => service.subscribe(listener),
    () => service.getSnapshot(),
    () => service.getSnapshot()
  );
  return service.getCurrentLang();
}

/**
 * @description Props accepted by {@link RgxI18nProvider}.
 * @summary Configures language, fallback language, translation resources and the
 * optional loader or translate service used during initialisation.
 * @memberOf module:for-react
 */
export interface RgxI18nProviderProps {
  lang?: string;
  fallbackLang?: string;
  enabled?: boolean;
  resources?: I18nResourceConfig[];
  versionedSuffix?: boolean;
  loader?: I18nLoader;
  service?: RgxTranslateService;
  children?: React.ReactNode;
}

/**
 * @description Initialises translations and exposes them to the component tree.
 * @summary Reads `dcf-lang` through {@link RgxStorage} before selecting a
 * language, loads only the stored language when present and its `lang` prop
 * otherwise, sets {@link I18nLoader.enabled}, the fallback language and the
 * loaded catalog on the translate service, and exposes the loaded flag via
 * {@link useI18nLoaded}. When the catalog fails to load, the selected language
 * stays active and the provider still reports loaded.
 * @param {RgxI18nProviderProps} props - The provider props controlling language, resources and loading.
 * @returns {React.ReactElement} The services and i18n-loaded context providers wrapping the children.
 * @memberOf module:for-react
 */
const EMPTY_RESOURCES: I18nResourceConfig[] = [];

export const RgxI18nProvider: React.FC<RgxI18nProviderProps> = ({
  lang = "en",
  fallbackLang = "en",
  enabled = true,
  resources = EMPTY_RESOURCES,
  versionedSuffix = false,
  loader,
  service,
  children,
}) => {
  const [loaded, setLoaded] = useState(false);
  const translateService = service || defaultTranslateService;

  useEffect(() => {
    I18nLoader.enabled = enabled;
    translateService.setFallbackLang(fallbackLang);
    const activeLoader =
      loader || new I18nLoader(resources, versionedSuffix);
    let cancelled = false;
    const load = async (): Promise<void> => {
      let stored: string | null = null;
      try {
        stored = await RgxStorage.get(DCF_LANG_STORAGE_KEY);
      } catch {
        stored = null;
      }
      if (cancelled) return;
      const selected = stored || lang;
      if (!selected) {
        setLoaded(true);
        return;
      }
      translateService.use(selected);
      try {
        const translations = await activeLoader.getTranslation(selected);
        if (cancelled) return;
        translateService.setCache(selected, translations as KeyValue);
      } catch {
        // Keep the selected language active when its catalog fails.
      }
      if (!cancelled) setLoaded(true);
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [lang, enabled, resources, versionedSuffix, loader, translateService]);

  const value = useMemo<RgxServices>(
    () => ({
      translate: translateService,
      router: defaultRouterService,
      media: defaultMediaService,
      menu: defaultMenuService,
    }),
    [translateService]
  );

  return (
    <RgxServicesContext.Provider value={value}>
      <RgxI18nLoadedContext.Provider value={loaded}>
        {children}
      </RgxI18nLoadedContext.Provider>
    </RgxServicesContext.Provider>
  );
};

const RgxI18nLoadedContext = createContext(false);

/**
 * @description Reports whether translations have finished loading.
 * @summary Reads the loaded flag published by {@link RgxI18nProvider}.
 * @returns {boolean} True once the active language has finished loading.
 * @memberOf module:for-react
 */
export function useI18nLoaded(): boolean {
  return useContext(RgxI18nLoadedContext);
}
