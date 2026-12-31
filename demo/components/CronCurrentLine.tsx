/**
 * @module demo/components/CronCurrentLine
 * @description Current cron label and inline expression for the cron selector model route.
 * @summary React counterpart of the for-angular demo `app-cron-current` component: renders the
 * translated label and the expression updated through the node `cron` input.
 */
import React from "react";
import { useTranslate } from "../../src/lib";

/**
 * @description Props accepted by {@link CronCurrentLine}.
 * @interface CronCurrentLineProps
 * @memberOf module:demo/components/CronCurrentLine
 */
export interface CronCurrentLineProps {
  /** @description Translation key of the label shown before the expression. */
  labelKey?: string;
  /** @description Current cron expression; updated by the route handler through the node. */
  cron?: string;
  /** @description Additional classes appended to the paragraph. */
  className?: string;
}

/**
 * @description Renders the bold label and the inline code expression of the cron route.
 * @param {CronCurrentLineProps} props - Label translation key, expression and classes.
 * @returns {React.ReactElement} The paragraph with the translated label and the expression.
 * @function CronCurrentLine
 * @memberOf module:demo/components/CronCurrentLine
 */
export function CronCurrentLine({
  labelKey = "",
  cron = "0 9 * * *",
  className = "",
}: CronCurrentLineProps): React.ReactElement {
  const translate = useTranslate();
  return (
    <p className={`text-sm font-semibold ${className}`.trim()}>
      {translate(labelKey)} <code>{cron}</code>
    </p>
  );
}
