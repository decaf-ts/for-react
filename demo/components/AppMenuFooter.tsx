/**
 * @module demo/components/AppMenuFooter
 * @description Application menu footer with the logout action.
 * @summary Mirrors the for-angular `AppMenuFooterComponent`: a sticky footer hosted by the
 * shell menu that renders a clear logout button with the `ti-logout` icon. In the collapsed
 * icon rail it renders the icon only with the translated `menu.logout` accessible name,
 * centred in a `--dcf-control-height` square; expanded it renders icon plus translated label
 * with the menu footer row metrics. The click clears `window.loggedUser` (the session marker
 * written by the login page) and navigates to `/login`.
 */
import React, { useCallback, useSyncExternalStore } from "react";
import { useNavigate } from "react-router-dom";
import {
  DecafButton,
  DecafIcon,
  useRgxMenuService,
  useTranslate,
} from "../../src/lib";
import { buttonTheme } from "../../src/lib/components/button/theme";
import type { IButtonTheme } from "../../src/lib/components/button/theme";

/** @description Class hooks for the expanded footer row. */
const FOOTER_ROOT_CLASS = "dcf-app-menu-footer block w-full px-2";
/** @description Class hooks for the collapsed rail footer wrapper. */
const FOOTER_ROOT_COLLAPSED_CLASS = "dcf-app-menu-footer block w-full";
/** @description Expanded logout icon size (7/18 of the control height, like menu row icons). */
const FOOTER_ICON_CLASS =
  "dcf-app-menu-footer__icon shrink-0 text-[length:calc(var(--dcf-control-height)*7/18)]";
/** @description Collapsed rail logout icon size (4/9 of the control height, like rail icons). */
const FOOTER_ICON_COLLAPSED_CLASS =
  "dcf-app-menu-footer__icon shrink-0 text-[length:calc(var(--dcf-control-height)*4/9)]";
/** @description Visible logout label classes. */
const FOOTER_LABEL_CLASS = "dcf-app-menu-footer__label truncate text-sm";
/** @description Transparent menu-row button colours reading the menu tokens. */
const FOOTER_ROW_CLEAR =
  "border-0 bg-transparent text-menu-muted hover:bg-menu-hover hover:text-menu-text";

/**
 * @description Builds the kit button theme override for one footer state.
 * @summary Merges the footer metrics over the kit button base theme, covering the nested
 * records the button theme input expects.
 * @param {string} size - Size slot replacement (height, width and padding).
 * @param {string} expandBlock - Expansion slot replacement for `expand="block"`.
 * @return {Partial<IButtonTheme>} Button theme override for the footer button.
 * @function footerButtonTheme
 * @memberOf module:demo/components/AppMenuFooter
 */
function footerButtonTheme(
  size: string,
  expandBlock: string
): Partial<IButtonTheme> {
  return {
    expand: { ...buttonTheme.expand, block: expandBlock },
    size: { ...buttonTheme.size, default: size },
    color: {
      ...buttonTheme.color,
      default: {
        ...buttonTheme.color.default,
        clear: FOOTER_ROW_CLEAR,
      },
    },
  };
}

/**
 * @description Menu footer logout control.
 * @summary Subscribes to the shared menu service snapshot to switch between the expanded
 * row and the collapsed rail square, then renders the `DecafButton` with the `DecafIcon`
 * sprite and translated `menu.logout` label. Clicking clears `window.loggedUser` and routes
 * to `/login` (matching the reference `AppMenuFooterComponent`).
 * @return {React.ReactElement} The rendered menu footer.
 * @function AppMenuFooter
 * @memberOf module:demo/components/AppMenuFooter
 * @example
 * ```tsx
 * <DecafShell footer={<AppMenuFooter />} />
 * ```
 */
export function AppMenuFooter(): React.ReactElement {
  const navigate = useNavigate();
  const translate = useTranslate();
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
  const collapsed = snapshot.collapsed && !snapshot.fixed;
  const label = translate("menu.logout");
  const buttonTheme = collapsed
    ? footerButtonTheme(
        "h-(--dcf-control-height) w-(--dcf-control-height) p-0 text-sm",
        "mx-auto flex w-(--dcf-control-height)"
      )
    : footerButtonTheme(
        "h-(--dcf-control-height) px-2.5 text-sm",
        "flex w-full"
      );

  const handleLogout = useCallback((): void => {
    (window as unknown as Record<string, unknown>).loggedUser = undefined;
    void navigate("/login");
  }, [navigate]);

  return (
    <div className={collapsed ? FOOTER_ROOT_COLLAPSED_CLASS : FOOTER_ROOT_CLASS}>
      <DecafButton
        fill="clear"
        color="default"
        expand="block"
        theme={buttonTheme}
        ariaLabel={label}
        onClick={handleLogout}
      >
        <DecafIcon
          name="ti-logout"
          size="1em"
          className={
            collapsed ? FOOTER_ICON_COLLAPSED_CLASS : FOOTER_ICON_CLASS
          }
        />
        {!collapsed ? (
          <span className={FOOTER_LABEL_CLASS}>{label}</span>
        ) : null}
      </DecafButton>
    </div>
  );
}
