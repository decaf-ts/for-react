/**
 * @file Storybook preview configuration for for-react.
 * @description Loads the Tailwind app entry and the compiled Ionic overrides,
 * boots Ionic React through `setupDecafIonic`, and provides the central
 * `colorScheme` toolbar that toggles `dcf-palette-dark` on the preview document
 * and persists the choice under the `dcf-color-scheme` storage key.
 */
import type { Preview } from "@storybook/react-vite";
import "../src/tailwind.css";
import "../src/assets/theme/overrides/ionic.css";
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";
import "../src/gantt/gantt.vendor.css";
import { setupDecafIonic } from "../src/lib/shared/ionic";
import { I18nLoader } from "../src/lib/i18n/Loader";
import en from "../src/lib/i18n/data/en.json";
import pt from "../src/lib/i18n/data/pt.json";

setupDecafIonic();
I18nLoader.cache["en"] = { ...(I18nLoader.cache["en"] ?? {}), ...en };
I18nLoader.cache["pt"] = { ...(I18nLoader.cache["pt"] ?? {}), ...pt };

const preview: Preview = {
  tags: ["autodocs"],
  globalTypes: {
    colorScheme: {
      name: "Theme",
      description: "Component palette: light or dark (dcf-palette-dark)",
      defaultValue: "light",
      toolbar: {
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
      },
    },
  },
  decorators: [
    (Story, context) => {
      const theme = context.globals["colorScheme"] === "dark" ? "dark" : "light";
      localStorage.setItem("dcf-color-scheme", theme);
      const root = document.documentElement;
      root.classList.toggle("dcf-palette-dark", theme === "dark");
      root.style.colorScheme = theme;
      return Story();
    },
  ],
};

export default preview;
