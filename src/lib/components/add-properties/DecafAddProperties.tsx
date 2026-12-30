/**
 * @module lib/components/add-properties
 * @description Standalone key/value properties editor component module.
 * @summary Exposes {@link DecafAddProperties}, an editable list of property name/value rows
 * composed from the library {@link DecafInputField}, {@link DecafButton} and {@link DecafIcon}
 * controls, with add, edit and delete actions, optional read-only keys, per-row value drafts,
 * row-identifying accessible names, focus management, a polite live-region announcement and an
 * `objectBuildEvent` emitted through `onObjectBuild` and `node.emit`.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import type { IRgxNode } from "../../engine/interfaces.js";
import { useTranslate } from "../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../utils/helpers.js";
import { DecafButton } from "../button/DecafButton.js";
import { DecafLabel } from "../form-elements/label/DecafLabel.js";
import { DecafInputField } from "../form-elements/input-field/DecafInputField.js";
import { DecafIcon } from "../icon/DecafIcon.js";
import type {
  AddPropertiesFocusTarget,
  IAddPropertiesRow,
  IAddPropertiesTheme,
} from "./theme.js";
import { addPropertiesTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafAddProperties}.
 * @summary Keeps the for-angular add-properties input names and defaults while replacing the
 * Angular model writes and outputs with callback props and `node.emit`.
 * @interface DecafAddPropertiesProps
 * @memberOf module:for-react
 */
export interface DecafAddPropertiesProps {
  /** @description Node handle of the rendered engine node; receives `objectBuildEvent`. */
  node?: IRgxNode;
  /** @description Additional CSS classes appended to the root wrapper; default `""`. */
  className?: string;
  /** @description Whether the component follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Stable identifier applied to the root wrapper; default `""`. */
  uid?: string;
  /** @description Optional locale identifier; default `""`. */
  locale?: string;
  /** @description Refresh state; default `false`. */
  refreshing?: boolean;
  /** @description Base properties object rendered and merged into every output; default `{}`. */
  inputObject?: Record<string, unknown>;
  /** @description Property keys that cannot be edited or deleted; default `[]`. */
  readonlyProperties?: readonly string[];
  /** @description Consumer theme override merged one level deep over {@link addPropertiesTheme}. */
  theme?: ThemeOverride<IAddPropertiesTheme>;
  /** @description Receives the merged properties object after every edit, add or delete. */
  onObjectBuild?: (value: Record<string, unknown>) => void;
  /** @description Receives locale model writes; accepted for the component contract. */
  onLocaleChange?: (locale: string) => void;
  /** @description Receives `refreshing` model writes; accepted for the component contract. */
  onRefreshingChange?: (refreshing: boolean) => void;
  /** @description Receives listen events; accepted for the component contract. */
  onListen?: (event: unknown) => void;
}

interface IAddPropertiesState {
  newKey?: string;
  newValue: unknown;
  builtObject: Record<string, unknown>;
  rowDrafts: Record<string, string>;
  deletedKeys: Set<string>;
  announcement: string;
}

/**
 * @description Creates the initial internal editor state.
 * @summary Starts with no new-property draft, an empty local object, no row drafts, no deleted
 * keys and an empty live-region announcement.
 * @return {IAddPropertiesState} A fresh mutable state object.
 * @function createAddPropertiesState
 * @memberOf module:for-react
 */
function createAddPropertiesState(): IAddPropertiesState {
  return {
    newKey: undefined,
    newValue: undefined,
    builtObject: {},
    rowDrafts: {},
    deletedKeys: new Set<string>(),
    announcement: "",
  };
}

/**
 * @description Renders one property value as the displayed string.
 * @summary Maps `undefined` and `null` to an empty string and stringifies every other value.
 * @param {unknown} value - Committed or draft property value.
 * @return {string} The displayed string value.
 * @function formatValue
 * @memberOf module:for-react
 */
function formatValue(value: unknown): string {
  return value === undefined || value === null ? "" : String(value);
}

/**
 * @description Editable key/value properties editor.
 * @summary Renders one row per property key composed from {@link DecafInputField} (read-only
 * name view and a value field bound to a per-row draft) and {@link DecafButton} round clear
 * actions (save and delete, named after the row key), plus a new-property row with add and
 * discard actions named after the typed draft name. Emits the merged object through
 * `onObjectBuild` and `node.emit("objectBuildEvent")`. Keys listed in `readonlyProperties`
 * render the library read-only view with disabled actions and cannot be edited or deleted.
 * After an add, focus moves to the new row's value input; after a delete, focus moves to the
 * next focusable row's delete action, else the previous focusable row's delete action
 * (read-only rows are skipped), else the add-row name input; discarding the draft moves focus
 * to the add-row name input. Add and delete announce through one polite `sr-only` live region.
 * @param {DecafAddPropertiesProps} props - Base object, read-only keys, theme and event props.
 * @returns {React.ReactElement} The rendered properties editor.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafAddProperties
 *   inputObject={{ name: "Alice" }}
 *   readonlyProperties={["name"]}
 *   onObjectBuild={(value) => console.log(value)}
 * />
 * ```
 */
export function DecafAddProperties(
  props: DecafAddPropertiesProps
): React.ReactElement {
  const {
    node,
    className = "",
    enableDarkMode = true,
    uid = "",
    locale = "",
    refreshing = false,
    inputObject = {},
    readonlyProperties = [],
    theme,
    onObjectBuild,
    onLocaleChange,
    onRefreshingChange,
    onListen,
  } = props;
  void locale;
  void refreshing;
  void onLocaleChange;
  void onRefreshingChange;
  void onListen;

  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode });
  const resolvedTheme = mergeTheme<IAddPropertiesTheme>(
    addPropertiesTheme,
    theme
  );
  const readonlyKeys = useMemo<ReadonlySet<string>>(
    () => new Set(readonlyProperties),
    [readonlyProperties]
  );

  const stateRef = useRef<IAddPropertiesState | null>(null);
  if (!stateRef.current) stateRef.current = createAddPropertiesState();
  const state = stateRef.current;
  const [, setTick] = useState(0);
  const forceRender = (): void => {
    setTick((tick) => tick + 1);
  };
  const rootRef = useRef<HTMLDivElement | null>(null);
  const focusTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );
  const pendingFocusRef = useRef<AddPropertiesFocusTarget | null>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (focusTimerRef.current !== undefined) {
        clearTimeout(focusTimerRef.current);
        focusTimerRef.current = undefined;
      }
    };
  }, []);

  const snapshot = (): Record<string, unknown> => {
    const merged: Record<string, unknown> = {
      ...inputObject,
      ...state.builtObject,
    };
    state.deletedKeys.forEach((key) => delete merged[key]);
    return merged;
  };

  const removeRowDraft = (key: string): void => {
    if (!(key in state.rowDrafts)) return;
    const next = { ...state.rowDrafts };
    delete next[key];
    state.rowDrafts = next;
  };

  const resetDraftInputs = (): void => {
    state.newKey = undefined;
    state.newValue = undefined;
  };

  const emitObject = (payload: Record<string, unknown>): void => {
    onObjectBuild?.(payload);
    node?.emit("objectBuildEvent", payload);
  };

  const isReadonly = (propName: string): boolean => readonlyKeys.has(propName);

  const snapshotKeys = Object.keys(snapshot());
  useEffect(() => {
    const keys = new Set(snapshotKeys);
    const stale = Object.keys(state.rowDrafts).filter((key) => !keys.has(key));
    if (!stale.length) return;
    const next = { ...state.rowDrafts };
    stale.forEach((key) => delete next[key]);
    state.rowDrafts = next;
    forceRender();
  });

  const current = snapshot();
  const rows: IAddPropertiesRow[] = Object.keys(current).map((key) => ({
    key,
    value: state.rowDrafts[key] ?? formatValue(current[key]),
    readonly: readonlyKeys.has(key),
  }));

  /**
   * @description Merges the current properties with an optional new key/value pair.
   * @summary Combines `inputObject`, the local `builtObject` and the new pair, drops deleted
   * keys, stores the result in `builtObject` and resets the new-property inputs.
   * @param {string | undefined} newKey - Name of the new property; ignored when empty.
   * @param {unknown} newValue - Value of the new property.
   * @return {void} Does not return a value.
   */
  const constructObject = (
    newKey: string | undefined,
    newValue: unknown
  ): void => {
    const merged: Record<string, unknown> = {
      ...inputObject,
      ...state.builtObject,
    };
    const deleted = new Set(state.deletedKeys);
    deleted.forEach((key) => delete merged[key]);
    if (newKey) {
      merged[newKey] = newValue;
      deleted.delete(newKey);
      state.deletedKeys = deleted;
    }
    state.builtObject = merged;
    resetDraftInputs();
    forceRender();
  };

  /**
   * @description Announces a message and requests a focus target after render.
   * @summary Clears the live-region text, then sets the message in a macrotask so a repeated
   * action re-announces, and requests the focus move against the settled DOM.
   * @param {string} message - Translated announcement text.
   * @param {AddPropertiesFocusTarget} focus - Focus request resolved against the rendered DOM.
   * @return {void} Does not return a value.
   */
  const announce = (
    message: string,
    focus: AddPropertiesFocusTarget
  ): void => {
    if (focusTimerRef.current !== undefined) {
      clearTimeout(focusTimerRef.current);
    }
    state.announcement = "";
    forceRender();
    focusTimerRef.current = setTimeout(() => {
      focusTimerRef.current = undefined;
      if (!mountedRef.current) return;
      state.announcement = message;
      pendingFocusRef.current = focus;
      forceRender();
    }, 0);
  };

  /**
   * @description Commits the new-property row and emits the built object.
   * @summary Merges the current new-property draft, emits the resulting object through
   * `onObjectBuild` and `node.emit("objectBuildEvent")`, and, when a non-empty key was added,
   * announces it through the live region and moves focus to the new row's value input.
   * @return {void} Does not return a value.
   */
  const buildObject = (): void => {
    const key = state.newKey;
    constructObject(key, state.newValue);
    emitObject(snapshot());
    if (key) {
      announce(
        translate("component.add_properties.property_added", { name: key }),
        { kind: "row-value", key }
      );
    }
  };

  /**
   * @description Updates one existing property value.
   * @summary Ignores empty names and read-only keys, commits the value, clears the row draft
   * entry and emits the built object.
   * @param {string} propName - Key of the property to update.
   * @param {unknown} propValue - New value for the property.
   * @return {void} Does not return a value.
   */
  const modifyProperty = (propName: string, propValue: unknown): void => {
    if (!propName || isReadonly(propName)) return;
    const updated = snapshot();
    updated[propName] = propValue;
    state.builtObject = updated;
    removeRowDraft(propName);
    forceRender();
    emitObject(snapshot());
  };

  /**
   * @description Deletes one property.
   * @summary Ignores empty names and read-only keys, tombstones the key so a key inherited
   * from `inputObject` stays gone until re-added, clears its row draft, emits the built
   * object, announces the removal and requests focus on the next focusable (non read-only)
   * row's delete action, else the previous focusable row's delete action, else the add-row
   * name input.
   * @param {string} propName - Key of the property to delete.
   * @return {void} Does not return a value.
   */
  const deleteProperty = (propName: string): void => {
    if (!propName || isReadonly(propName)) return;
    const keysBefore = Object.keys(snapshot());
    const index = keysBefore.indexOf(propName);
    const updated = snapshot();
    delete updated[propName];
    const deleted = new Set(state.deletedKeys);
    deleted.add(propName);
    state.deletedKeys = deleted;
    state.builtObject = updated;
    removeRowDraft(propName);
    forceRender();
    emitObject(updated);
    const nextKey =
      index >= 0
        ? keysBefore
            .slice(index + 1)
            .find((key) => !isReadonly(key))
        : undefined;
    const previousKey =
      index > 0
        ? keysBefore
            .slice(0, index)
            .reverse()
            .find((key) => !isReadonly(key))
        : undefined;
    const focus: AddPropertiesFocusTarget = nextKey
      ? { kind: "row-delete", key: nextKey }
      : previousKey
        ? { kind: "row-delete", key: previousKey }
        : { kind: "new-name" };
    announce(
      translate("component.add_properties.property_removed", { name: propName }),
      focus
    );
  };

  /**
   * @description Stores the new property name from the new-property name field.
   * @summary Normalizes the field value into the `newKey` state.
   * @param {unknown} value - Value emitted by the new-property name field.
   * @return {void} Does not return a value.
   */
  const handleNewKeyChange = (value: unknown): void => {
    state.newKey =
      value === undefined || value === null ? undefined : String(value);
    forceRender();
  };

  /**
   * @description Stores the new property value from the new-property value field.
   * @summary Writes the field value into the `newValue` state.
   * @param {unknown} value - Value emitted by the new-property value field.
   * @return {void} Does not return a value.
   */
  const handleNewValueChange = (value: unknown): void => {
    state.newValue = value;
    forceRender();
  };

  /**
   * @description Stores an existing row's value draft.
   * @summary Ignores read-only keys and writes the typed value into the `rowDrafts` map under
   * the row key, so typing updates only the draft entry and never the committed object.
   * @param {string} key - Property key of the row.
   * @param {unknown} value - Value emitted by the row's value field.
   * @return {void} Does not return a value.
   */
  const handleRowValueChange = (key: string, value: unknown): void => {
    if (!key || isReadonly(key)) return;
    state.rowDrafts = {
      ...state.rowDrafts,
      [key]: value === undefined || value === null ? "" : String(value),
    };
    forceRender();
  };

  /**
   * @description Discards the new-property draft.
   * @summary Resets both new-property inputs and moves focus to the add-row name input, since
   * the discard action is removed with the draft.
   * @return {void} Does not return a value.
   */
  const resetNewProperty = (): void => {
    resetDraftInputs();
    pendingFocusRef.current = { kind: "new-name" };
    forceRender();
  };

  /**
   * @description Moves focus to the control a focus request names.
   * @summary Looks up the target through the `data-add-properties-key`,
   * `data-add-properties-value`, `data-add-properties-action` and
   * `data-add-properties-new-key` markers and focuses the inner native control. A disabled
   * target or a missing editable field falls back to the add-row name input so focus is never
   * left on a removed node.
   * @param {AddPropertiesFocusTarget} target - Focus request produced by an add or delete.
   * @return {void} Does not return a value.
   */
  const applyFocus = (target: AddPropertiesFocusTarget): void => {
    const host = rootRef.current;
    if (!host) return;
    const addNameInput = host.querySelector<HTMLElement>(
      "[data-add-properties-new-key] input"
    );
    let element: HTMLElement | null = null;
    if (target.kind === "new-name") {
      element = addNameInput;
    } else {
      const row = Array.from(
        host.querySelectorAll<HTMLElement>("[data-add-properties-key]")
      ).find(
        (candidate) =>
          candidate.getAttribute("data-add-properties-key") === target.key
      );
      if (row) {
        element =
          target.kind === "row-value"
            ? row.querySelector<HTMLElement>(
                "[data-add-properties-value] input"
              )
            : row.querySelector<HTMLElement>(
                '[data-add-properties-action="delete"] button'
              );
      }
    }
    if (element && isFocusable(element)) {
      element.focus();
      return;
    }
    addNameInput?.focus();
  };

  useEffect(() => {
    const target = pendingFocusRef.current;
    if (!target) return;
    pendingFocusRef.current = null;
    applyFocus(target);
  });

  const rootClass = [
    resolvedTheme.root,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
    className,
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

  return (
    <div
      ref={rootRef}
      id={uid || undefined}
      className={rootClass}
      data-add-properties-root=""
    >
      {rows.map((row) => (
        <div
          key={row.key}
          className={resolvedTheme.row}
          data-add-properties-key={row.key}
        >
          <div className={resolvedTheme.field}>
            <DecafLabel
              label="component.add_properties.prop_name"
              enableDarkMode={enableDarkMode}
            />
            <DecafInputField
              readonly
              value={row.key}
              enableDarkMode={enableDarkMode}
            />
          </div>
          {row.readonly ? (
            <div className={resolvedTheme.field}>
              <DecafLabel
                label="component.add_properties.prop_value"
                enableDarkMode={enableDarkMode}
              />
              <DecafInputField
                readonly
                value={row.value}
                enableDarkMode={enableDarkMode}
              />
            </div>
          ) : (
            <div
              className={resolvedTheme.field}
              data-add-properties-value=""
            >
              <DecafInputField
                label="component.add_properties.prop_value"
                placeholder="component.add_properties.property_value_placeholder"
                value={row.value}
                enableDarkMode={enableDarkMode}
                onValueChange={(value) =>
                  handleRowValueChange(row.key, value)
                }
              />
            </div>
          )}
          <div className={resolvedTheme.actions}>
            <span data-add-properties-action="save">
              <DecafButton
                shape="round"
                fill="clear"
                color="success"
                disabled={row.readonly}
                ariaLabel={translate("component.add_properties.save", {
                  name: row.key,
                })}
                onClick={() => modifyProperty(row.key, row.value)}
              >
                <DecafIcon name="check" />
              </DecafButton>
            </span>
            <span data-add-properties-action="delete">
              <DecafButton
                shape="round"
                fill="clear"
                color="error"
                disabled={row.readonly}
                ariaLabel={translate("component.add_properties.delete", {
                  name: row.key,
                })}
                onClick={() => deleteProperty(row.key)}
              >
                <DecafIcon name="x" />
              </DecafButton>
            </span>
          </div>
        </div>
      ))}
      <div
        className={resolvedTheme.addRow}
        data-add-properties-add-row=""
      >
        <div
          className={resolvedTheme.field}
          data-add-properties-new-key=""
        >
          <DecafInputField
            label="component.add_properties.new_prop_name"
            placeholder="component.add_properties.property_name_placeholder"
            value={state.newKey ?? ""}
            enableDarkMode={enableDarkMode}
            onValueChange={handleNewKeyChange}
          />
        </div>
        <div
          className={resolvedTheme.field}
          data-add-properties-new-value=""
        >
          <DecafInputField
            label="component.add_properties.new_prop_value"
            placeholder="component.add_properties.property_value_placeholder"
            value={formatValue(state.newValue)}
            enableDarkMode={enableDarkMode}
            onValueChange={handleNewValueChange}
          />
        </div>
        {state.newKey ? (
          <div className={resolvedTheme.actions}>
            <span data-add-properties-action="add">
              <DecafButton
                shape="round"
                fill="clear"
                color="success"
                ariaLabel={translate("component.add_properties.add", {
                  name: state.newKey,
                })}
                onClick={buildObject}
              >
                <DecafIcon name="check" />
              </DecafButton>
            </span>
            <span data-add-properties-action="discard">
              <DecafButton
                shape="round"
                fill="clear"
                color="error"
                ariaLabel={translate("component.add_properties.cancel", {
                  name: state.newKey,
                })}
                onClick={resetNewProperty}
              >
                <DecafIcon name="x" />
              </DecafButton>
            </span>
          </div>
        ) : null}
      </div>
      <div className="sr-only" role="status" aria-live="polite">
        {state.announcement}
      </div>
    </div>
  );
}

/**
 * @description Checks whether a control can receive focus.
 * @summary Rejects disabled native controls so a read-only row action is never a focus target.
 * @param {HTMLElement} element - Candidate control.
 * @return {boolean} True when the control is not disabled and is tabbable.
 * @function isFocusable
 * @memberOf module:for-react
 */
function isFocusable(element: HTMLElement): boolean {
  return !(element as HTMLButtonElement).disabled && element.tabIndex >= 0;
}
