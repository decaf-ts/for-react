/**
 * @file Storybook preview configuration for for-react.
 * @description Loads the single compiled theme stack shared with the demo and the
 * published `lib/styles.css`,
 * boots Ionic React through `setupDecafIonic`, and provides the central
 * `colorScheme` toolbar that toggles `dcf-palette-dark` on the preview document
 * and persists the choice under the `dcf-color-scheme` storage key.
 */
import type { Preview } from "@storybook/react-vite";
import "../src/assets/theme-stack.css";
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";
import "../src/gantt/gantt.vendor.css";
import "../src/terminal/terminal.css";
import { setupDecafIonic } from "../src/lib/shared/ionic";
import { provideDecafDarkMode } from "../src/lib/engine/providers";
import { defaultMediaService } from "../src/lib/services/RgxMediaService";
import { I18nLoader } from "../src/lib/i18n/Loader";
import en from "../src/lib/i18n/data/en.json";
import pt from "../src/lib/i18n/data/pt.json";

setupDecafIonic();
provideDecafDarkMode();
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
      // Route the toolbar through the media service: it persists the choice and applies the
      // palette class under the same revision guard as the boot hydration, so the async
      // `initTheme` read cannot overwrite the toolbar selection.
      void defaultMediaService.setColorScheme(theme);
      return Story();
    },
  ],
};

export default preview;
