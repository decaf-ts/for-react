/**
 * @module lib/components/dropdown/item
 * @description Dropdown menu item component.
 * @summary Exposes {@link DecafDropdownItem}, the row entry projected inside
 * {@link DecafDropdown}. Renders a single always-present button, either plain `menuitem` or
 * `menuitemradio` with `aria-checked`, emits `onClick` or navigates a `route` through the
 * shared router service.
 */
import React from "react";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { IDropdownItemTheme } from "./theme.js";
import { dropdownItemTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafDropdownItem}.
 * @summary Keeps the for-angular item input names, defaults and unions; `clickEvent` becomes
 * `onClick`, projected content becomes `children` and the React 19 `ref` prop attaches to the
 * item button.
 * @memberOf module:for-react
 */
export interface DecafDropdownItemProps {
  /** @description Consumer theme override merged one level deep over {@link dropdownItemTheme}. */
  theme?: ThemeOverride<IDropdownItemTheme>;
  /** @description Destination navigated through {@link useRgxBase}'s router; empty emits `onClick`. */
  route?: string;
  /** @description Disables the button and excludes it from menu keyboard navigation; default `false`. */
  disabled?: boolean;
  /** @description Optional accessible name rendered as `aria-label`; required for icon-only items. */
  ariaLabel?: string;
  /** @description Boolean checked state that turns the item into `role="menuitemradio"` with `aria-checked`. */
  checked?: boolean;
  /** @description Additional classes appended to the item classes. */
  className?: string;
  /** @description Replaces the theme base slot when set. */
  baseClassName?: string;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description React 19 ref attached to the item button. */
  ref?: React.Ref<HTMLButtonElement>;
  /** @description Item label content. */
  children?: React.ReactNode;
  /** @description Called once with the native event on a click without a route. */
  onClick?: (event: React.MouseEvent<HTMLButtonElement>) => void;
}

/**
 * @description Dropdown menu item button.
 * @summary Renders one `<button type="button">` with `role="menuitem"` (or `menuitemradio` with
 * `aria-checked` when `checked` is set), `aria-label` only when given, native `disabled`,
 * `tabindex="-1"` and the merged item classes. Disabled clicks prevent default and do nothing;
 * a non-empty `route` navigates through `useRgxBase().router.navigate(route)` without emitting
 * `onClick`; otherwise the click prevents default and calls `onClick` once.
 * @param {DecafDropdownItemProps} props - Item styling, navigation, accessibility and content props.
 * @returns {React.ReactElement} The rendered item button.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafDropdownItem onClick={() => save()}>Save</DecafDropdownItem>
 * <DecafDropdownItem route="/settings" checked={false}>Settings</DecafDropdownItem>
 * ```
 */
export function DecafDropdownItem({
  theme,
  route = "",
  disabled = false,
  ariaLabel,
  checked,
  className = "",
  baseClassName = "",
  locale,
  ref,
  children,
  onClick,
}: DecafDropdownItemProps): React.ReactElement {
  const resolvedTheme = mergeTheme<IDropdownItemTheme>(dropdownItemTheme, theme);
  const { router } = useRgxBase({ locale });
  const elementClass = `${baseClassName || resolvedTheme.base} ${className}`.trim();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>): void => {
    if (disabled) {
      event.preventDefault();
      return;
    }
    if (route && route.length > 0) {
      void router.navigate(route);
      return;
    }
    event.preventDefault();
    onClick?.(event);
  };

  return (
    <button
      ref={ref}
      type="button"
      role={checked === undefined ? "menuitem" : "menuitemradio"}
      aria-checked={typeof checked === "boolean" ? checked : undefined}
      aria-label={ariaLabel || undefined}
      disabled={disabled}
      tabIndex={-1}
      className={elementClass}
      onClick={handleClick}
    >
      {children}
    </button>
  );
}
