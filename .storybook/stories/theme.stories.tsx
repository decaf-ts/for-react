/**
 * @module .storybook/stories/theme.stories
 * @description Smoke story for the R05 styling foundation: renders sample
 * Tailwind token utilities against the copied Decaf theme so the builder, the
 * Tailwind Vite plugin and the light/dark toolbar can be verified.
 */
import type { Meta, StoryObj } from "@storybook/react-vite";

const meta = {
  title: "Foundation/Theme",
  parameters: { layout: "centered" },
} satisfies Meta;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * @description Renders the core Decaf theme tokens as a small token sheet.
 * @return {React.ReactElement} The token sheet element.
 */
export const Tokens: Story = {
  render: () => (
    <div className="flex flex-col gap-4 rounded-lg bg-white p-6 text-gray-800 shadow-theme-sm dark:bg-gray-900 dark:text-white/90">
      <h1 className="text-xl font-semibold text-primary-500">
        Decaf theme tokens
      </h1>
      <p className="menu-item text-sm">Primary, surface and dark palette tokens.</p>
      <button
        type="button"
        className="rounded-lg bg-primary-500 px-4 py-2 text-sm font-medium text-white hover:bg-primary-600"
      >
        Primary action
      </button>
    </div>
  ),
};
