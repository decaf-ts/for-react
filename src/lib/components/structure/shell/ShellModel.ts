/**
 * @module lib/components/structure/shell/ShellModel
 * @description Configuration models of {@link DecafShell}.
 * @summary Holds `ShellModel` and its nested `ShellMenu`, `ShellHeader` and `ShellLogo`
 * classes in one file (no separate model files). Menu items stay route-driven
 * (`IDcfRouteOptions.menu` -> `builMenu`). The shell resolves explicit menu handlers and
 * `ShellMenu.filterHandler`, then passes finished handlers to the menu. The filter is a
 * runtime function and requires a `ShellModel` instance supplied through the shell `model`
 * prop; repository records cannot serialize it.
 */
import { pk } from "@decaf-ts/core";
import { prop } from "@decaf-ts/decoration";
import {
  Model,
  model,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uimodel } from "@decaf-ts/ui-decorators";
import type { MenuFilterHandler } from "../../menu/menu.builder.js";

/**
 * @description Menu/split-pane configuration of the shell.
 * @summary Drives `IonSplitPane` `when`, the hosted `DecafIMenu` options (`glassEffect`,
 * `fixedOnly`, `hoverable`, `collapseButtonPosition`, `borders`) and its optional runtime
 * route filter, which requires a `ShellModel` instance supplied through `model`.
 * @class ShellMenu
 * @memberOf module:lib/components/structure/shell/ShellModel
 */
@model()
class ShellMenu extends Model {
  /** @description Media query guarding the desktop split-pane layout. */
  @prop()
  when: string = "(min-width: 1200px)";

  /** @description Whether the imenu panel uses the frosted-glass treatment. */
  @prop()
  glassEffect: boolean = true;

  /** @description Keeps the menu always open on large screens and hides its pin button. */
  @prop()
  fixedOnly: boolean = false;

  /** @description Placement of the desktop collapse button; default `'inline'`. */
  @prop()
  collapseButtonPosition: "inline" | "below" = "inline";

  /** @description Whether hovering the collapsed rail expands the menu; default `true`. */
  @prop()
  hoverable: boolean = true;

  /** @description Horizontal separator lines rendered by the menu; default `'all'`. */
  @prop()
  borders: "none" | "top" | "bottom" | "all" = "all";

  /**
   * @description Optional route filter forwarded to the shell's menu.
   * @summary Runtime function only: use a `ShellModel` instance; serialized records cannot
   * carry functions.
   */
  @prop()
  filterHandler?: MenuFilterHandler;

  /**
   * @param {ModelArg<ShellMenu>} [args={}] - Initial field values.
   */
  constructor(args: ModelArg<ShellMenu> = {}) {
    super(args);
  }
}

/**
 * @description Header configuration of the shell.
 * @summary Drives the shared `DecafHeader` inputs; field names mirror them exactly.
 * @class ShellHeader
 * @memberOf module:lib/components/structure/shell/ShellModel
 */
@model()
class ShellHeader extends Model {
  /** @description Whether the header renders the search control. */
  @prop()
  showSearch: boolean = true;

  /** @description Whether the header renders the theme toggle. */
  @prop()
  showThemeButton: boolean = true;

  /** @description Language toggle presentation: hidden, icon-only or full. */
  @prop()
  showLangButton: false | "icon" | "full" = "icon";

  /** @description Viewport from which the search input expands. */
  @prop()
  searchBreakpoint: "always" | "lg" | "xl" = "xl";

  /** @description Hides the header while the split pane is visible. */
  @prop()
  mobileOnly: boolean = false;

  /**
   * @param {ModelArg<ShellHeader>} [args={}] - Initial field values.
   */
  constructor(args: ModelArg<ShellHeader> = {}) {
    super(args);
  }
}

/**
 * @description Logo configuration of the shell.
 * @summary Drives the `DecafLogo` projected into the imenu header; field names mirror the
 * logo props exactly.
 * @class ShellLogo
 * @memberOf module:lib/components/structure/shell/ShellModel
 */
@model()
class ShellLogo extends Model {
  /** @description Brand title rendered beside the icon. */
  @prop()
  title: string = "";

  /** @description Small text rendered under the title. */
  @prop()
  subtitle: string = "";

  /** @description Collapsed-rail icon asset path. */
  @prop()
  iconSrc?: string;

  /** @description Light-theme logo asset path. */
  @prop()
  logoSrc?: string;

  /** @description Dark-theme logo asset path. */
  @prop()
  logoSrcDark?: string;

  /** @description Optional width shared by the light and dark full-logo images. */
  @prop()
  logoWidth?: string | number;

  /** @description Optional height shared by the light and dark full-logo images. */
  @prop()
  logoHeight?: string | number;

  /** @description Optional square size of the collapsed-rail icon. */
  @prop()
  iconSize?: string | number;

  /** @description Optional alternative text for the logo images. */
  @prop()
  alt?: string;

  /**
   * @param {ModelArg<ShellLogo>} [args={}] - Initial field values.
   */
  constructor(args: ModelArg<ShellLogo> = {}) {
    super(args);
  }
}

/**
 * @description Root configuration model of the application shell.
 * @summary One record per shell (default id `'main'`); read by {@link DecafShell} either
 * from the `model` prop (instance or registered name) or, when a `modelId` is present, from
 * the repository. Carries shell configuration, including an optional runtime menu filter on
 * model instances; it never carries the menu item list.
 * @class ShellModel
 * @memberOf module:lib/components/structure/shell/ShellModel
 */
@uimodel("ngx-decaf-shell")
@model()
class ShellModel extends Model {
  /** @description Primary key; record identity when read from a repository. */
  @pk()
  id: string = "main";

  /** @description Whether the desktop split pane draws the page as an inset panel. */
  @prop()
  inset: boolean = false;

  /** @description Split-pane and imenu configuration. */
  @prop()
  menu: ShellMenu = new ShellMenu();

  /** @description Shared header configuration. */
  @prop()
  header: ShellHeader = new ShellHeader();

  /** @description Brand block projected into the menu header. */
  @prop()
  logo: ShellLogo = new ShellLogo();

  /**
   * @param {ModelArg<ShellModel>} [args={}] - Initial field values.
   */
  constructor(args: ModelArg<ShellModel> = {}) {
    super(args);
  }
}

export { ShellMenu, ShellHeader, ShellLogo, ShellModel };
