/**
 * @module stories/shell
 * @description Storybook stories for DecafShell in the CSF3 meta pattern.
 * @summary Covers the default shell, a custom model, menu options, footer items, a custom
 * footer, the inset pinned/collapsed palettes, and the projected main/top content places.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { MemoryRouter } from "react-router-dom";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { RgxServicesProvider } from "../../../services/RgxContext.js";
import type { IDcfRouteOptions } from "../../menu/menu.builder.js";
import { DecafShell } from "./DecafShell.js";
import { ShellHeader, ShellLogo, ShellMenu, ShellModel } from "./ShellModel.js";
import "./shell.css";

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
  { path: "/help", menu: { label: "Help", icon: "ti-help", footer: true } },
];

const meta = {
  title: "Structure/Shell",
  component: DecafShell,
  parameters: { layout: "fullscreen" },
  args: {
    routes,
  },
} satisfies Meta<typeof DecafShell>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Wraps a story in services, router and a fixed-height frame. */
function Frame({
  children,
  dark = false,
}: {
  children: React.ReactNode;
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
      <MemoryRouter initialEntries={["/dashboard"]}>
        <div
          className={`h-screen w-screen ${dark ? "dcf-palette-dark" : ""}`}
        >
          {children}
        </div>
      </MemoryRouter>
    </RgxServicesProvider>
  );
}

const shellContent = (
  <div className="p-6 text-sm text-gray-500 dark:text-gray-400">
    Routed page content
  </div>
);

export const Default: Story = {
  render: (args) => (
    <Frame>
      <DecafShell {...args} main={shellContent} />
    </Frame>
  ),
};

export const CustomModel: Story = {
  render: (args) => (
    <Frame>
      <DecafShell
        {...args}
        model={
          new ShellModel({
            menu: new ShellMenu({ glassEffect: false }),
            header: new ShellHeader({ showLangButton: "full" }),
            logo: new ShellLogo({ title: "Decaf", subtitle: "Console" }),
          })
        }
        main={shellContent}
      />
    </Frame>
  ),
};

export const MenuOptions: Story = {
  render: (args) => (
    <Frame>
      <DecafShell
        {...args}
        model={
          new ShellModel({
            menu: new ShellMenu({
              glassEffect: false,
              borders: "bottom",
              hoverable: false,
              collapseButtonPosition: "below",
            }),
          })
        }
        main={shellContent}
      />
    </Frame>
  ),
};

export const FooterItems: Story = {
  render: (args) => (
    <Frame>
      <DecafShell {...args} main={shellContent} />
    </Frame>
  ),
};

export const CustomFooterComponent: Story = {
  render: (args) => (
    <Frame>
      <DecafShell
        {...args}
        footer={
          <div className="px-3 py-2 text-xs text-gray-500">
            Custom shell footer
          </div>
        }
        main={shellContent}
      />
    </Frame>
  ),
};

export const InsetPinned: Story = {
  render: (args) => (
    <Frame>
      <DecafShell
        {...args}
        model={
          new ShellModel({
            inset: true,
            menu: new ShellMenu({ fixedOnly: true }),
            logo: new ShellLogo({ title: "Decaf" }),
          })
        }
        main={shellContent}
      />
    </Frame>
  ),
};

export const InsetCollapsed: Story = {
  render: (args) => (
    <Frame>
      <DecafShell
        {...args}
        model={
          new ShellModel({
            inset: true,
            logo: new ShellLogo({ title: "Decaf" }),
          })
        }
        main={shellContent}
      />
    </Frame>
  ),
};

export const InsetPinnedDark: Story = {
  render: (args) => (
    <Frame dark>
      <DecafShell
        {...args}
        model={
          new ShellModel({
            inset: true,
            menu: new ShellMenu({ fixedOnly: true }),
            logo: new ShellLogo({ title: "Decaf" }),
          })
        }
        main={
          <div className="p-6 text-sm text-gray-400">Inset dark content</div>
        }
      />
    </Frame>
  ),
};

export const InsetCollapsedDark: Story = {
  render: (args) => (
    <Frame dark>
      <DecafShell
        {...args}
        model={
          new ShellModel({
            inset: true,
            logo: new ShellLogo({ title: "Decaf" }),
          })
        }
        main={
          <div className="p-6 text-sm text-gray-400">Inset dark content</div>
        }
      />
    </Frame>
  ),
};

export const MenuMain: Story = {
  render: (args) => (
    <Frame>
      <DecafShell
        {...args}
        menuMain={
          <div className="px-3 py-4 text-sm text-gray-500">Custom menu panel</div>
        }
        main={shellContent}
      />
    </Frame>
  ),
};

export const MenuTop: Story = {
  render: (args) => (
    <Frame>
      <DecafShell
        {...args}
        menuTop={
          <div className="px-3 pb-2 text-xs uppercase text-gray-400">
            Workspace
          </div>
        }
        main={shellContent}
      />
    </Frame>
  ),
};

export const MainContent: Story = {
  render: (args) => (
    <Frame>
      <DecafShell
        {...args}
        main={
          <div className="p-6">
            <h2 className="text-base font-semibold">Custom main content</h2>
            <p className="text-sm text-gray-500">
              Replaces the default router outlet.
            </p>
          </div>
        }
      />
    </Frame>
  ),
};
