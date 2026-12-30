/**
 * @module stories/searchbar
 * @description Storybook stories for DecafSearchbar in the CSF3 meta pattern.
 * @summary Covers the args-driven default canvas, the cancel and clear mode galleries,
 * `disableClear`, the state gallery (disabled, shortcut badge, visibility, wrapper), dark
 * mode and the theme override.
 */
import React from "react";
import "./searchbar.css";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafSearchbar } from "./DecafSearchbar.js";

const meta = {
  title: "Lists/Searchbar",
  component: DecafSearchbar,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    placeholder: undefined,
    debounce: 500,
    disabled: false,
    animated: true,
    showCancelButton: "never",
    showClearButton: "focus",
    disableClear: false,
    buttonCancelText: "Cancel",
    queryKeys: "name",
    showShortcutBadge: false,
    isVisible: true,
    value: undefined,
    wrapper: false,
    wrapperColor: "primary",
    emitEventToWindow: false,
    onSearch: fn(),
    onIsVisibleChange: fn(),
  },
  argTypes: {
    showCancelButton: {
      control: "inline-radio",
      options: ["always", "focus", "never"],
      description: "When the cancel button is visible",
    },
    disableClear: {
      control: "boolean",
      description: "Never renders the clear button; wins over the typed text",
    },
    showClearButton: {
      control: "inline-radio",
      options: ["always", "focus", "never"],
      description: "When the clear button is visible",
    },
    color: {
      control: "select",
      options: [
        "primary",
        "secondary",
        "tertiary",
        "success",
        "warning",
        "danger",
        "light",
        "medium",
        "dark",
      ],
      description: "Color token for the searchbar (deprecated no-op, API parity only)",
    },
  },
} satisfies Meta<typeof DecafSearchbar>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default canvas driven by Controls; typing emits `onSearch` through the
 * Actions panel after the debounce window.
 */
export const Default: Story = {};

/**
 * @description Gallery rendering every `showCancelButton` value side by side (`focus` shows
 * the button only while the input has focus).
 */
export const CancelModes: Story = {
  name: "Cancel button modes",
  render: () => (
    <div className="space-y-6">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          always
        </h4>
        <DecafSearchbar showCancelButton="always" />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          focus (focus the input to see it)
        </h4>
        <DecafSearchbar showCancelButton="focus" />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          never (default)
        </h4>
        <DecafSearchbar showCancelButton="never" />
      </div>
    </div>
  ),
};

/**
 * @description Gallery rendering every `showClearButton` value side by side with text in
 * the input so the clear strip state is visible.
 */
export const ClearModes: Story = {
  name: "Clear button modes",
  render: () => (
    <div className="space-y-6">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          always
        </h4>
        <DecafSearchbar showClearButton="always" value="term" />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          focus (default)
        </h4>
        <DecafSearchbar showClearButton="focus" value="term" />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          never
        </h4>
        <DecafSearchbar showClearButton="never" value="term" />
      </div>
    </div>
  ),
};

/**
 * @description `disableClear`: with text present the clear strip sits at the start of the
 * shell; with `disableClear` it never renders.
 */
export const DisableClear: Story = {
  name: "Disable clear",
  render: () => (
    <div className="space-y-4">
      <DecafSearchbar value="term" />
      <DecafSearchbar value="term" disableClear />
    </div>
  ),
};

/**
 * @description Gallery covering the boolean/state surface: disabled input, the `⌘ K`
 * shortcut badge, `isVisible` false and the API-parity `wrapper`.
 */
export const States: Story = {
  name: "States",
  render: () => (
    <div className="space-y-6">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Disabled
        </h4>
        <DecafSearchbar disabled />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Shortcut badge (⌘ K / Ctrl+K focuses the input)
        </h4>
        <DecafSearchbar showShortcutBadge />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          isVisible false
        </h4>
        <DecafSearchbar isVisible={false} />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Wrapper on (API parity, no visual change)
        </h4>
        <DecafSearchbar wrapper wrapperColor="primary" />
      </div>
    </div>
  ),
};

/**
 * @description Dark mode gallery under the dark palette: default, cancel button, shortcut
 * badge and disabled.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () => document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return <Story />;
    },
  ],
  render: () => (
    <div className="space-y-6">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Default
        </h4>
        <DecafSearchbar />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Cancel button always
        </h4>
        <DecafSearchbar showCancelButton="always" />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Shortcut badge
        </h4>
        <DecafSearchbar showShortcutBadge />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Disabled
        </h4>
        <DecafSearchbar disabled />
      </div>
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { shell: "dcf-searchbar-shell custom-shell" } },
};
