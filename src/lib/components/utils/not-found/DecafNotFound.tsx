/**
 * @module lib/components/utils/not-found
 * @description Standalone 404 not-found page component.
 * @summary Exposes {@link DecafNotFound}: a full-screen error state with the 404 artwork inlined
 * (no external asset dependency), a themed back button and translatable copy. Render it on a
 * `**` wildcard route to handle unknown URLs.
 */
import React from "react";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { useTranslate } from "../../../services/RgxContext.js";
import { mergeTheme, type ThemeOverride } from "../../../utils/helpers.js";
import { DecafButton } from "../../button/DecafButton.js";
import type { INotFoundTheme } from "./theme.js";
import { notFoundTheme } from "./theme.js";

/**
 * @description Public props accepted by {@link DecafNotFound}.
 * @summary Keeps the for-angular inputs and defaults.
 * @interface DecafNotFoundProps
 * @memberOf module:for-react
 */
export interface DecafNotFoundProps {
  /** @description Consumer theme override merged one level deep over {@link notFoundTheme}. */
  theme?: ThemeOverride<INotFoundTheme>;
  /** @description App name rendered in the footer line; the footer hides when empty; default `''`. */
  appName?: string;
  /** @description Navigation target for the back-to-home button; default `'/'`. */
  homeRoute?: string;
  /** @description Optional locale identifier. */
  locale?: string;
}

/**
 * @description Standalone not-found (404) page.
 * @summary Shows the translated ERROR heading, the inline 404 artwork painted with the design's
 * danger color, an explanatory message and a back-home {@link DecafButton}. The footer line
 * renders only when `appName` is set. Navigation goes through the shared router service.
 * @param {DecafNotFoundProps} props - Theme, branding and home-route props.
 * @returns {React.ReactElement} The rendered not-found page.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafNotFound appName="SaasKit" homeRoute="/dashboard" />
 * ```
 */
export function DecafNotFound({
  theme,
  appName = "",
  homeRoute = "/",
  locale,
}: DecafNotFoundProps): React.ReactElement {
  const translate = useTranslate();
  const { router } = useRgxBase({ locale });
  const resolvedTheme = mergeTheme<INotFoundTheme>(notFoundTheme, theme);
  const currentYear = new Date().getFullYear();

  const goHome = (): void => {
    void router.navigate(homeRoute);
  };

  return (
    <div className={resolvedTheme.base}>
      <div className="mx-auto w-full max-w-[242px] text-center sm:max-w-[472px]">
        <h1 className="mb-8 font-bold text-xl text-gray-800 dark:text-white/90 xl:text-4xl">
          {translate("notFound.title")}
        </h1>
        <svg
          className="mx-auto w-full h-auto text-error-500"
          width="472"
          height="158"
          viewBox="0 0 472 158"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="404"
        >
          <rect
            x="203.103"
            y="41.7015"
            width="22.1453"
            height="20.7141"
            rx="2.63433"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.752667"
          />
          <rect
            x="246.752"
            y="41.7015"
            width="22.1453"
            height="20.7141"
            rx="2.63433"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.752667"
          />
          <rect
            x="258.201"
            y="98.2303"
            width="22.1453"
            height="20.7141"
            rx="2.63433"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.752667"
          />
          <rect
            x="191.654"
            y="98.2303"
            width="22.1453"
            height="20.7141"
            rx="2.63433"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.752667"
          />
          <rect
            x="207.396"
            y="82.847"
            width="57.5655"
            height="20.7141"
            rx="2.63433"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="0.752667"
          />
          <rect
            x="152.769"
            y="15.167"
            width="166.462"
            height="130.311"
            rx="28"
            stroke="currentColor"
            strokeWidth="24"
          />
          <rect
            x="0.0405273"
            y="0.522461"
            width="32.6255"
            height="77.5957"
            rx="6.26271"
            fill="currentColor"
          />
          <rect
            x="75.8726"
            y="3.16748"
            width="32.6255"
            height="154.31"
            rx="6.26271"
            fill="currentColor"
          />
          <rect
            x="16.7939"
            y="91.3442"
            width="32.6255"
            height="77.5957"
            rx="6.26271"
            transform="rotate(-90 16.7939 91.3442)"
            fill="currentColor"
          />
          <rect
            x="363.502"
            y="0.522461"
            width="32.6255"
            height="77.5957"
            rx="6.26271"
            fill="currentColor"
          />
          <rect
            x="439.334"
            y="3.16748"
            width="32.6255"
            height="154.31"
            rx="6.26271"
            fill="currentColor"
          />
          <rect
            x="380.255"
            y="91.3442"
            width="32.6255"
            height="77.5957"
            rx="6.26271"
            transform="rotate(-90 380.255 91.3442)"
            fill="currentColor"
          />
        </svg>
        <p className="mt-10 mb-6 text-base text-gray-700 dark:text-gray-400 sm:text-lg">
          {translate("notFound.message")}
        </p>
        <DecafButton color="danger" onClick={goHome}>
          {translate("notFound.back")}
        </DecafButton>
      </div>
      {appName ? (
        <p className="absolute text-sm text-center text-gray-500 -translate-x-1/2 bottom-6 left-1/2 dark:text-gray-400">
          © {currentYear} - {appName}
        </p>
      ) : null}
    </div>
  );
}
