/**
 * @module lib/components/form-elements/select/select-combobox
 * @description Shared combobox state, keyboard model, search and overlay wiring of the select pickers.
 * @summary Replaces the Angular inheritance shared by `DcfSelectComponent` and
 * `DcfMultiSelectComponent` with one React hook: {@link useRgxCombobox}. It owns the open state,
 * the active option index, the search term, the filtered option list, the trigger and panel refs
 * (promoted through {@link useRgxOverlayPanel}) and every keyboard handler the single and multi
 * select consume.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRgxOverlayPanel } from "../../../hooks/useRgxOverlayPanel.js";
import type { SelectOption } from "../../../hooks/useRgxSelectorField.js";
import { SELECT_SEARCH_THRESHOLD } from "./theme.js";

/**
 * @description Options accepted by {@link useRgxCombobox}.
 * @summary Carries the control id, the disabled/readonly gate, the resolved option list, the
 * rendered-text mapper, the value comparator and the opening active-index resolver, plus the
 * open and dismiss callbacks emitted by the panel toggle.
 * @interface IRgxComboboxOptions
 * @memberOf module:lib/components/form-elements/select/select-combobox
 */
export interface IRgxComboboxOptions {
  /** @description Id of the trigger control; base of the listbox and option ids. */
  inputId: string;
  /** @description Disables opening the panel; default `false`. */
  disabled?: boolean;
  /** @description Prevents opening the panel in readonly state; default `false`. */
  readonly?: boolean;
  /** @description Resolved options rendered by the panel. */
  options: readonly SelectOption[];
  /** @description Returns the rendered text of an option (translated when applicable). */
  labelOf: (option: SelectOption) => string;
  /** @description Compares two option values. */
  compareValues: (a: unknown, b: unknown) => boolean;
  /** @description Resolves the active option index when the panel opens. */
  initialActiveIndex: () => number;
  /** @description Called after the panel opens. */
  onOpen?: () => void;
  /** @description Called after the panel closes. */
  onDismiss?: () => void;
}

/**
 * @description Result returned by {@link useRgxCombobox}.
 * @summary Exposes the combobox state fields, the trigger, panel and search refs, the accessible
 * ids and the toggle, move, select, search and close handlers shared by the select pickers.
 * @interface IRgxCombobox
 * @memberOf module:lib/components/form-elements/select/select-combobox
 */
export interface IRgxCombobox {
  /** @description Whether the panel is open. */
  isOpen: boolean;
  /** @description Index, in `visibleOptions`, of the keyboard-active option. */
  activeIndex: number;
  /** @description Current search term typed in the panel search box. */
  searchTerm: string;
  /** @description Whether the panel renders its search box (more than six options). */
  searchable: boolean;
  /** @description Options matching the search term (the full list while the term is empty). */
  visibleOptions: SelectOption[];
  /** @description Ref attached to the `role="combobox"` trigger element. */
  comboboxRef: React.RefObject<HTMLElement | null>;
  /** @description Ref callback of the panel element, promoted through `useRgxOverlayPanel`. */
  panelRef: (panel: HTMLElement | null) => void;
  /** @description Ref attached to the panel search box input. */
  searchRef: React.RefObject<HTMLInputElement | null>;
  /** @description Id of the keyboard-active option row (`${inputId}-option-${activeIndex}`). */
  activeOptionId: string;
  /** @description Id of the listbox panel (`${inputId}-listbox`). */
  listboxId: string;
  /** @description Toggles the panel (guarded by disabled and readonly) emitting open/dismiss. */
  toggleDropdown(): void;
  /** @description Opens the panel without toggling when already open. */
  openDropdown(emit?: boolean): void;
  /** @description Closes the panel, optionally emitting dismiss. */
  closeDropdown(emit?: boolean): void;
  /** @description Moves the active option by one step with wrap-around. */
  moveActive(delta: number): void;
  /** @description Jumps the active option to the given index, clamped to the list bounds. */
  setActive(index: number): void;
  /** @description Handles Enter on the trigger or search box, returning the selected value. */
  handleTriggerEnter(event: { preventDefault(): void }): unknown;
  /** @description Handles ArrowDown/ArrowUp on the trigger or search box. */
  handleTriggerArrow(event: { preventDefault(): void }, delta: number): void;
  /** @description Closes the panel on Escape and refocuses the trigger. */
  handleEscape(): void;
  /** @description Closes the panel on Tab without trapping focus. */
  handleTab(): void;
  /** @description Closes the panel when focus leaves the combobox wrapper. */
  handleFocusOut(
    event: React.FocusEvent<HTMLElement> & { currentTarget: HTMLElement }
  ): void;
  /** @description Filters the options by the text typed in the search box. */
  handleSearch(event: React.FormEvent<HTMLInputElement>): void;
  /** @description Returns the active option value, or `undefined` when the list is empty. */
  selectActive(): unknown;
}

/**
 * @description Shared combobox hook of the select and multi-select components.
 * @summary Computes the filtered option list (case-insensitive on `labelOf`, equals the full list
 * while the trimmed term is empty), decides whether the panel is searchable (more than
 * {@link SELECT_SEARCH_THRESHOLD} options), starts the active index from `initialActiveIndex` on
 * open, clears the search term on close, promotes the panel through `useRgxOverlayPanel` with
 * align `auto`, placement `auto` and `matchWidth: false`, focuses the search box on open and
 * exposes the keyboard model shared by both pickers. Disabled or readonly controls never open.
 * @param {IRgxComboboxOptions} options - Control id, options, comparators and callbacks.
 * @return {IRgxCombobox} The combobox hook surface.
 * @memberOf module:lib/components/form-elements/select/select-combobox
 * @example
 * ```tsx
 * const combobox = useRgxCombobox({ inputId, options, labelOf, compareValues, initialActiveIndex });
 * ```
 */
export function useRgxCombobox(options: IRgxComboboxOptions): IRgxCombobox {
  const {
    inputId,
    disabled = false,
    readonly = false,
    options: optionList,
    labelOf,
    initialActiveIndex,
    onOpen,
    onDismiss,
  } = options;
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndexState] = useState(0);
  const [searchTerm, setSearchTerm] = useState("");
  const comboboxRef = useRef<HTMLElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

  const list = optionList as SelectOption[];
  const searchable = list.length > SELECT_SEARCH_THRESHOLD;
  const term = searchTerm.trim().toLowerCase();
  const visibleOptions = term
    ? list.filter((option) => labelOf(option).toLowerCase().includes(term))
    : list;

  const panelRef = useRgxOverlayPanel({
    open: isOpen,
    anchor: comboboxRef,
    align: "auto",
    placement: "auto",
    matchWidth: false,
  });

  useEffect(() => {
    if (!isOpen || !searchable) return;
    searchRef.current?.focus();
  }, [isOpen, searchable]);

  const openDropdown = useCallback(
    (emit = true): void => {
      if (disabled || readonly) return;
      if (isOpen) return;
      setActiveIndexState(Math.max(0, initialActiveIndex()));
      setIsOpen(true);
      if (emit) onOpen?.();
    },
    [disabled, readonly, isOpen, initialActiveIndex, onOpen]
  );

  const closeDropdown = useCallback(
    (emit = true): void => {
      if (!isOpen) {
        if (emit) onDismiss?.();
        return;
      }
      setSearchTerm("");
      setIsOpen(false);
      if (emit) onDismiss?.();
    },
    [isOpen, onDismiss]
  );

  const toggleDropdown = useCallback((): void => {
    if (disabled || readonly) return;
    if (isOpen) closeDropdown(true);
    else openDropdown(true);
  }, [disabled, readonly, isOpen, closeDropdown, openDropdown]);

  const moveActive = useCallback(
    (delta: number): void => {
      const count = visibleOptions.length;
      if (!count) return;
      setActiveIndexState((current) => (current + delta + count) % count);
    },
    [visibleOptions.length]
  );

  const setActive = useCallback(
    (index: number): void => {
      const count = visibleOptions.length;
      if (!count) return;
      setActiveIndexState(Math.min(Math.max(index, 0), count - 1));
    },
    [visibleOptions.length]
  );

  const selectActive = useCallback((): unknown => {
    const option = visibleOptions[activeIndex];
    return option ? option.value : undefined;
  }, [visibleOptions, activeIndex]);

  const handleTriggerEnter = useCallback(
    (event: { preventDefault(): void }): unknown => {
      if (isOpen) {
        event.preventDefault();
        return selectActive();
      }
      toggleDropdown();
      return undefined;
    },
    [isOpen, selectActive, toggleDropdown]
  );

  const handleTriggerArrow = useCallback(
    (event: { preventDefault(): void }, delta: number): void => {
      event.preventDefault();
      if (isOpen) moveActive(delta);
      else toggleDropdown();
    },
    [isOpen, moveActive, toggleDropdown]
  );

  const handleEscape = useCallback((): void => {
    if (isOpen) closeDropdown(true);
    const trigger = comboboxRef.current;
    trigger?.focus();
    if (
      trigger &&
      document.activeElement !== trigger &&
      typeof requestAnimationFrame === "function"
    ) {
      requestAnimationFrame(() => comboboxRef.current?.focus());
    }
  }, [isOpen, closeDropdown]);

  const handleTab = useCallback((): void => {
    if (isOpen) closeDropdown(true);
  }, [isOpen, closeDropdown]);

  const handleFocusOut = useCallback(
    (
      event: React.FocusEvent<HTMLElement> & { currentTarget: HTMLElement }
    ): void => {
      const next = event.relatedTarget as Node | null;
      if (isOpen && !event.currentTarget.contains(next)) closeDropdown(true);
    },
    [isOpen, closeDropdown]
  );

  const handleSearch = useCallback(
    (event: React.FormEvent<HTMLInputElement>): void => {
      setSearchTerm(event.currentTarget.value);
      setActiveIndexState(0);
    },
    []
  );

  return {
    isOpen,
    activeIndex,
    searchTerm,
    searchable,
    visibleOptions,
    comboboxRef,
    panelRef,
    searchRef,
    activeOptionId: `${inputId}-option-${activeIndex}`,
    listboxId: `${inputId}-listbox`,
    toggleDropdown,
    openDropdown,
    closeDropdown,
    moveActive,
    setActive,
    handleTriggerEnter,
    handleTriggerArrow,
    handleEscape,
    handleTab,
    handleFocusOut,
    handleSearch,
    selectActive,
  };
}
