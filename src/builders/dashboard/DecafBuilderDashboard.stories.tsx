/**
 * @module stories/builder-dashboard
 * @description Storybook stories for DecafBuilderDashboard in the CSF3 meta pattern.
 * @summary Covers create, update, read and delete operations, the edit/view display modes, the
 * floating edit button anchor variants, saved layouts, custom grid dimensions, output actions
 * and the local dark palette. Add a card from the palette to exercise drag, resize and save;
 * switch `mode` (or click the floating cog button in view mode) to flip between composing and
 * viewing. Rows are always unlimited in this builder generation (`rows` resolves to `0`), so
 * the canvas grows with its widgets and no row-limit story exists.
 */
import React from "react";
import "gridstack/dist/gridstack.min.css";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { dashcomponent } from "@decaf-ts/ui-decorators";
import { fn } from "storybook/test";
import { registerDefaultComponents } from "../../lib/components/register-defaults.js";
import { DecafCard } from "../../lib/components/card/DecafCard.js";
import {
  DecafBuilderDashboard,
  type DecafBuilderDashboardProps,
} from "./DecafBuilderDashboard.js";
import type { DashDocument } from "./builder-dashboard.types.js";

// Story-only palette entry; the card remains an ordinary library component.
dashcomponent("ngx-decaf-card", {
  label: "Card",
  defaultSize: { cols: 2, rows: 1 },
})(DecafCard);

const saved: DashDocument = {
  name: "Example dashboard",
  cols: 4,
  rows: 4,
  placements: [
    {
      id: "card_1",
      tag: "ngx-decaf-card",
      labelKey: "Card",
      col: 1,
      row: 1,
      cols: 2,
      rows: 1,
      config: { title: "Revenue", description: "Example dashboard card" },
    },
  ],
};

function ensureDefaults(): void {
  registerDefaultComponents();
}

const meta = {
  title: "Builders/Dashboard Builder",
  component: DecafBuilderDashboard,
  parameters: { layout: "padded" },
  decorators: [
    (Story) => {
      ensureDefaults();
      return <Story />;
    },
  ],
  args: {
    operation: OperationKeys.CREATE,
    mode: "edit",
    buttonEditPosition: "bottom-right",
    cols: 4,
    rows: 0,
    allowDuplicates: false,
    showGrid: true,
    onSave: fn(),
    onDeleted: fn(),
    onModeChange: fn(),
  },
  argTypes: {
    mode: { control: "radio", options: ["edit", "view"] },
    buttonEditPosition: {
      control: "select",
      options: [
        "top-left",
        "top-center",
        "top-right",
        "bottom-left",
        "bottom-right",
      ],
    },
    node: { control: false },
    ref: { control: false },
    theme: { control: false },
    catalog: { control: false },
    confirmDelete: { control: false },
    handlers: { control: false },
    events: { control: false },
    onSave: { control: false },
    onDeleted: { control: false },
    onModeChange: { control: false },
    onColsChange: { control: false },
    onGapChange: { control: false },
    onDensityChange: { control: false },
    onLayoutChange: { control: false },
    onShowGridChange: { control: false },
    onAllowDuplicatesChange: { control: false },
    onListenEvent: { control: false },
  },
} satisfies Meta<typeof DecafBuilderDashboard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default create-mode composer. */
export const Default: Story = {};

/** @description Update operation restoring a saved composition. */
export const Update: Story = {
  args: { operation: OperationKeys.UPDATE, document: saved },
};

/** @description Read renders through the chromeless view surface (mode `view`). */
export const Read: Story = {
  args: {
    operation: OperationKeys.READ,
    document: saved,
    mode: "view",
  },
};

/** @description Whole-dashboard delete confirmation. */
export const Delete: Story = {
  args: { operation: OperationKeys.DELETE, document: saved },
};

/** @description Custom grid dimensions. */
export const CustomGrid: Story = {
  args: { cols: 6, rows: 3 },
};

/** @description View mode over a saved document with the floating edit button. */
export const View: Story = {
  name: "View Mode",
  args: { mode: "view", document: saved },
  parameters: {
    docs: {
      description: {
        story:
          'View mode renders the saved document through the Decaf renderer with no editor chrome. The floating cog button (hover to expand "Edit Dashboard") returns to the editor.',
      },
    },
  },
};

/** @description View mode without a document renders the live canvas snapshot. */
export const ViewLive: Story = {
  name: "View Live Canvas",
  args: { mode: "view" },
  parameters: {
    docs: {
      description: {
        story:
          "View mode without a document renders the live canvas snapshot as it stood at the switch — here the empty view keeps only the renderer surface and the floating button.",
      },
    },
  },
};

/** @description Floating edit button anchored at top-left. */
export const ViewTopLeft: Story = {
  name: "View Edit Button Top Left",
  args: { mode: "view", document: saved, buttonEditPosition: "top-left" },
  parameters: {
    docs: {
      description: {
        story:
          "The floating edit button anchored at top-left through buttonEditPosition; invalid values fall back to bottom-right.",
      },
    },
  },
};

/** @description Default duplicates policy disables the already placed palette entry. */
export const NoDuplicates: Story = {
  name: "Duplicates Denied",
  args: { document: saved },
  parameters: {
    docs: {
      description: {
        story:
          "Default policy: the Card is already placed, so its palette entry renders disabled at the end of the list until the tile is removed.",
      },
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

export type { DecafBuilderDashboardProps };
