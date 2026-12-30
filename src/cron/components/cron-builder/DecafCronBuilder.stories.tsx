/**
 * @module stories/cron-builder
 * @description Storybook stories for DecafCronBuilder in the CSF3 meta pattern.
 * @summary Covers the default builder driven by Controls, the multiple-expression
 * accumulation flow, the limited-preset variant, the disabled and read-only states, a
 * theme override and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { useRgxBase } from "../../../lib/hooks/useRgxBase.js";
import { DecafCronBuilder } from "./DecafCronBuilder.js";

const meta = {
  title: "Libraries/Cron/Cron Builder",
  component: DecafCronBuilder,
  parameters: { layout: "padded" },
  args: {
    cron: "0 9 * * *",
    label: "Schedule",
    isReadOnlyOperation: false,
    fields: ["minute", "hour", "day", "month", "weekday"],
    value: "0 9 * * *",
    describeCron: true,
    disabled: false,
    hideDaily: false,
    hideInterval: false,
    hideWeekly: false,
    multiple: false,
    hideFields: false,
    compact: false,
    onChange: fn(),
    onValueChange: fn(),
  },
  argTypes: {
    cron: { control: "text", description: "Initial cron expression contract member" },
    label: { control: "text", description: "Label used by the read-only view" },
    isReadOnlyOperation: {
      control: "boolean",
      description: "Shows the read-only schedule view",
    },
    fields: {
      control: "check",
      options: ["minute", "hour", "day", "month", "weekday"],
      description: "Raw cron fields shown in the editor",
    },
    value: { control: "text", description: "Generated cron expression" },
    describeCron: {
      control: "boolean",
      description: "Shows a localized natural-language description",
    },
    disabled: { control: "boolean", description: "Disables editor controls" },
    hideDaily: { control: "boolean", description: "Hides the daily preset" },
    hideInterval: { control: "boolean", description: "Hides interval presets" },
    hideWeekly: { control: "boolean", description: "Hides the weekday preset" },
    multiple: {
      control: "boolean",
      description: "Allows accumulating semicolon-separated expressions",
    },
    hideFields: { control: "boolean", description: "Hides the raw cron fields" },
    compact: { control: "boolean", description: "Intake-schedule layout" },
    onChange: { control: false },
    onValueChange: { control: false },
    formControl: { control: false },
    handlers: { control: false },
    events: { control: false },
    displayedSchedule: { control: false },
    className: { control: false },
    uid: { control: false },
    enableDarkMode: { control: false },
  },
} satisfies Meta<typeof DecafCronBuilder>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default builder driven by Controls. */
export const Default: Story = {};

/** @description Accumulate several semicolon-separated expressions. */
export const MultipleExpressions: Story = {
  name: "Multiple expressions",
  args: { multiple: true, value: "0 9 * * *;30 8 * * 1-5" },
};

/** @description Daily and interval presets hidden. */
export const LimitedPresets: Story = {
  name: "Limited presets",
  args: { hideDaily: true, hideInterval: true },
};

/** @description Disabled builder. */
export const Disabled: Story = {
  args: { disabled: true },
};

/** @description Read-only schedule view. */
export const ReadOnly: Story = {
  name: "Read only",
  args: { isReadOnlyOperation: true, label: "Medication schedule" },
};

/** @description Theme override applied to the root slot. */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { root: "rounded-lg border border-primary-500 p-4" } },
};

/** @description Builder under the dark palette. */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      const { media } = useRgxBase();
      React.useEffect(() => {
        const previous = media.getColorScheme();
        void media.setColorScheme("dark");
        return () => {
          void media.setColorScheme(previous);
        };
      }, [media]);
      return (
        <div className="bg-gray-950 p-4">
          <Story />
        </div>
      );
    },
  ],
  args: { value: "0 9 * * *", describeCron: true },
};
