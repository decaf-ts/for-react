/**
 * @file Storybook main configuration for for-react.
 * @description Configures the Storybook React/Vite builder for the styling
 * foundation: stories from the library sources and the local stories folder,
 * the docs and a11y addons, the copied assets served under `/assets`, and the
 * Tailwind 4 Vite plugin.
 */
import tailwindcss from "@tailwindcss/vite";
import type { StorybookConfig } from "@storybook/react-vite";
import { mergeConfig } from "vite";

const config: StorybookConfig = {
  stories: [
    "../src/**/*.stories.@(ts|tsx)",
    "./stories/**/*.stories.@(ts|tsx)",
  ],
  addons: ["@storybook/addon-docs", "@storybook/addon-a11y"],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  staticDirs: [{ from: "../src/assets", to: "/assets" }],
  viteFinal: async (viteConfig) =>
    mergeConfig(viteConfig, {
      plugins: [tailwindcss()],
      build: {
        rollupOptions: {
          external: ["@xterm/xterm", "@xterm/addon-fit"],
        },
      },
    }),
};

export default config;
