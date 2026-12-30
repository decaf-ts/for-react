/**
 * @module stories/menu
 * @description Storybook stories for DecafMenu in the CSF3 meta pattern.
 * @summary Covers default routes, collapsed rail, filtering, active route, pinned state,
 * empty state, footer items, projected footer, narrow viewport, dark mode and the
 * projected main/top content places.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { RgxServicesProvider } from "../../services/RgxContext.js";
import { DecafMenu } from "./DecafMenu.js";
import type { IDcfMenuItem, IDcfRouteOptions } from "./menu.builder.js";
import "./menu.css";

const routes: IDcfRouteOptions[] = [
  { path: "/dashboard", menu: { label: "Dashboard", icon: "ti-dashboard" } },
  {
    path: "/catalogue",
    menu: { label: "Catalogue", icon: "ti-box", separator: true },
    children: [
      { path: "/products", menu: { label: "Products", icon: "ti-tag" } },
      { path: "/categories", menu: { label: "Categories", icon: "ti-list" } },
    ],
  },
  {
    path: "/settings",
    menu: { label: "Settings", icon: "ti-settings" },
    children: [
      { path: "/profile", menu: { label: "Profile", icon: "ti-user" } },
      { path: "/billing", menu: { label: "Billing", icon: "ti-credit-card" } },
    ],
  },
  { path: "/help", menu: { label: "Help", icon: "ti-help", footer: true } },
];

const footerItems: IDcfMenuItem[] = [
  { label: "Dashboard", url: "/dashboard", icon: "ti-dashboard" },
  {
    label: "Catalogue",
    icon: "ti-box",
    separator: true,
    children: [
      { label: "Products", url: "/products", icon: "ti-tag" },
      { label: "Categories", url: "/categories", icon: "ti-list" },
    ],
  },
  { label: "Help", url: "/help", icon: "ti-help", footer: true },
];

const meta = {
  title: "Navigation/Menu",
  component: DecafMenu,
  parameters: { layout: "fullscreen" },
  args: {
    routes,
    collapsible: true,
    fixedOnly: false,
    breakpoint: 1200,
  },
  argTypes: {
    collapsed: { control: "boolean" },
    fixed: { control: "boolean" },
    collapsible: { control: "boolean" },
    fixedOnly: { control: "boolean" },
    breakpoint: { control: "number" },
  },
} satisfies Meta<typeof DecafMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Wraps a story in the router and a fixed-height frame. */
function Frame({
  children,
  initialEntry = "/dashboard",
  dark = false,
}: {
  children: React.ReactNode;
  initialEntry?: string;
  dark?: boolean;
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
        </div>
      </MemoryRouter>
    </RgxServicesProvider>
  );
}

export const Default: Story = {
  render: (args) => (
    <Frame>
      <DecafMenu {...args} />
    </Frame>
  ),
};

export const Collapsed: Story = {
  render: (args) => (
    <Frame>
      <DecafMenu {...args} collapsed />
    </Frame>
  ),
};

export const WithFilter: Story = {
  render: (args) => (
    <Frame>
      <DecafMenu
        {...args}
        filterHandler={(route) => route.path !== "/settings"}
      />
    </Frame>
  ),
};

export const ActiveRoute: Story = {
  render: (args) => (
    <Frame initialEntry="/products">
      <DecafMenu {...args} />
    </Frame>
  ),
};

export const Fixed: Story = {
  render: (args) => (
    <Frame>
      <DecafMenu {...args} fixed />
    </Frame>
  ),
};

export const Empty: Story = {
  args: { routes: [] },
  render: (args) => (
    <Frame>
      <DecafMenu {...args} />
    </Frame>
  ),
};

export const WithFooterItems: Story = {
  args: { items: footerItems },
  render: (args) => (
    <Frame>
      <DecafMenu {...args} />
    </Frame>
  ),
};

export const WithProjectedFooter: Story = {
  args: { items: footerItems },
  render: (args) => (
    <Frame>
      <DecafMenu
        {...args}
        footer={
          <div className="px-3 py-2 text-xs text-gray-500">
            Projected footer
          </div>
        }
      />
    </Frame>
  ),
};

export const NarrowViewport: Story = {
  args: { breakpoint: 900 },
  render: (args) => (
    <Frame>
      <DecafMenu {...args} />
    </Frame>
  ),
};

export const DarkMode: Story = {
  name: "Dark mode",
  render: (args) => (
    <Frame dark>
      <DecafMenu {...args} />
    </Frame>
  ),
};

export const MenuMain: Story = {
  render: (args) => (
    <Frame>
      <DecafMenu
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
      <DecafMenu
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
