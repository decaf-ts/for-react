/**
 * @module stories/imenu
 * @description Storybook stories for DecafIMenu in the CSF3 meta pattern.
 * @summary Covers the default menu, rail, pinned, glass, drawer and interactive states,
 * collapse button positions, borders, hoverable false, rail fallback, dark mode, projected
 * content and token overrides.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { RgxServicesProvider } from "../../services/RgxContext.js";
import { DecafIMenu } from "./DecafIMenu.js";
import type { IDcfMenuItem } from "../menu/menu.builder.js";
import "./imenu.css";

const items: IDcfMenuItem[] = [
  { label: "Dashboard", url: "/dashboard", icon: "ti-dashboard" },
  {
    label: "Catalogue",
    icon: "ti-box",
    separator: true,
    expanded: true,
    children: [
      { label: "Products", url: "/products", icon: "ti-tag" },
      { label: "Categories", url: "/categories", icon: "ti-list" },
    ],
  },
  {
    label: "Settings",
    icon: "ti-settings",
    children: [
      { label: "Profile", url: "/profile", icon: "ti-user" },
      { label: "Billing", url: "/billing", icon: "ti-credit-card" },
    ],
  },
  { label: "Help", url: "/help", icon: "ti-help", footer: true },
];

const meta = {
  title: "Navigation/IMenu",
  component: DecafIMenu,
  parameters: { layout: "fullscreen" },
  args: {
    contentId: "story-content",
    items,
    type: "overlay",
    side: "start",
    swipeGesture: true,
    disabled: false,
    autoCloseOnNavigate: true,
    collapseButtonPosition: "inline",
    hoverable: true,
    borders: "all",
    glassEffect: false,
    collapsible: true,
    fixedOnly: false,
    breakpoint: 1200,
  },
  argTypes: {
    type: { control: "select", options: ["overlay", "reveal", "push"] },
    side: { control: "select", options: ["start", "end"] },
    borders: { control: "select", options: ["none", "top", "bottom", "all"] },
    collapseButtonPosition: { control: "select", options: ["inline", "below"] },
    collapsed: { control: "boolean" },
    fixed: { control: "boolean" },
    hoverable: { control: "boolean" },
    glassEffect: { control: "boolean" },
    collapsible: { control: "boolean" },
  },
} satisfies Meta<typeof DecafIMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Wraps a story in the router, providers and a content placeholder. */
function Frame({
  children,
  dark = false,
  initialEntry = "/dashboard",
}: {
  children: React.ReactNode;
  dark?: boolean;
  initialEntry?: string;
}): React.ReactElement {
  const { media } = useRgxBase();
  React.useEffect(() => {
    if (!dark) return;
    const previous = media.getColorScheme();
    void media.setColorScheme("dark");
    return () => {
      void media.setColorScheme(previous);
    };
  }, [dark, media]);
  return (
    <RgxServicesProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <div
          className={`flex h-[640px] w-full ${dark ? "dcf-palette-dark bg-gray-950" : "bg-white"}`}
        >
          {children}
          <main
            id="story-content"
            className="flex-1 p-6 text-sm text-gray-500 dark:text-gray-400"
          >
            Main content
          </main>
        </div>
      </MemoryRouter>
    </RgxServicesProvider>
  );
}

export const Default: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} />
    </Frame>
  ),
};

export const CollapsedRail: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} collapsed />
    </Frame>
  ),
};

export const Pinned: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} fixed />
    </Frame>
  ),
};

export const GlassOff: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} glassEffect={false} />
    </Frame>
  ),
};

export const Drawer: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} type="overlay" breakpoint={1600} />
    </Frame>
  ),
};

export const InteractiveStates: Story = {
  render: (args) => (
    <Frame initialEntry="/products">
      <DecafIMenu {...args} />
    </Frame>
  ),
};

export const ExpandedUnpinned: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} collapsed={false} fixed={false} />
    </Frame>
  ),
};

export const RailSeparatorMarkers: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} collapsed />
    </Frame>
  ),
};

export const CollapseButtonInline: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} collapseButtonPosition="inline" />
    </Frame>
  ),
};

export const CollapseButtonBelow: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} collapseButtonPosition="below" />
    </Frame>
  ),
};

export const BordersNone: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} borders="none" />
    </Frame>
  ),
};

export const BordersTop: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} borders="top" />
    </Frame>
  ),
};

export const BordersBottom: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} borders="bottom" />
    </Frame>
  ),
};

export const BordersAllBelow: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} borders="all" collapseButtonPosition="below" />
    </Frame>
  ),
};

export const HoverableFalse: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu {...args} hoverable={false} />
    </Frame>
  ),
};

export const RailFallbackIcon: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu
        {...args}
        collapsed
        items={[
          { label: "Dashboard", url: "/dashboard" },
          { label: "Help", url: "/help", footer: true },
        ]}
      />
    </Frame>
  ),
};

export const DarkMode: Story = {
  name: "Dark mode",
  render: (args) => (
    <Frame dark>
      <DecafIMenu {...args} />
    </Frame>
  ),
};

export const MenuMain: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu
        {...args}
        main={
          <div className="px-3 py-4 text-sm text-gray-500">
            Projected main content
          </div>
        }
      />
    </Frame>
  ),
};

export const MenuTop: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu
        {...args}
        top={
          <div className="px-3 pb-2 text-xs uppercase text-gray-400">
            Workspace
          </div>
        }
      />
    </Frame>
  ),
};

export const TokenOverride: Story = {
  render: (args) => (
    <Frame>
      <DecafIMenu
        {...args}
        className="[--dcf-sidebar-width:72px]"
        theme={{ header: "dcf-menu-header px-0" }}
      />
    </Frame>
  ),
};
