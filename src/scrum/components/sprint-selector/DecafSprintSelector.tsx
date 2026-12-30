/**
 * @module scrum/components/sprint-selector
 * @description Controlled sprint selector component.
 * @summary Exposes {@link DecafSprintSelector}, a React 19 function component that renders
 * host-owned sprints through the controlled {@link DecafSelect} combobox and emits selection
 * requests without mutating host state.
 */
import React, { useId } from "react";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { useTranslate } from "../../../lib/services/RgxContext.js";
import { ReactEngineKeys } from "../../../lib/engine/constants.js";
import type { IRgxNode } from "../../../lib/engine/interfaces.js";
import type { IRgxChangeEventDetail } from "../../../lib/engine/form-field-config.js";
import { mergeTheme, type ThemeOverride } from "../../../lib/utils/helpers.js";
import { DecafSelect } from "../../../lib/components/form-elements/select/DecafSelect.js";
import type { ScrumSprint, SprintSelectionEvent } from "../../interfaces.js";
import type { ISprintSelectorTheme } from "./theme.js";
import { sprintSelectorTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafSprintSelector}.
 * @summary Keeps the for-angular input names, defaults and unions as controlled React props.
 * Angular outputs become `onSprintSelected` plus `node.emit('sprintSelectedEvent', payload)`.
 * @interface DecafSprintSelectorProps
 * @memberOf module:for-react.scrum
 */
export interface DecafSprintSelectorProps {
  /** @description Host-owned sprint list; default `[]`. */
  sprints?: readonly ScrumSprint[];
  /** @description Host-controlled selected sprint id; `null` shows the placeholder; default `null`. */
  selectedSprintId?: string | null;
  /** @description Label override; blank uses `component.scrum.selector.label`; default `""`. */
  label?: string;
  /** @description Placeholder override; blank uses `component.scrum.selector.placeholder`; default `""`. */
  placeholder?: string;
  /** @description Disables the select; default `false`. */
  disabled?: boolean;
  /** @description Disables the select, sets `aria-busy` and shows the loading status; default `false`. */
  loading?: boolean;
  /** @description Id prefix for the select and status ids; defaults to `uid`. */
  instanceId?: string;
  /** @description Caller classes appended to the merged root classes; default `""`. */
  className?: string;
  /** @description Stable per-instance id fallback; defaults to a sanitized React `useId` value. */
  uid?: string;
  /** @description Optional locale identifier forwarded to the base hook; default `""`. */
  locale?: string;
  /** @description Refresh state accepted for API parity; default `false`. */
  refreshing?: boolean;
  /** @description Whether the selector follows the dark palette signal; default `true`. */
  enableDarkMode?: boolean;
  /** @description Consumer theme override merged one level deep over {@link sprintSelectorTheme}. */
  theme?: ThemeOverride<ISprintSelectorTheme>;
  /** @description Optional engine node handle receiving the selector output events. */
  node?: IRgxNode;
  /** @description Called with the chosen sprint id; emits `sprintSelectedEvent`. */
  onSprintSelected?: (event: SprintSelectionEvent) => void;
}

/**
 * @description Controlled sprint selector.
 * @summary Renders the merged `root`, `control` and `status` theme slots around a controlled
 * `DecafSelect`. The select keeps showing the host `selectedSprintId` after each request; choosing
 * an option emits `onSprintSelected({ sprintId })` and `node.emit('sprintSelectedEvent', { sprintId })`
 * with `null` for the placeholder. While loading or with no sprints the polite `role="status"`
 * span shows the translated catalog text and the control references it through
 * `aria-describedby` only while the span renders.
 * @param {DecafSprintSelectorProps} props - Selector data, state, theme and event props.
 * @returns {React.ReactElement} The rendered selector root.
 * @function DecafSprintSelector
 * @memberOf module:for-react.scrum
 * @example
 * ```tsx
 * <DecafSprintSelector sprints={sprints} selectedSprintId={sprintId} onSprintSelected={apply} />
 * ```
 */
export function DecafSprintSelector(
  props: DecafSprintSelectorProps
): React.ReactElement {
  const {
    sprints = [],
    selectedSprintId = null,
    label = "",
    placeholder = "",
    disabled = false,
    loading = false,
    instanceId = "",
    className = "",
    uid,
    locale = "",
    enableDarkMode = true,
    theme,
    node,
    onSprintSelected,
  } = props;
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({
    node,
    name: "DecafSprintSelector",
    locale,
    enableDarkMode,
  });
  const resolvedTheme = mergeTheme<ISprintSelectorTheme>(
    sprintSelectorTheme,
    theme
  );
  const generatedUid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const idPrefix = instanceId || uid || generatedUid;
  const selectName = `${idPrefix}-select`;
  const statusId = `${idPrefix}-status`;
  const isDisabled = disabled || loading;
  const statusVisible = loading || sprints.length === 0;
  const statusKey = loading
    ? "component.scrum.selector.loading"
    : "component.scrum.selector.empty";
  const resolvedLabel = label || translate("component.scrum.selector.label");
  const resolvedPlaceholder =
    placeholder || translate("component.scrum.selector.placeholder");
  const options = sprints.map((sprint) => ({
    value: sprint.id,
    text: sprint.title,
  }));
  const rootClass = [
    resolvedTheme.root,
    className,
    isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : "",
  ]
    .filter(Boolean)
    .join(" ");

  const emitSelection = (sprintId: string | null): void => {
    const event: SprintSelectionEvent = { sprintId };
    onSprintSelected?.(event);
    node?.emit("sprintSelectedEvent", event);
  };
  const handleSelection = (detail: IRgxChangeEventDetail): void => {
    emitSelection(
      typeof detail.value === "string" && detail.value.length
        ? detail.value
        : null
    );
  };
  const handleCleared = (value: unknown): void => {
    if (value === undefined || value === null || value === "") {
      emitSelection(null);
    }
  };

  return (
    <div
      className={rootClass}
      aria-busy={loading ? "true" : undefined}
    >
      <div className={resolvedTheme.control}>
        <DecafSelect
          name={selectName}
          for={selectName}
          label={resolvedLabel}
          placeholder={resolvedPlaceholder}
          options={options}
          value={selectedSprintId ?? ""}
          controlled
          disabled={isDisabled}
          ariaDescribedBy={statusVisible ? statusId : undefined}
          className=""
          onChange={handleSelection}
          onValueChange={handleCleared}
        />
      </div>
      {statusVisible ? (
        <span
          className={resolvedTheme.status}
          id={statusId}
          role="status"
          aria-live="polite"
        >
          {translate(statusKey)}
        </span>
      ) : null}
    </div>
  );
}
