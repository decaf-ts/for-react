/**
 * @module stories/not-found
 * @description Storybook stories for DecafNotFound (404 page) in the CSF3 meta pattern.
 * @summary Covers the default rendering with the footer hidden, the branded variant with
 * `appName`, the dark-palette gallery and the theme override story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { useRgxBase } from "../../../hooks/useRgxBase.js";
import { RgxServicesProvider } from "../../../services/RgxContext.js";
import { DecafNotFound } from "./DecafNotFound.js";

const meta = {
  title: "Feedback/Not Found",
  component: DecafNotFound,
  parameters: { layout: "fullscreen" },
  args: {
    theme: undefined,
    appName: "",
    homeRoute: "/",
  },
} satisfies Meta<typeof DecafNotFound>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Dark-palette frame used by the dark story. */
function DarkFrame({ children }: { children: React.ReactNode }): React.ReactElement {
  const { media } = useRgxBase();
  React.useEffect(() => {
    const previous = media.getColorScheme();
    void media.setColorScheme("dark");
    return () => {
      void media.setColorScheme(previous);
    };
  }, [media]);
  return (
    <div className="dcf-palette-dark bg-gray-900">
      <RgxServicesProvider>{children}</RgxServicesProvider>
    </div>
  );
}

export const Default: Story = {};

export const WithAppName: Story = {
  name: "With app name",
  args: { appName: "SaaSKit", homeRoute: "/" },
};

export const DarkMode: Story = {
  name: "Dark mode",
  render: () => (
    <DarkFrame>
      <div className="space-y-6">
        <DecafNotFound appName="" homeRoute="/" />
        <DecafNotFound appName="SaaSKit" homeRoute="/" />
      </div>
    </DarkFrame>
  ),
};

export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { base: "bg-gray-50 dark:bg-gray-900" } },
};
