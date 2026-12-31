/**
 * @module lib/components/structure/shell/DecafShell
 * @description Application shell layout component.
 * @summary Renders an `IonSplitPane` hosting the lateral `DecafIMenu` (route-driven items)
 * beside a content column with the shared `DecafHeader` on top and the `IonRouterOutlet`
 * below. Configuration arrives as a {@link ShellModel} — from the `model` prop (instance or
 * registered name), from the repository when a `modelId` is present (through
 * {@link useRgxModel} pinned to READ), or from class defaults when neither is supplied — and
 * maps 1:1 onto the hosted component props. Sidebar presentation state (`collapsed`/`fixed`)
 * and menu visibility stay in `RgxMenuService`; the shell only bridges them.
 */
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { OperationKeys, type PrimaryKeyType } from "@decaf-ts/db-decorators";
import { IonRouterOutlet, IonSplitPane } from "@ionic/react";
import { useRgxModel } from "../../../hooks/useRgxModel.js";
import { useRgxMenuService } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafIMenu } from "../../imenu/DecafIMenu.js";
import { DecafLogo } from "../../utils/logo/DecafLogo.js";
import type {
  IDcfRouteOptions,
  MenuBuildHandler,
  MenuFilterHandler,
  MenuRefreshHandler,
} from "../../menu/menu.builder.js";
import { DecafHeader } from "../header/DecafHeader.js";
import { ShellHeader, ShellLogo, ShellMenu, ShellModel } from "./ShellModel.js";
import type { IShellTheme } from "./theme.js";
import { SHELL_CONTENT_ID, shellTheme } from "./theme.js";

/**
 * @description Menu handlers forwarded by the shell to the hosted `DecafIMenu`.
 * @summary The model's `filterHandler` wins over `filter`; `build` and `refresh` are passed
 * through as-is.
 * @interface DecafShellMenuHandlers
 * @memberOf module:for-react
 */
export interface DecafShellMenuHandlers {
  /** @description Route filter used when the resolved model declares none. */
  filter?: MenuFilterHandler;
  /** @description Custom menu build handler. */
  build?: MenuBuildHandler;
  /** @description Refresh subscription handler. */
  refresh?: MenuRefreshHandler;
}

/**
 * @description Public props accepted by {@link DecafShell}.
 * @summary Keeps the for-angular input names; Angular content projection becomes one named
 * `ReactNode` prop per region (`menuTop`, `menuMain`, `main`, `footer`).
 * @interface DecafShellProps
 * @memberOf module:for-react
 */
export interface DecafShellProps {
  /** @description Consumer theme override merged one level deep over {@link shellTheme}. */
  theme?: ThemeOverride<IShellTheme>;
  /** @description Shell model instance or registered model name. */
  model?: ShellModel | string;
  /** @description Registered model name used to resolve the repository. */
  modelName?: string;
  /** @description Primary key read from the repository when present. */
  modelId?: PrimaryKeyType;
  /** @description Classes appended to the content column. */
  className?: string;
  /** @description Route table used by the hosted menu. */
  routes?: IDcfRouteOptions[];
  /** @description Menu filter/build/refresh handlers forwarded to the hosted menu. */
  menuHandlers?: DecafShellMenuHandlers;
  /** @description Content rendered in the menu footer area. */
  footer?: React.ReactNode;
  /** @description Content replacing the default router outlet. */
  main?: React.ReactNode;
  /** @description Content rendered above the menu item list. */
  menuTop?: React.ReactNode;
  /** @description Content replacing the menu item list. */
  menuMain?: React.ReactNode;
  /** @description Optional locale identifier. */
  locale?: string;
}

/**
 * @description Application shell layout registered as `ngx-decaf-shell`.
 * @summary Renders `IonSplitPane` (`contentId` {@link SHELL_CONTENT_ID}, `when` from the
 * model's menu configuration and classes `dcf-collapsed`, `dcf-fixed` and `dcf-shell-inset`)
 * holding the `DecafIMenu` only while the menu service reports it visible plus the content
 * column with the `DecafHeader` only while the header is visible and the `IonRouterOutlet`
 * (or the `main` prop) inside the content wrapper. Header buttons follow the active route
 * operation and model id; the logo is projected into the imenu header; the model instance
 * wins, a string sets the model name, and a non-empty `modelId` reads the repository once a
 * repository is resolved, keeping the class defaults otherwise.
 * @param {DecafShellProps} props - Shell configuration, handlers, content places and theme.
 * @returns {React.ReactElement} The rendered shell layout.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafShell model="ShellModel" modelId="main" routes={routes} />
 * ```
 */
export function DecafShell({
  theme,
  model,
  modelName,
  modelId,
  className = "",
  routes = [],
  menuHandlers,
  footer,
  main,
  menuTop,
  menuMain,
  locale,
}: DecafShellProps): React.ReactElement {
  const menuService = useRgxMenuService();
  const subscribe = useCallback(
    (listener: () => void) => menuService.subscribe(listener),
    [menuService]
  );
  const getSnapshot = useCallback(
    () => menuService.getSnapshot(),
    [menuService]
  );
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const resolvedTheme = mergeTheme<IShellTheme>(shellTheme, theme);

  const modelProp = typeof model === "string" ? undefined : model;
  const modelNameProp = typeof model === "string" ? model : modelName;
  const rawModelId =
    modelId === undefined || modelId === null ? "" : `${modelId}`.trim();
  const modelApi = useRgxModel<ShellModel>({
    model: modelProp,
    modelName: modelNameProp,
    modelId: rawModelId as PrimaryKeyType,
    operation: OperationKeys.READ,
  });
  const repository = modelApi.repository;

  const [shellRecord, setShellRecord] = useState<ShellModel>(
    () => new ShellModel()
  );

  useEffect(() => {
    let cancelled = false;
    if (modelProp) {
      return () => {
        cancelled = true;
      };
    }
    if (!rawModelId || !repository) {
      return () => {
        cancelled = true;
      };
    }
    void (async () => {
      try {
        const loaded = await modelApi.load(rawModelId as PrimaryKeyType);
        if (!cancelled && loaded) {
          setShellRecord(loaded as ShellModel);
        }
      } catch {
        // Keep the class defaults when the record cannot be resolved.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [modelProp, rawModelId, repository]);

  const effectiveRecord = modelProp ?? shellRecord;
  const menuConfig = useMemo(
    () =>
      ({
        ...new ShellMenu(),
        ...((effectiveRecord.menu as Partial<ShellMenu> | undefined) ?? {}),
      }) as ShellMenu,
    [effectiveRecord]
  );
  const headerConfig = useMemo(
    () =>
      ({
        ...new ShellHeader(),
        ...((effectiveRecord.header as Partial<ShellHeader> | undefined) ?? {}),
      }) as ShellHeader,
    [effectiveRecord]
  );
  const logoConfig = useMemo(
    () =>
      ({
        ...new ShellLogo(),
        ...((effectiveRecord.logo as Partial<ShellLogo> | undefined) ?? {}),
      }) as ShellLogo,
    [effectiveRecord]
  );

  const inset = Boolean(effectiveRecord.inset);
  const showBackButton = !!snapshot.operation;
  const showMenuButton =
    !snapshot.operation ||
    (snapshot.operation === OperationKeys.READ && !snapshot.modelId);

  const splitPaneClasses = [
    "dcf-shell-pane",
    snapshot.collapsed ? "dcf-collapsed" : "",
    snapshot.fixed ? "dcf-fixed" : "",
    inset ? "dcf-shell-inset" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const contentColumnClasses = [
    resolvedTheme.shell,
    snapshot.visible ? "" : resolvedTheme.shellFull,
    className,
  ]
    .filter(Boolean)
    .join(" ");
  const headerClass = [
    resolvedTheme.header,
    headerConfig.mobileOnly ? "dcf-shell-header-mobile-only" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <IonSplitPane
      contentId={SHELL_CONTENT_ID}
      when={menuConfig.when}
      className={splitPaneClasses}
    >
      {snapshot.visible ? (
        <DecafIMenu
          uid={SHELL_CONTENT_ID}
          contentId={SHELL_CONTENT_ID}
          glassEffect={menuConfig.glassEffect}
          fixedOnly={menuConfig.fixedOnly}
          collapseButtonPosition={menuConfig.collapseButtonPosition}
          hoverable={menuConfig.hoverable}
          borders={menuConfig.borders}
          filterHandler={menuConfig.filterHandler ?? menuHandlers?.filter}
          buildHandler={menuHandlers?.build}
          refreshHandler={menuHandlers?.refresh}
          routes={routes}
          collapsed={snapshot.collapsed}
          fixed={snapshot.fixed}
          onCollapsedChange={(value) => menuService.setMenuState({ collapsed: value })}
          onFixedChange={(value) => menuService.setMenuState({ fixed: value })}
          header={
            <div className="min-w-0">
              <DecafLogo
                collapsed={snapshot.collapsed}
                title={logoConfig.title}
                subtitle={logoConfig.subtitle}
                iconSrc={logoConfig.iconSrc}
                logoSrc={logoConfig.logoSrc}
                logoSrcDark={logoConfig.logoSrcDark}
                logoWidth={logoConfig.logoWidth}
                logoHeight={logoConfig.logoHeight}
                iconSize={logoConfig.iconSize}
                alt={logoConfig.alt}
              />
            </div>
          }
          top={menuTop}
          main={menuMain}
          footer={footer}
          locale={locale}
        />
      ) : null}
      <div id={SHELL_CONTENT_ID} className={contentColumnClasses}>
        {snapshot.headerVisible ? (
          <DecafHeader
            className={headerClass}
            showMenuButton={showMenuButton}
            showBackButton={showBackButton}
            showSearch={headerConfig.showSearch}
            showThemeButton={headerConfig.showThemeButton}
            showLangButton={headerConfig.showLangButton}
            searchBreakpoint={headerConfig.searchBreakpoint}
            locale={locale}
          />
        ) : null}
        <div className={resolvedTheme.content}>
          {main !== undefined && main !== null ? main : <IonRouterOutlet />}
        </div>
      </div>
    </IonSplitPane>
  );
}
