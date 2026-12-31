/**
 * @module stories/model-builder
 * @description Storybook stories for DecafModelBuilder in the CSF3 meta pattern.
 * @summary Shows the model builder with live preview disabled and wires the public surface to
 * Storybook Actions: `onStructuredOutputChange` and `onModelBuild` expose their payloads,
 * `onChildErrors` collects nested-builder errors, and the `flavour` / `blacklist` args
 * demonstrate the section-hiding contract. Closes with the live preview, theme override and
 * dark palette stories.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { registerDefaultComponents } from "../../lib/components/register-defaults.js";
import {
  DecafModelBuilder,
  type DecafModelBuilderProps,
} from "./DecafModelBuilder.js";

/** Saved structured-output definition used by the preloaded-definition story. */
const savedDefinition = {
  model: "Invoice",
  instructions: "Keep the answer short",
  modelConfig: {
    name: "Invoice",
    description: "Invoice summary",
    renderTag: "ngx-decaf-crud-form",
    renderProps: {},
    layoutTag: "ngx-decaf-crud-form",
    layoutCols: 1,
    layoutRows: 1,
    listModelTag: "",
    hasUilayout: true,
  },
  properties: [
    {
      name: "invoiceId",
      type: "number",
      primaryKey: true,
      validators: { required: true },
      ui: { label: "Invoice Id" },
    },
    {
      name: "customer",
      type: "string",
      primaryKey: false,
      ui: { label: "Customer" },
    },
  ],
};

function ensureDefaults(): void {
  registerDefaultComponents();
}

const meta = {
  title: "Builders/Model Builder",
  component: DecafModelBuilder,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => {
      ensureDefaults();
      return <Story />;
    },
  ],
  args: {
    theme: undefined,
    preview: false,
    flavour: "",
    blacklist: [],
    structuredOutputMode: false,
    definition: undefined,
    onStructuredOutputChange: fn(),
    onModelBuild: fn(),
    onChildErrors: fn(),
  },
  argTypes: {
    flavour: { control: "text" },
    blacklist: { control: "object" },
    structuredOutputMode: { control: "boolean" },
    definition: { control: "object" },
    preview: { control: "boolean" },
    onStructuredOutputChange: { control: false },
    onModelBuild: { control: false },
    onChildErrors: { control: false },
    theme: { control: false },
    node: { control: false },
    className: { control: false },
    uid: { control: false },
    locale: { control: false },
    enableDarkMode: { control: false },
    refreshing: { control: false },
  },
} satisfies Meta<typeof DecafModelBuilder>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Direct builder with output actions. */
export const Default: Story = {
  name: "Direct builder with output actions",
};

/** @description Blacklist hides configuration sections. */
export const BlacklistedSections: Story = {
  name: "Blacklist hides configuration sections",
  args: {
    // decorator-name keys from ModelBuilderBlacklist
    blacklist: ["uilayout", "uilayoutprop", "hideOn"],
  },
};

/** @description Saved definition restored on reopen. */
export const SavedDefinition: Story = {
  name: "Saved definition restored on reopen",
  args: {
    structuredOutputMode: true,
    definition: savedDefinition,
  },
};

/** @description Live preview panel beside the builder. */
export const LivePreview: Story = {
  name: "Live preview",
  args: { preview: true },
};

/** @description Consumer theme override merged over the default map. */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      panel: "flex flex-1 flex-col gap-4 rounded-xl border-2 border-primary-300 bg-white p-4",
    },
  },
};

const darkDecorator = (Story: React.ComponentType): React.ReactElement => (
  <div className="dcf-palette-dark">
    <Story />
  </div>
);

/** @description Dark palette. */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [darkDecorator],
};

export type { DecafModelBuilderProps };
