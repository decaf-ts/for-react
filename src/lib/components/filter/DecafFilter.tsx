/**
 * @module lib/components/filter
 * @description Filter component module.
 * @summary Exposes {@link DecafFilter}, a three-step filter builder (index → condition →
 * value) with suggestion dropdown, removable chips, a sort picker and an embedded
 * {@link DecafSearchbar} fallback. It emits `IFilterQuery` envelopes through `onFilter` for
 * repository queries.
 */
import React, {
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { OrderDirection } from "@decaf-ts/core";
import { Model } from "@decaf-ts/decorator-validation";
import { IonChip } from "@ionic/react";
import { getModelAndRepository } from "../../engine/helpers.js";
import type {
  IFilterQuery,
  IFilterQueryItem,
  IRgxNode,
} from "../../engine/interfaces.js";
import type { IRgxChangeEventDetail } from "../../engine/form-field-config.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { getWindowWidth, mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import { DecafSelect } from "../form-elements/select/DecafSelect.js";
import { DecafSearchbar } from "../searchbar/DecafSearchbar.js";
import type { IFilterTheme } from "./theme.js";
import { filterTheme } from "./theme.js";

/** @description Default comparison conditions offered by the filter builder at step 2. */
const DEFAULT_FILTER_CONDITIONS: string[] = [
  "Equal",
  "Contains",
  "Not Contains",
  "Greater Than",
  "Less Than",
  "Not Equal",
];

/** @description Mutable builder state kept in a ref so timers and listeners read live values. */
interface FilterBuilderState {
  options: string[];
  filteredOptions: string[];
  activeOptionIndex: number;
  filterValue: IFilterQueryItem[];
  lastFilter: IFilterQueryItem;
  step: number;
  dropdownOpen: boolean;
  sortValue: string;
  sortDirection: OrderDirection;
  value: string;
  inputDisabled: boolean;
  windowWidth: number;
}

/**
 * @description Imperative handle exposed by {@link DecafFilter} through its React 19 `ref`.
 * @summary Mirrors the for-angular builder methods so hosts can drive selections, submission
 * and resets programmatically.
 * @interface DecafFilterHandle
 * @memberOf module:for-react
 */
export interface DecafFilterHandle {
  /** @description Selects an option from the current step of the builder. */
  selectOption(value: string): void;
  /** @description Adds a value to the current step; `fromKeyboard` mirrors an Enter key press. */
  addFilter(value: string, fromKeyboard?: boolean): void;
  /** @description Emits a copy of the complete committed filters plus the sort envelope. */
  submit(): void;
  /** @description Clears the builder state and schedules a submit after 100 ms unless disabled. */
  reset(submitAfterReset?: boolean): void;
  /** @description Cancels the in-progress draft without touching committed filters. */
  cancelDraft(): void;
  /** @description Removes the committed filter at the given position. */
  removeFilter(index: number): void;
  /** @description Restores the full suggestion list and clears the input text. */
  restoreSuggestions(): void;
}

/**
 * @description Public props accepted by {@link DecafFilter}.
 * @summary Keeps the for-angular filter input names, defaults and unions; the `filterEvent`
 * and `searchEvent` outputs become the `onFilter`/`onSearch` callbacks and the `sortDirection`
 * model is written through `onSortDirectionChange`.
 * @interface DecafFilterProps
 * @memberOf module:for-react
 */
export interface DecafFilterProps {
  /** @description Consumer theme override merged one level deep over {@link filterTheme}. */
  theme?: ThemeOverride<IFilterTheme>;
  /** @description Allows more than one committed filter; default `true`. */
  multiple?: boolean;
  /** @description Comparison conditions offered at step 2; defaults to the six reference entries. */
  conditions?: string[];
  /** @description Caller-provided sort entries merged with the translated model indexes; default `[]`. */
  sortOptions?: { label: string; value: string }[];
  /** @description Hides the sort select and direction toggle; default `false`. */
  disableSort?: boolean;
  /** @description Current sort direction; default `OrderDirection.ASC`. */
  sortDirection?: OrderDirection;
  /** @description Model instance or class whose indexes feed the builder and sort options. */
  model?: unknown;
  /** @description Locale anchor name; default `"FilterComponent"` (locale `component.filter`). */
  name?: string;
  /** @description Optional locale identifier; defaults to `component.filter`. */
  locale?: string;
  /** @description Controlled input text mirrored into the builder input; optional. */
  value?: string;
  /** @description Additional classes appended to the builder wrapper. */
  className?: string;
  /** @description Optional generated unique id used for the input and listbox ids. */
  uid?: string;
  /** @description Optional engine node handle that receives the emitted outputs. */
  node?: IRgxNode;
  /** @description React 19 ref exposing the imperative handle. */
  ref?: React.Ref<DecafFilterHandle>;
  /** @description Emits the filter and sort envelope, query `undefined` when no filter is committed. */
  onFilter?: (query: IFilterQuery | undefined) => void;
  /** @description Re-emits the embedded searchbar term unchanged. */
  onSearch?: (value: string) => void;
  /** @description Emits the new direction whenever the direction toggle flips it. */
  onSortDirectionChange?: (direction: OrderDirection) => void;
}

/**
 * @description Three-step filter builder with suggestion dropdown, chips, sort picker and
 * embedded searchbar fallback.
 * @summary Focusing the input opens the dropdown with the resolved model indexes; selecting an
 * index then a condition then typing a value and pressing Enter commits `{ index, condition,
 * value }`, resets the step and refocuses the input. Committed filters render as `IonChip`
 * rows with positional removal; while building, non-removable `dcf-filter-draft` chips render
 * after them. `submit()` emits a copy of complete committed filters plus the sort envelope;
 * with no indexes only the embedded {@link DecafSearchbar} renders while the builder wrapper
 * carries `dcf-hidden`.
 * @param {DecafFilterProps} props - Builder, sort, model, theme and event props.
 * @returns {React.ReactElement} The rendered filter toolbar.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafFilter model={Category} multiple onFilter={(query) => load(query)} />
 * ```
 */
export function DecafFilter({
  theme,
  multiple = true,
  conditions = DEFAULT_FILTER_CONDITIONS,
  sortOptions = [],
  disableSort = false,
  sortDirection: sortDirectionProp,
  model,
  name = "FilterComponent",
  locale: localeProp,
  value: valueProp,
  className = "",
  uid: uidProp,
  node,
  ref,
  onFilter,
  onSearch,
  onSortDirectionChange,
}: DecafFilterProps): React.ReactElement {
  const base = useRgxBase({ name, locale: localeProp });
  const translate = base.translateKey;
  const isDarkMode = base.isDarkMode;
  const locale = base.locale || "component.filter";
  const resolvedTheme = mergeTheme<IFilterTheme>(filterTheme, theme);
  const generatedId = useId();
  const uid = uidProp || generatedId.replace(/[^a-zA-Z0-9_-]/g, "") || "filter";
  const inputRef = useRef<HTMLInputElement>(null);
  const propsRef = useRef({
    onFilter,
    onSearch,
    onSortDirectionChange,
    node,
  });
  propsRef.current = { onFilter, onSearch, onSortDirectionChange, node };
  const destroyedRef = useRef(false);
  const blurTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const blurClearTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const stateRef = useRef<FilterBuilderState | null>(null);
  if (!stateRef.current) {
    const initialSortValue = ((): string => {
      if (disableSort) return "id";
      const props = model ? getModelAndRepository(model as Model) : undefined;
      return props?.pk || "id";
    })();
    stateRef.current = {
      options: [],
      filteredOptions: [],
      activeOptionIndex: -1,
      filterValue: [],
      lastFilter: {},
      step: 1,
      dropdownOpen: false,
      sortValue: initialSortValue,
      sortDirection: sortDirectionProp ?? OrderDirection.ASC,
      value: valueProp ?? "",
      inputDisabled: false,
      windowWidth: typeof window !== "undefined" ? getWindowWidth() : 0,
    };
  }
  const state = stateRef.current;
  const [, setVersion] = useState(0);
  const touch = (): void => {
    setVersion((version) => version + 1);
  };

  const indexes = useMemo(() => {
    if (!model) return [];
    try {
      return Object.keys(Model.indexes(model as Model) || {});
    } catch {
      return [];
    }
  }, [model]);

  const modelName =
    (model as { constructor?: { name?: string } } | undefined)?.constructor
      ?.name || "";
  const translateSortKey = (optionValue: string): string => {
    const key = `${modelName ? modelName + "." : ""}${optionValue}`;
    return translate(key).replace(`${modelName}.`, "");
  };
  const mergedSortOptions = disableSort
    ? []
    : [
        ...sortOptions.map((option) => ({
          label: translateSortKey(option.value),
          value: option.value,
        })),
        ...indexes.map((optionValue) => ({
          label: translateSortKey(optionValue),
          value: optionValue,
        })),
      ];
  const sortSelectOptions = mergedSortOptions.map((option) => ({
    value: option.value,
    text: option.label,
  }));
  const getKeyTranslation = (key: string): string => {
    const option = mergedSortOptions.find((entry) => entry.value === key);
    return option ? option.label : key;
  };

  const submit = (): void => {
    if (destroyedRef.current) return;
    const current = stateRef.current as FilterBuilderState;
    const query = current.filterValue.filter(
      (item) =>
        item.index !== undefined &&
        item.condition !== undefined &&
        item.value !== undefined
    );
    const payload: IFilterQuery = {
      query: query.length > 0 ? [...query] : undefined,
      sort: {
        value: current.sortValue,
        direction: current.sortDirection,
      },
    };
    propsRef.current.onFilter?.(payload);
    propsRef.current.node?.emit("filterEvent", payload);
    if (current.filterValue.length === 0) current.options = [];
    touch();
  };

  const reset = (submitAfterReset = true): void => {
    state.options = [];
    state.filteredOptions = [];
    state.filterValue = [];
    state.step = 1;
    state.lastFilter = {};
    state.value = "";
    state.inputDisabled = false;
    touch();
    if (submitAfterReset) {
      if (resetTimerRef.current !== undefined)
        clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => {
        submit();
      }, 100);
    }
  };

  const clear = (_value?: string): void => {
    state.filterValue = [];
    if (!_value) reset();
    touch();
  };

  const getOptionsForStep = (step: number): string[] => {
    switch (step) {
      case 1:
        return indexes;
      case 2:
        return conditions;
      default:
        return [];
    }
  };

  const handleFocus = (options?: string[]): void => {
    const next = options && options.length ? options : getOptionsForStep(state.step);
    state.options = next;
    state.filteredOptions = next;
    state.dropdownOpen = true;
    state.activeOptionIndex = -1;
    touch();
  };

  const handleBlur = (): void => {
    state.dropdownOpen = false;
    touch();
    if (blurTimerRef.current !== undefined) clearTimeout(blurTimerRef.current);
    blurTimerRef.current = setTimeout(() => {
      if (!state.dropdownOpen && state.options.length) {
        if (blurClearTimerRef.current !== undefined)
          clearTimeout(blurClearTimerRef.current);
        blurClearTimerRef.current = setTimeout(() => {
          state.options = [];
          state.dropdownOpen = false;
          touch();
        }, 50);
      }
    }, 100);
  };

  const filterOptions = (value: string | null | undefined): string[] => {
    if (!value || value.length < 2) return state.options;
    const needle = value.toLowerCase();
    return state.options.filter((option) =>
      option.toLowerCase().includes(needle)
    );
  };

  const handleInput = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const nextValue = event.target.value;
    state.value = nextValue;
    state.filteredOptions = filterOptions(nextValue);
    state.activeOptionIndex = -1;
    touch();
  };

  const handleComboboxKeydown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ): void => {
    if (event.key === "Escape") {
      if (state.dropdownOpen) {
        event.preventDefault();
        state.options = [];
        state.filteredOptions = [];
        state.dropdownOpen = false;
        state.activeOptionIndex = -1;
        touch();
      }
      return;
    }
    const count = state.filteredOptions.length;
    if (
      !count ||
      !["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
    )
      return;
    event.preventDefault();
    state.dropdownOpen = true;
    if (event.key === "Home") state.activeOptionIndex = 0;
    else if (event.key === "End") state.activeOptionIndex = count - 1;
    else if (event.key === "ArrowDown")
      state.activeOptionIndex = (state.activeOptionIndex + 1) % count;
    else
      state.activeOptionIndex =
        state.activeOptionIndex <= 0 ? count - 1 : state.activeOptionIndex - 1;
    touch();
  };

  const addFilter = (
    rawValue: string,
    fromKeyboard: boolean
  ): void => {
    const value = rawValue.trim();
    if (fromKeyboard && !value) {
      inputRef.current?.blur();
      submit();
      return;
    }
    if (!multiple && state.filterValue.length > 0) {
      state.step = 1;
      state.options = [];
      touch();
      return;
    }
    if ((value && !fromKeyboard) || state.step === 3) {
      const filter: IFilterQueryItem = { ...state.lastFilter };
      switch (state.step) {
        case 1:
          filter.index = value;
          state.options = conditions;
          break;
        case 2:
          filter.condition = value;
          state.options = [];
          break;
        case 3:
          filter.value = value;
          state.options = indexes;
          break;
        default:
          break;
      }
      state.lastFilter = filter;
      if (state.step === 3) {
        state.step = 0;
        state.filterValue = [...state.filterValue, { ...filter }];
        state.lastFilter = {};
        state.value = "";
        if (inputRef.current) inputRef.current.value = "";
        if (!multiple) {
          state.inputDisabled = true;
          touch();
          inputRef.current?.blur();
          submit();
          return;
        }
      }
      state.step += 1;
      state.value = "";
      if (state.options.length) handleFocus(state.options);
      touch();
      inputRef.current?.focus();
    }
  };

  const selectOption = (value: string): void => {
    state.activeOptionIndex = -1;
    addFilter(value, false);
  };

  const handleEnter = (event: React.KeyboardEvent<HTMLInputElement>): void => {
    const activeOption = state.filteredOptions[state.activeOptionIndex];
    if (activeOption !== undefined) {
      event.preventDefault();
      state.activeOptionIndex = -1;
      selectOption(activeOption);
      return;
    }
    addFilter(state.value, true);
  };

  const restoreSuggestions = (): void => {
    state.filteredOptions = state.options;
    state.activeOptionIndex = -1;
    state.value = "";
    touch();
  };

  const removeFilter = (index: number): void => {
    state.value = "";
    state.filterValue = state.filterValue.filter((_, i) => i !== index);
    state.step = 1;
    state.lastFilter = {};
    state.inputDisabled = false;
    if (inputRef.current) {
      handleFocus(indexes);
      inputRef.current.focus();
    }
    touch();
  };

  const cancelDraft = (): void => {
    state.step = 1;
    state.lastFilter = {};
    state.options = [];
    state.filteredOptions = [];
    state.dropdownOpen = false;
    state.value = "";
    touch();
  };

  const onBackspace = (): void => {
    if (state.value !== "") return;
    if (state.step > 1) {
      cancelDraft();
    } else {
      reset();
    }
  };

  const handleSortDirectionChange = (): void => {
    state.sortDirection =
      state.sortDirection === OrderDirection.ASC
        ? OrderDirection.DSC
        : OrderDirection.ASC;
    propsRef.current.onSortDirectionChange?.(state.sortDirection);
    propsRef.current.node?.emit("sortDirectionChange", state.sortDirection);
    submit();
  };

  const handleSortChange = (detail: IRgxChangeEventDetail): void => {
    const next = String(detail.value);
    if (next !== state.sortValue) {
      state.sortValue = next;
      submit();
    }
  };

  const handleSearch = (value: string | undefined): void => {
    propsRef.current.onSearch?.(value as string);
    propsRef.current.node?.emit("searchEvent", value as string);
  };

  useEffect(() => {
    if (typeof valueProp !== "string") return;
    if (valueProp === state.value) return;
    state.value = valueProp;
    touch();
  }, [valueProp]);

  useEffect(() => {
    if (sortDirectionProp === undefined) return;
    if (sortDirectionProp === state.sortDirection) return;
    state.sortDirection = sortDirectionProp;
    touch();
  }, [sortDirectionProp]);

  useEffect(() => {
    destroyedRef.current = false;
    return () => {
      destroyedRef.current = true;
      for (const timer of [
        blurTimerRef.current,
        blurClearTimerRef.current,
        resetTimerRef.current,
        resizeTimerRef.current,
      ]) {
        if (timer !== undefined) clearTimeout(timer);
      }
    };
  }, []);

  useEffect(() => {
    const win = typeof window !== "undefined" ? window : undefined;
    if (!win?.addEventListener) return;
    const handler = (): void => {
      if (resizeTimerRef.current !== undefined)
        clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = setTimeout(() => {
        state.windowWidth = getWindowWidth();
        touch();
      }, 300);
    };
    win.addEventListener("resize", handler);
    return () => {
      win.removeEventListener("resize", handler);
      if (resizeTimerRef.current !== undefined)
        clearTimeout(resizeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const win = typeof window !== "undefined" ? window : undefined;
    if (!win?.addEventListener) return;
    const handler = (): void => clear();
    win.addEventListener("popstate", handler);
    return () => win.removeEventListener("popstate", handler);
  }, []);

  useImperativeHandle(ref, () => ({
    selectOption,
    addFilter: (value: string, fromKeyboard = false) =>
      addFilter(value, fromKeyboard),
    submit,
    reset,
    cancelDraft,
    removeFilter,
    restoreSuggestions,
  }));

  const onInputKeyDown = (
    event: React.KeyboardEvent<HTMLInputElement>
  ): void => {
    if (event.key === "Enter") handleEnter(event);
    handleComboboxKeydown(event);
    if (event.key === "Backspace") onBackspace();
  };

  const optionLabel = (key: string): string => {
    if (state.step === 2)
      return translate(
        `${locale}.operators.${key.toLowerCase().replace(" ", "_")}`
      );
    return getKeyTranslation(key);
  };

  const suggestionsVisible = state.dropdownOpen && state.options.length > 0;
  const activeOptionId =
    suggestionsVisible &&
    state.activeOptionIndex >= 0 &&
    state.activeOptionIndex < state.filteredOptions.length
      ? `${uid}-option-${state.activeOptionIndex}`
      : undefined;
  const statusText =
    state.dropdownOpen && state.filteredOptions.length === 0
      ? translate(`${locale}.no_suggestions`)
      : "";
  const placeholderText = translate(
    `${locale}${state.step === 3 ? ".type" : ".select"}`
  );
  const listboxId = `${uid}-listbox`;
  const dropdownClasses = `${resolvedTheme.dropdown}${suggestionsVisible ? " dcf-active" : ""}`;
  const inputClasses = resolvedTheme.toggle;

  const renderDropdown = (): React.ReactElement => (
    <div
      id={listboxId}
      role="listbox"
      className={dropdownClasses}
    >
      <div>
        {state.filteredOptions.length > 0 ? (
          state.filteredOptions.map((key, index) => (
            <div
              key={key}
              id={`${uid}-option-${index}`}
              role="option"
              aria-selected={state.activeOptionIndex === index}
              className={resolvedTheme.item}
              tabIndex={-1}
              onMouseDown={(event) => event.preventDefault()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  selectOption(key);
                }
              }}
              onClick={() => selectOption(key)}
            >
              {optionLabel(key)}
            </div>
          ))
        ) : (
          <div
            className={resolvedTheme.empty}
            onMouseDown={(event) => event.preventDefault()}
            onClick={restoreSuggestions}
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                restoreSuggestions();
              }
            }}
          >
            {translate(`${locale}.no_suggestions`)}
          </div>
        )}
      </div>
    </div>
  );

  const showIconsColor = !isDarkMode ? "dark" : "light";

  return (
    <>
      {!indexes.length ? (
        <DecafSearchbar model={model} onSearch={handleSearch} />
      ) : null}
      <div
        id={uidProp}
        className={`${resolvedTheme.componentWrap}${indexes.length ? "" : " dcf-hidden"}${className ? ` ${className}` : ""}`.trim()}
      >
        <div className={resolvedTheme.expandColumn}>
          <div className={resolvedTheme.filterBox}>
            <div className={resolvedTheme.inputRow}>
              {state.filterValue.map((filter, index) => (
                <React.Fragment key={`${index}-${filter.index ?? ""}`}>
                  {filter.index ? (
                    <IonChip outline>{filter.index}</IonChip>
                  ) : null}
                  {filter.condition ? (
                    <IonChip outline>{filter.condition}</IonChip>
                  ) : null}
                  {filter.value ? (
                    <IonChip outline className={resolvedTheme.valueChip}>
                      {filter.value}
                      <DecafIcon
                        name="ti-x"
                        button
                        size="small"
                        onClick={() => removeFilter(index)}
                        ariaLabel={translate(`${locale}.remove`)}
                      />
                    </IonChip>
                  ) : null}
                </React.Fragment>
              ))}
              {state.step > 1 && state.lastFilter.index ? (
                <IonChip outline className={resolvedTheme.draftChip}>
                  {state.lastFilter.index}
                </IonChip>
              ) : null}
              {state.step > 2 && state.lastFilter.condition ? (
                <IonChip outline className={resolvedTheme.draftChip}>
                  {state.lastFilter.condition}
                </IonChip>
              ) : null}
              <div className={resolvedTheme.inputWrap}>
                <input
                  ref={inputRef}
                  className={inputClasses}
                  value={state.value}
                  onChange={handleInput}
                  onKeyDown={onInputKeyDown}
                  onClick={() => handleFocus()}
                  onFocus={() => handleFocus()}
                  onBlur={handleBlur}
                  type="text"
                  id={`dcf-filter-field-${uid}`}
                  autoComplete="off"
                  aria-label={translate(`${locale}.search_label`)}
                  role="combobox"
                  aria-expanded={suggestionsVisible}
                  aria-controls={listboxId}
                  aria-autocomplete="list"
                  aria-activedescendant={activeOptionId}
                  placeholder={placeholderText}
                  disabled={state.inputDisabled}
                />
                <span className="sr-only" role="status">
                  {statusText}
                </span>
                {state.windowWidth >= 768 ? renderDropdown() : null}
              </div>
            </div>
            {state.filterValue.length > 0 ? (
              <div className={resolvedTheme.clearIcon}>
                <DecafIcon
                  button
                  size="small"
                  onClick={() => clear()}
                  name="ti-trash"
                  color={showIconsColor}
                  ariaLabel={translate(`${locale}.clear`)}
                />
              </div>
            ) : null}
            <div className={resolvedTheme.searchIcon}>
              <DecafIcon
                button
                size="small"
                onClick={() => submit()}
                name="ti-search"
                color={showIconsColor}
                ariaLabel={translate(`${locale}.search`)}
              />
            </div>
          </div>
          {state.windowWidth < 768 ? renderDropdown() : null}
        </div>
        {!disableSort ? (
          <div className={resolvedTheme.sortContainer}>
            <div className={resolvedTheme.sortGrid}>
              <div className={resolvedTheme.expandColumn}>
                <DecafSelect
                  name="sort"
                  uid={uid}
                  className={resolvedTheme.sortSelect}
                  value={state.sortValue}
                  options={sortSelectOptions}
                  placeholder={`${locale}.sort`}
                  onChange={(detail) => handleSortChange(detail)}
                />
              </div>
              <div className={resolvedTheme.sortAuto}>
                <DecafIcon
                  onClick={handleSortDirectionChange}
                  button
                  color={!isDarkMode ? "primary" : "light"}
                  name={
                    state.sortDirection === OrderDirection.DSC
                      ? "ti-arrow-down"
                      : "ti-arrow-up"
                  }
                  ariaLabel={translate(`${locale}.sort`)}
                />
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}
