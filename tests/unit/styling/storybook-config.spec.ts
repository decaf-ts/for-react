/**
 * @module tests/unit/styling/storybook-config.spec
 * @description Proves the R05 Storybook foundation: the React/Vite main config
 * with docs and a11y addons, asset static dir and Tailwind Vite plugin; the
 * preview with theme imports, Ionic setup and the `colorScheme` dark toolbar;
 * and the theme smoke story.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(__dirname, "../../..");

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

describe("storybook foundation", () => {
  it("configures the React Vite framework addons assets and Tailwind plugin", () => {
    const main = read(".storybook/main.ts");
    for (const marker of [
      "@storybook/react-vite",
      "../src/**/*.stories.@(ts|tsx)",
      "./stories/**/*.stories.@(ts|tsx)",
      "@storybook/addon-docs",
      "@storybook/addon-a11y",
      "staticDirs",
      "../src/assets",
      "/assets",
      "viteFinal",
      "@tailwindcss/vite",
      "tailwindcss()",
    ]) {
      expect(main).toContain(marker);
    }
  });

  it("preview imports the theme dark toolbar and Ionic setup", () => {
    const preview = read(".storybook/preview.ts");
    const stackIndex = preview.indexOf(
      'import "../src/assets/theme-stack.css";'
    );
    expect(stackIndex).toBeGreaterThanOrEqual(0);
    expect(preview).not.toContain('import "../src/tailwind.css";');
    expect(preview).not.toContain(
      'import "../src/assets/theme/overrides/ionic.css";'
    );
    expect(preview).toContain("setupDecafIonic()");
    expect(preview).toContain("provideDecafDarkMode()");
    for (const marker of [
      "globalTypes",
      "colorScheme",
      "light",
      "dark",
      "dcf-palette-dark",
      "defaultMediaService.setColorScheme(theme)",
    ]) {
      expect(preview).toContain(marker);
    }
    // The toolbar no longer mutates storage and the palette class directly (boot race).
    expect(preview).not.toContain("localStorage.setItem");
    expect(preview).not.toContain("classList.toggle");
  });

  it("ships a smoke story for the theme tokens", () => {
    const story = read(".storybook/stories/theme.stories.tsx");
    for (const marker of [
      "export default meta",
      "export const Tokens",
      "bg-primary-500",
      "text-primary-500",
      "bg-white",
      "dark:bg-gray-900",
      "shadow-theme-sm",
      "menu-item",
    ]) {
      expect(story).toContain(marker);
    }
  });
});
