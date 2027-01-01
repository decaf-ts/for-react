/**
 * @module demo/components/StoryboardDemo
 * @description App-only status panel for the storyboard model route.
 * @summary React counterpart of the for-angular demo `app-storyboard-demo` component: hosts the
 * tutorial playground anchor and the live status panel driven through the node inputs.
 */
import React, { useEffect } from "react";
import { useTranslate } from "../../src/lib";
import { storyboardTutorialService } from "../../src/storyboard";

/** @description Class hooks of the storyboard status panel, copied from the reference theme. */
const theme = {
  grid: "grid gap-4",
  status:
    "flex flex-col gap-4 rounded-lg border border-gray-200 bg-white p-4 dark:border-gray-700 dark:bg-white/[0.03]",
  confirmed:
    "rounded-md bg-gray-50 px-3 py-2 text-sm text-gray-900 dark:bg-gray-900 dark:text-white",
  statusLabel:
    "mb-1 text-xs font-bold uppercase text-gray-500 dark:text-gray-400",
  statusValue: "text-base font-semibold text-gray-900 dark:text-white",
  eventValue: "break-words text-sm text-gray-500 dark:text-gray-400",
} as const;

/** @description Props accepted by {@link StoryboardDemo}. */
export interface StoryboardDemoProps {
  /** @description Confirmed name value; shows the confirmation line when non-empty. */
  confirmedValue?: string;
  /** @description Translation key of the tutorial status. */
  statusKey?: string;
  /** @description Active tutorial step; its title is already translated by the handler. */
  activeStep?: { title: string };
  /** @description Last tutorial event text. */
  lastEvent?: string;
}

/**
 * @description Renders the tutorial playground anchor and live status panel.
 * @param {StoryboardDemoProps} props - Status values updated by the route handler.
 * @returns {React.ReactElement} The status panel root.
 * @function StoryboardDemo
 * @memberOf module:demo/components/StoryboardDemo
 */
export function StoryboardDemo({
  confirmedValue = "",
  statusKey = "storyboardPage.status_idle",
  activeStep,
  lastEvent = "storyboardPage.event_none",
}: StoryboardDemoProps): React.ReactElement {
  const translate = useTranslate();
  useEffect(
    () => () => {
      if (storyboardTutorialService.status === "running") {
        storyboardTutorialService.abort();
      }
    },
    []
  );
  return (
    <div className={theme.grid} data-tutorial="playground">
      <aside className={theme.status} aria-live="polite">
        <div>
          <h3 className={theme.statusLabel}>
            {translate("storyboardPage.status_label")}
          </h3>
          <p className={theme.statusValue} data-testid="storyboard-status">
            {translate(statusKey)}
          </p>
        </div>
        <div>
          <h3 className={theme.statusLabel}>
            {translate("storyboardPage.step_label")}
          </h3>
          {activeStep ? (
            <p className={theme.statusValue} data-testid="storyboard-active-step">
              {activeStep.title}
            </p>
          ) : (
            <p className={theme.statusValue}>
              {translate("storyboardPage.step_none")}
            </p>
          )}
        </div>
        <div>
          <h3 className={theme.statusLabel}>
            {translate("storyboardPage.event_label")}
          </h3>
          <p className={theme.eventValue} data-testid="storyboard-last-event">
            {translate(lastEvent)}
          </p>
        </div>
        {confirmedValue ? (
          <p className={theme.confirmed} data-testid="storyboard-confirmed">
            {translate("storyboardPage.confirmed", { value: confirmedValue })}
          </p>
        ) : null}
      </aside>
    </div>
  );
}
