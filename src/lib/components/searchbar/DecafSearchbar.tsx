/**
 * @module lib/components/searchbar
 * @description Searchbar component module.
 * @summary Exposes {@link DecafSearchbar}, a configurable search input with debounced
 * emissions, clear/cancel handling, a translated model-aware placeholder, an optional
 * ⌘K/Ctrl+K shortcut badge and optional global window event emission.
 */
import React, {
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { Model } from "@decaf-ts/decorator-validation";
import { getModelAndRepository } from "../../engine/helpers.js";
import type { IRgxNode } from "../../engine/interfaces.js";
import { useTranslate } from "../../services/RgxContext.js";
import {
  getWindow,
  mergeTheme,
  windowEventEmitter,
  type ThemeOverride,
} from "../../utils/helpers.js";
import type { InputFieldSize } from "../../shared/types.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type { DebounceReturnType, ISearchbarTheme } from "./theme.js";
import { searchbarTheme } from "./theme.js";

/**
 * @description Imperative handle exposed by {@link DecafSearchbar} through its React 19 `ref`.
 * @summary Mirrors the for-angular template methods `search`, `setFocus`, `handleClear` and
 * `handleCancel` so hosts can drive the searchbar programmatically.
 * @interface DecafSearchbarHandle
 * @memberOf module:for-react
 */
export interface DecafSearchbarHandle {
  /** @description Emits the current input value, or `undefined` when empty. */
  search(): void;
  /** @description Focuses the input and selects its text. */
  setFocus(): void;
  /** @description Empties the input, cancels any debounce and emits `undefined`. */
  handleClear(): void;
  /** @description Runs `handleClear` and blurs the input. */
  handleCancel(): void;
}

/**
 * @description Public props accepted by {@link DecafSearchbar}.
 * @summary Keeps the for-angular searchbar input names, defaults and unions; the `searchEvent`
 * output becomes the `onSearch` callback and the `isVisible` model is written through
 * `onIsVisibleChange`. `model`/`name` drive the translated search-by placeholder.
 * @interface DecafSearchbarProps
 * @memberOf module:for-react
 */
export interface DecafSearchbarProps {
  /** @description Consumer theme override merged one level deep over {@link searchbarTheme}. */
  theme?: ThemeOverride<ISearchbarTheme>;
  /** @description Autocomplete attribute of the input; default `"off"`. */
  autocomplete?: string;
  /** @description Autocorrect attribute (API parity); default `"off"`. */
  autocorrect?: "on" | "off";
  /** @description Animation flag (API parity); default `true`. */
  animated?: boolean;
  /** @description Cancel button label; default `"Cancel"`. */
  buttonCancelText?: string;
  /** @description Deprecated API-compatibility stub; clear always renders the Tabler `x` icon. */
  clearIcon?: string;
  /** @description Deprecated API-compatibility stub; the shell is Tailwind-styled. */
  color?: string;
  /** @description Debounce delay in milliseconds before each emission; default `500`. */
  debounce?: number;
  /** @description Disables the input; default `false`. */
  disabled?: boolean;
  /** @description Hint for which enter key the virtual keyboard shows. */
  enterkeyhint?: "search" | "enter" | "done" | "go" | "next" | "previous" | "send";
  /** @description Input mode hint. */
  inputmode?: "text" | "search" | "none" | "email" | "tel" | "url" | "numeric" | "decimal";
  /** @description Placeholder override (catalog key or literal); unbound resolves the translated fallback. */
  placeholder?: string;
  /** @description Tabler icon name of the leading icon; default `"search-outline"`. */
  searchIcon?: string;
  /** @description When the cancel button renders: `"always"`, `"focus"` or `"never"`; default `"never"`. */
  showCancelButton?: "always" | "focus" | "never";
  /** @description Shell and input size preset; default `"default"`. */
  size?: InputFieldSize;
  /** @description Shows the ⌘K badge and enables Ctrl/Cmd+K focus; default `false`. */
  showShortcutBadge?: boolean;
  /** @description When the clear button renders: `"always"`, `"focus"` or `"never"`; default `"focus"`. */
  showClearButton?: "always" | "focus" | "never";
  /** @description Never renders the clear button, whatever the input text; default `false`. */
  disableClear?: boolean;
  /** @description Enables browser spellcheck; default `false`. */
  spellcheck?: boolean;
  /** @description Native input type; default `"search"`. */
  type?: "number" | "text" | "search" | "email" | "password" | "tel" | "url";
  /** @description Query keys (API parity); default `"name"`. */
  queryKeys?: string | string[];
  /** @description Visibility model flipped by `toggleSearchbarVisibility`; default `false`. */
  isVisible?: boolean;
  /** @description Controlled value mirrored into the input without emitting; optional. */
  value?: string;
  /** @description Wrapper toggle (API parity); default `false`. */
  wrapper?: boolean;
  /** @description Wrapper color (API parity); default `"primary"`. */
  wrapperColor?: string;
  /** @description Also dispatches a `searchbarEvent` window event per emission; default `true`. */
  emitEventToWindow?: boolean;
  /** @description Model instance (or decorated constructor) driving the search-by placeholder. */
  model?: unknown;
  /** @description Registered model name driving the search-by placeholder. */
  name?: string;
  /** @description Whether `placeholder` goes through translation; default `true`. */
  translatable?: boolean;
  /** @description Optional locale identifier; defaults to `component.searchbar`. */
  locale?: string;
  /** @description Additional classes appended to the wrapper. */
  className?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Optional engine node handle that receives the `searchEvent` output. */
  node?: IRgxNode;
  /** @description React 19 ref exposing the imperative handle. */
  ref?: React.Ref<DecafSearchbarHandle>;
  /** @description Emits the debounced search value, or `undefined` when empty. */
  onSearch?: (value: string | undefined) => void;
  /** @description Emits the new visibility whenever `toggleSearchbarVisibility` flips it. */
  onIsVisibleChange?: (isVisible: boolean) => void;
}

/**
 * @description Resolves the searchable field labels of the bound model.
 * @summary Uses `Model.defaultQueryAttributes` for a registered `name` first and the bound
 * `model` instance otherwise; returns an empty list when no model resolves.
 * @param {string | undefined} name - Registered model name.
 * @param {unknown} model - Bound model instance or constructor.
 * @return {string[]} Searchable attribute names, primary key excluded.
 * @function resolveSearchIndexes
 * @memberOf module:for-react
 */
function resolveSearchIndexes(
  name: string | undefined,
  model: unknown
): string[] {
  let indexes: string[] = [];
  if (name) {
    const repo = getModelAndRepository(name);
    if (repo) indexes = Model.defaultQueryAttributes(repo.model);
  }
  if (!indexes.length && model)
    indexes = Model.defaultQueryAttributes(model as Model);
  return indexes;
}

/**
 * @description Strips the Tabler size suffix from the configured icon name.
 * @summary Removes a trailing `-outline`, `-sharp` or `-filled` suffix and falls back to
 * `search` when the result is empty.
 * @param {string | undefined} icon - Configured icon name.
 * @return {string} The base Tabler icon name.
 * @function resolveSearchIcon
 * @memberOf module:for-react
 */
function resolveSearchIcon(icon: string | undefined): string {
  return (icon ?? "search").replace(/-(outline|sharp|filled)$/, "") || "search";
}

/**
 * @description Search input with debounced emissions, clear/cancel controls and a model-aware
 * translated placeholder.
 * @summary Renders one `.dcf-searchbar-shell` with its own native `<input>` (no
 * `ion-searchbar`), the leading 18px icon, the start clear strip while the input has text and
 * `disableClear` is false, the optional shortcut badge and cancel row. Typing re-arms the
 * debounce and emits `onSearch` only when the value changed (empty emits `undefined`); clear
 * and `search()` emit immediately; each accepted emission optionally dispatches one
 * `searchbarEvent` window event. The `toggleSearchbarVisibility` window event flips `isVisible`
 * and focuses the input after 125 ms; Ctrl/Cmd+K focuses and selects the input with the badge.
 * @param {DecafSearchbarProps} props - Input, placeholder, visibility, theme and event props.
 * @returns {React.ReactElement} The rendered searchbar.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafSearchbar model={User} debounce={300} onSearch={(term) => load(term)} />
 * ```
 */
export function DecafSearchbar({
  theme,
  autocomplete = "off",
  buttonCancelText = "Cancel",
  debounce = 500,
  disabled = false,
  enterkeyhint = "enter",
  inputmode = "search",
  placeholder,
  searchIcon,
  showCancelButton = "never",
  size = "default",
  showShortcutBadge = false,
  showClearButton = "focus",
  disableClear = false,
  spellcheck = false,
  type = "search",
  isVisible = false,
  value,
  emitEventToWindow = true,
  model,
  name,
  translatable = true,
  locale: localeProp,
  className = "",
  uid,
  node,
  ref,
  onSearch,
  onIsVisibleChange,
}: DecafSearchbarProps): React.ReactElement {
  const translate = useTranslate();
  const locale = localeProp ?? "component.searchbar";
  const resolvedTheme = mergeTheme<ISearchbarTheme>(searchbarTheme, theme);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceTimerRef = useRef<DebounceReturnType>(undefined);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const currentValueRef = useRef<string | undefined>(undefined);
  const inputValueRef = useRef<string>("");
  const isVisibleRef = useRef<boolean>(isVisible);
  const [inputValue, setInputValue] = useState<string>("");
  const [isFocused, setIsFocused] = useState<boolean>(false);

  const indexes = useMemo(
    () => resolveSearchIndexes(name, model),
    [name, model]
  );

  const fallbackPlaceholder = useMemo(() => {
    let phrase = translate("component.searchbar.search");
    if (indexes.length) {
      let fields = "";
      for (const index of indexes) {
        let labelKey = locale;
        if (!labelKey?.includes(index)) labelKey = `${locale}.${index}.label`;
        const label = translate(labelKey);
        const fieldLabel = !label || label.includes(".") ? index : label;
        fields = fields ? `${fields}, ${fieldLabel}` : fieldLabel;
      }
      phrase = translate("component.searchbar.search_by", { "0": fields });
    }
    return phrase;
  }, [translate, locale, indexes]);

  const resolvedPlaceholder = placeholder ?? fallbackPlaceholder;
  const placeholderText =
    translatable && placeholder ? translate(placeholder) : resolvedPlaceholder;
  const ariaLabel =
    placeholderText || translate("component.searchbar.search");
  const resolvedSearchIcon = resolveSearchIcon(searchIcon);
  const showClear =
    !disableClear && inputValue.length > 0 && showClearButton !== "never";
  const showCancel =
    showCancelButton === "always" ||
    (isFocused && showCancelButton === "focus");

  useEffect(() => {
    if (value === undefined) return;
    if (value === inputValueRef.current) return;
    if (debounceTimerRef.current !== undefined) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = undefined;
    }
    inputValueRef.current = value;
    setInputValue(value);
    currentValueRef.current = value.length ? value : undefined;
  }, [value]);

  useEffect(() => {
    isVisibleRef.current = isVisible;
  }, [isVisible]);

  const focusInput = (): void => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    input.select();
  };

  useEffect(() => {
    const win = typeof window !== "undefined" ? window : getWindow();
    if (!win?.addEventListener) return;
    const handler = (): void => {
      const next = !isVisibleRef.current;
      isVisibleRef.current = next;
      onIsVisibleChange?.(next);
      if (next && inputRef.current) {
        if (focusTimerRef.current !== undefined)
          clearTimeout(focusTimerRef.current);
        focusTimerRef.current = setTimeout(() => {
          const input = inputRef.current;
          if (!input) return;
          input.focus();
          input.select();
        }, 125);
      }
    };
    win.addEventListener("toggleSearchbarVisibility", handler as EventListener);
    return () => {
      win.removeEventListener(
        "toggleSearchbarVisibility",
        handler as EventListener
      );
    };
  }, [onIsVisibleChange]);

  useEffect(() => {
    if (!showShortcutBadge) return;
    const win = typeof window !== "undefined" ? window : getWindow();
    if (!win?.addEventListener) return;
    const handler = (event: KeyboardEvent): void => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k")
        return;
      event.preventDefault();
      focusInput();
    };
    win.addEventListener("keydown", handler);
    return () => win.removeEventListener("keydown", handler);
  }, [showShortcutBadge]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== undefined)
        clearTimeout(debounceTimerRef.current);
      if (focusTimerRef.current !== undefined)
        clearTimeout(focusTimerRef.current);
    };
  }, []);

  const emitEvent = (next: string | undefined): void => {
    onSearch?.(next);
    node?.emit("searchEvent", next);
    if (emitEventToWindow) windowEventEmitter("searchbarEvent", { value: next });
  };

  const updateInputValue = (next: string): void => {
    inputValueRef.current = next;
    setInputValue(next);
  };

  const handleNativeInput = (
    event: React.ChangeEvent<HTMLInputElement>
  ): void => {
    const raw = event.target.value;
    const next = raw.length ? raw : undefined;
    updateInputValue(raw);
    if (debounceTimerRef.current !== undefined)
      clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = window.setTimeout(() => {
      if (next === currentValueRef.current) return;
      currentValueRef.current = next;
      emitEvent(currentValueRef.current);
    }, debounce);
  };

  const handleClear = (): void => {
    currentValueRef.current = undefined;
    updateInputValue("");
    if (debounceTimerRef.current !== undefined) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = undefined;
    }
    emitEvent(undefined);
  };

  const handleCancel = (): void => {
    handleClear();
    inputRef.current?.blur();
  };

  const search = (): void => {
    const next = inputValueRef.current.length
      ? inputValueRef.current
      : undefined;
    currentValueRef.current = next;
    emitEvent(next);
  };

  const preventEnter = (event: React.KeyboardEvent): void => {
    if (event.key === "Enter") event.preventDefault();
  };

  const apiRef = useRef<DecafSearchbarHandle | null>(null);
  const handle: DecafSearchbarHandle = {
    search,
    setFocus: focusInput,
    handleClear,
    handleCancel,
  };
  apiRef.current = handle;

  useImperativeHandle(ref, () => handle);

  useEffect(() => {
    if (!node?.expose) return;
    return node.expose({
      search: () => apiRef.current?.search(),
      setFocus: () => apiRef.current?.setFocus(),
      handleClear: () => apiRef.current?.handleClear(),
      handleCancel: () => apiRef.current?.handleCancel(),
    });
  }, [node]);

  const shellClass = `${resolvedTheme.shell} ${resolvedTheme.size[size].shell}`;
  const inputClass = [
    resolvedTheme.input,
    resolvedTheme.size[size].input,
    showClear ? resolvedTheme.inputClearable : "",
    showShortcutBadge ? resolvedTheme.inputBadge : "",
  ]
    .filter(Boolean)
    .join(" ");
  const iconClass = [
    resolvedTheme.icon,
    showClear ? resolvedTheme.iconClearable : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      id={uid}
      className={`dcf-searchbar-component ${className}`.trim()}
    >
      <div className={shellClass}>
        <DecafIcon
          name={resolvedSearchIcon}
          size={18}
          className={iconClass}
          ariaLabel=""
        />
        <input
          ref={inputRef}
          className={inputClass}
          type={type ?? "search"}
          placeholder={placeholderText}
          aria-label={ariaLabel}
          value={inputValue}
          disabled={disabled}
          spellCheck={spellcheck}
          autoComplete={autocomplete ?? "off"}
          enterKeyHint={enterkeyhint}
          inputMode={inputmode}
          onChange={handleNativeInput}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          onKeyUp={preventEnter}
        />
        {showShortcutBadge ? (
          <div className={resolvedTheme.shortcutBadge}>
            <span>⌘</span>
            <span>K</span>
          </div>
        ) : null}
        {showClear ? (
          <button
            type="button"
            onClick={handleClear}
            onKeyUp={preventEnter}
            className={resolvedTheme.clearButton}
            aria-label={translate("component.searchbar.clear")}
          >
            <DecafIcon name="x" size={18} />
          </button>
        ) : null}
      </div>
      {showCancel ? (
        <div className={resolvedTheme.cancelRow}>
          <button
            type="button"
            onClick={handleCancel}
            onKeyUp={preventEnter}
            className={resolvedTheme.cancelButton}
          >
            {buttonCancelText}
          </button>
        </div>
      ) : null}
    </div>
  );
}
