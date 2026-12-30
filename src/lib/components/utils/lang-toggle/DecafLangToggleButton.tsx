/**
 * @module lib/components/utils/lang-toggle
 * @description Language toggle button component.
 * @summary Exposes {@link DecafLangToggleButton}, which composes {@link DecafButton},
 * {@link DecafDropdown}, {@link DecafDropdownItem} and {@link DecafIcon} to switch the active
 * application language at runtime. Two display modes: `icon` (icon-only button, the default)
 * and `full` (button showing the active language label). The choice persists to local storage
 * under `dcf-lang` so the selection survives reloads.
 */
import React, { useCallback, useRef, useState } from "react";
import { useRgxTranslateService, useCurrentLang } from "../../../services/RgxContext.js";
import { RgxStorage } from "../../../storage/RgxStorage.js";
import { DCF_LANG_STORAGE_KEY } from "../../../utils/constants.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import type { ElementFill, ElementShape } from "../../../shared/types.js";
import { DecafButton } from "../../button/DecafButton.js";
import type { ButtonSize } from "../../button/theme.js";
import { DecafDropdown } from "../../dropdown/DecafDropdown.js";
import { DecafDropdownItem } from "../../dropdown/item/DecafDropdownItem.js";
import { DecafIcon } from "../../icon/DecafIcon.js";
import type { ILangToggleTheme } from "./theme.js";
import { langToggleTheme } from "./theme.js";

/**
 * @description A selectable language entry of the toggle dropdown.
 * @property {string} code - Language code passed to the translate service `use` (e.g. `en`, `pt`).
 * @property {string} label - Endonym displayed in the dropdown and the `full` mode button.
 * @interface LangToggleOption
 * @memberOf module:for-react
 */
export interface LangToggleOption {
  /** @description Language code passed to the translate service `use` (e.g. `en`, `pt`). */
  code: string;
  /** @description Endonym displayed in the dropdown and the `full` mode button. */
  label: string;
}

/**
 * @description Public props accepted by {@link DecafLangToggleButton}.
 * @summary Keeps the for-angular inputs, defaults and unions; projected content is internal and
 * the React 19 `ref` prop is not used.
 * @interface DecafLangToggleButtonProps
 * @memberOf module:for-react
 */
export interface DecafLangToggleButtonProps {
  /** @description Consumer theme override merged one level deep over {@link langToggleTheme}. */
  theme?: ThemeOverride<ILangToggleTheme>;
  /** @description Display mode: `icon` renders an icon-only button, `full` the active language label; default `icon`. */
  mode?: "icon" | "full";
  /** @description Languages offered in the dropdown; default English and Português. */
  languages?: LangToggleOption[];
  /** @description Whether to apply a border to the toggle button (icon mode only); default `false`. */
  borders?: boolean;
  /** @description Button fill; when unset defaults to `outline` with a border and `clear` without one. */
  fill?: ElementFill;
  /** @description Size preset for the button; default `default`. */
  size?: ButtonSize;
  /** @description Custom CSS classes to append. */
  className?: string;
  /** @description Button shape preset; default `round` for the icon-only toggle. */
  shape?: ElementShape;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
}

/** @description Default language entries offered by the toggle. */
const DEFAULT_LANGUAGES: LangToggleOption[] = [
  { code: "en", label: "English" },
  { code: "pt", label: "Português" },
];

/**
 * @description Reusable language toggle component.
 * @summary Renders an icon-only button (`mode="icon"`, the default) or a label button
 * (`mode="full"`) that opens a dropdown listing the available languages. Selecting an entry
 * calls the translate service `use`, which reactively updates every translated string, and
 * persists the choice under `DCF_LANG_STORAGE_KEY`. Storage writes are serialized in queued
 * order without delaying the language switch; re-selecting the active language only closes the
 * dropdown.
 * @param {DecafLangToggleButtonProps} props - Theme, mode, languages and button styling props.
 * @returns {React.ReactElement} The rendered language toggle.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafLangToggleButton borders />
 * <DecafLangToggleButton mode="full" languages={langs} />
 * ```
 */
export function DecafLangToggleButton({
  theme,
  mode = "icon",
  languages = DEFAULT_LANGUAGES,
  borders = false,
  fill,
  size = "default",
  className = "",
  shape = "round",
}: DecafLangToggleButtonProps): React.ReactElement {
  const translateService = useRgxTranslateService();
  const currentLang = useCurrentLang();
  const currentLangRef = useRef(currentLang);
  currentLangRef.current = currentLang;
  const [isOpen, setIsOpen] = useState(false);
  const storageWrite = useRef<Promise<void>>(Promise.resolve());
  const resolvedTheme = mergeTheme<ILangToggleTheme>(langToggleTheme, theme);

  const currentLabel =
    languages.find((language) => language.code === currentLang)?.label ?? currentLang;
  const resolvedFill: ElementFill = fill ?? (borders ? "outline" : "clear");
  const borderClass = borders ? resolvedTheme.border : "";
  const baseClass = mode === "full" ? resolvedTheme.full : resolvedTheme.icon;
  const elementClass = `${baseClass} ${borderClass} ${className}`.trim();

  const toggleDropdown = useCallback((): void => {
    setIsOpen((open) => !open);
  }, []);

  const closeDropdown = useCallback((): void => {
    setIsOpen(false);
  }, []);

  const selectLanguage = useCallback(
    (code: string): Promise<void> => {
      if (code === currentLangRef.current) {
        setIsOpen(false);
        return Promise.resolve();
      }
      currentLangRef.current = code;
      translateService.use(code);
      storageWrite.current = storageWrite.current.then(async () => {
        await RgxStorage.set(DCF_LANG_STORAGE_KEY, code);
      });
      setIsOpen(false);
      return storageWrite.current;
    },
    [translateService]
  );

  return (
    <div className="relative">
      <DecafButton
        type="button"
        fill={resolvedFill}
        shape={mode === "full" ? "rounded-lg" : shape}
        color="dark"
        size={size}
        className={elementClass}
        ariaLabel="component.lang_toggle.change_language"
        ariaExpanded={isOpen}
        onClick={toggleDropdown}
      >
        {mode === "full" ? (
          <>
            <span className="text-sm font-medium">{currentLabel}</span>
            <DecafIcon name="chevron-down" size={16} />
          </>
        ) : (
          <DecafIcon name="language" size={20} />
        )}
      </DecafButton>

      <DecafDropdown isOpen={isOpen} onClose={closeDropdown}>
        {languages.map((language) => (
          <DecafDropdownItem
            key={language.code}
            className={
              language.code === currentLang
                ? "font-medium text-gray-900 dark:text-white"
                : ""
            }
            onClick={() => void selectLanguage(language.code)}
          >
            <span className="flex items-center gap-2">
              <DecafIcon
                name={language.code === currentLang ? "check" : "language"}
                size={16}
              />
              {language.label}
            </span>
          </DecafDropdownItem>
        ))}
      </DecafDropdown>
    </div>
  );
}
