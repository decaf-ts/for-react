/**
 * @module stories/empty-state
 * @description Storybook stories for DecafEmptyState in the CSF3 meta pattern.
 * @summary Covers the default empty state through Controls, the action button fills, colors
 * and sizes, the icon sizes, the message-only, loading and search-result states, dark mode and
 * the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafEmptyState } from "./DecafEmptyState.js";

const meta = {
  title: "Surfaces/Empty State",
  component: DecafEmptyState,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    icon: "folder-open",
    title: "No records yet",
    subtitle: "Create the first record to get started.",
    buttonText: "Create record",
    showIcon: true,
    iconSize: "large",
    iconColor: "medium",
    fill: "solid",
    color: "primary",
    size: "default",
    refreshing: false,
    translatable: true,
    onButton: fn(),
  },
  argTypes: {
    icon: {
      control: "text",
      description: "Registered Tabler icon name (sprite #tabler-<name>)",
    },
    showIcon: { control: "boolean", description: "Whether the icon block renders" },
    title: { control: "text", description: "Card title (translated when translatable)" },
    subtitle: {
      control: "text",
      description: "Card subtitle (translated when translatable; {0} interpolates searchValue)",
    },
    buttonText: { control: "text", description: "Action button label; empty hides the button" },
    fill: {
      control: "inline-radio",
      options: ["solid", "outline", "light", "clear"],
      description: "Visual fill treatment of the action button",
    },
    size: {
      control: "inline-radio",
      options: ["small", "default", "large"],
      description: "Action button size scaling",
    },
    iconSize: {
      control: "inline-radio",
      options: ["large", "small"],
      description: "Icon size preset",
    },
    iconColor: { control: "text", description: "Color token of the icon" },
    titleColor: { control: "text", description: "dcf-color- token appended to the title classes" },
    subtitleColor: {
      control: "text",
      description: "dcf-color- token appended to the subtitle classes",
    },
    searchValue: { control: "text", description: "Value interpolated into the subtitle ({0})" },
    translatable: {
      control: "boolean",
      description: "Whether title, subtitle and button texts go through translation",
    },
    refreshing: { control: "boolean", description: "Shows the skeleton placeholder instead of the card" },
  },
} satisfies Meta<typeof DecafEmptyState>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default empty state driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Gallery of the action button fill treatments.
 */
export const Fills: Story = {
  name: "Fills",
  render: () => (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      {(["clear", "light", "outline", "solid"] as const).map((fill) => (
        <DecafEmptyState
          key={fill}
          icon="inbox"
          title={`${fill[0].toUpperCase()}${fill.slice(1)} fill`}
          subtitle="Action button with a fill treatment"
          buttonText="Create record"
          fill={fill}
        />
      ))}
    </div>
  ),
};

/**
 * @description Gallery of the action button color tokens.
 */
export const Colors: Story = {
  name: "Colors",
  render: () => (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      {(
        [
          ["primary", "Primary"],
          ["success", "Success"],
          ["warning", "Warning"],
          ["danger", "Danger"],
          ["info", "Info"],
          ["dark", "Dark"],
        ] as const
      ).map(([color, label]) => (
        <DecafEmptyState
          key={color}
          icon="inbox"
          title={label}
          subtitle="Action button colored with the token"
          buttonText="Create record"
          color={color}
        />
      ))}
    </div>
  ),
};

/**
 * @description Gallery of the action button size presets.
 */
export const Sizes: Story = {
  name: "Sizes",
  render: () => (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      {(["small", "default", "large"] as const).map((size) => (
        <DecafEmptyState
          key={size}
          icon="inbox"
          title={`${size} button`}
          subtitle="Action button sized with the preset"
          buttonText="Create record"
          size={size}
        />
      ))}
    </div>
  ),
};

/**
 * @description Gallery of the icon size presets.
 */
export const IconSizes: Story = {
  name: "Icon sizes",
  render: () => (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <DecafEmptyState
        icon="mail"
        title="Large icon"
        subtitle="The large preset (default)"
        buttonText="Create record"
        iconSize="large"
      />
      <DecafEmptyState
        icon="mail"
        title="Small icon"
        subtitle="The small preset"
        buttonText="Create record"
        iconSize="small"
      />
    </div>
  ),
};

/**
 * @description Message-only empty state with no icon and no action button.
 */
export const MessageOnly: Story = {
  name: "Message only",
  args: { showIcon: false, buttonText: "" },
};

/**
 * @description Refresh skeleton replaces the card while the underlying data refreshes.
 */
export const Loading: Story = {
  args: { refreshing: true },
};

/**
 * @description Search-miss state with a literal subtitle carrying the search term through {0}.
 */
export const SearchResult: Story = {
  name: "Search result",
  args: {
    icon: "search",
    title: "No results found",
    subtitle: "No results for {0}",
    searchValue: "Ada",
    buttonText: "",
  },
};

/**
 * @description Dark mode empty state under the dark palette.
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
  args: {
    icon: "database-off",
    title: "No data found",
    subtitle: "The repository returned no rows.",
    buttonText: "Create record",
    titleColor: "danger",
    subtitleColor: "warning",
    iconColor: "danger",
  },
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { spinnerContainer: "dcf-spinner-container custom-container" } },
};
