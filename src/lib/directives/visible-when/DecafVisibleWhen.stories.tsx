/**
 * @module stories/visible-when
 * @description Storybook stories for DecafVisibleWhen and RgxAccessRulesProvider in the CSF3
 * meta pattern.
 * @summary Covers synchronously allowed and denied content, the else branch, a Promise rule
 * and nested providers merging rules by name.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafVisibleWhen } from "./DecafVisibleWhen.js";
import { RgxAccessRulesProvider, type AccessRules } from "./config.js";

const meta = {
  title: "Layout/Visible When",
  component: DecafVisibleWhen,
  parameters: { layout: "padded" },
  args: {
    requires: "items.read",
    operation: "read",
    rule: "default",
    else: <p className="text-sm text-error-600">Access denied</p>,
    children: (
      <div className="rounded-lg border border-success-500 p-4 text-sm text-success-700">
        Allowed content
      </div>
    ),
  },
} satisfies Meta<typeof DecafVisibleWhen>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Rule allows synchronously.
 */
export const Allowed: Story = {
  decorators: [
    (Story) => (
      <RgxAccessRulesProvider rules={{ default: () => true }}>
        <Story />
      </RgxAccessRulesProvider>
    ),
  ],
};

/**
 * @description Rule denies and renders the else branch.
 */
export const Denied: Story = {
  decorators: [
    (Story) => (
      <RgxAccessRulesProvider rules={{ default: () => false }}>
        <Story />
      </RgxAccessRulesProvider>
    ),
  ],
};

/**
 * @description Decides from the rule context values.
 */
export const FromContext: Story = {
  name: "From context",
  decorators: [
    (Story) => {
      const rules: AccessRules = {
        default: ({ requires, operation }) =>
          requires === "items.manage" && operation === "update",
      };
      return (
        <RgxAccessRulesProvider rules={rules}>
          <Story />
        </RgxAccessRulesProvider>
      );
    },
  ],
};

/**
 * @description Asynchronous Promise rule resolving to true after a delay.
 */
export const AsyncAllowed: Story = {
  name: "Async allowed",
  decorators: [
    (Story) => (
      <RgxAccessRulesProvider
        rules={{
          default: () =>
            new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 300)),
        }}
      >
        <Story />
      </RgxAccessRulesProvider>
    ),
  ],
};

/**
 * @description Nested providers merge rules by name with the nearest level winning.
 */
export const NestedProviders: Story = {
  name: "Nested providers",
  render: (args) => (
    <RgxAccessRulesProvider rules={{ default: () => false }}>
      <RgxAccessRulesProvider rules={{ default: () => true }}>
        <DecafVisibleWhen {...args} />
      </RgxAccessRulesProvider>
    </RgxAccessRulesProvider>
  ),
};
