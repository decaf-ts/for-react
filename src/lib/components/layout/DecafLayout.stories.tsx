/**
 * @module stories/layout
 * @description Storybook stories for DecafLayout in the CSF3 meta pattern.
 * @summary Covers grid rows with titles, the flex mode, plain row blocks, borders, wrapItems,
 * dark mode, theme override and the ported `layout.css` utilities.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafLayout } from "./DecafLayout.js";
import { DecafCard } from "../card/DecafCard.js";
import { RgxRenderNode, RgxRenderSession } from "../../engine/render-tree.js";
import type { IRgxNode } from "../../engine/interfaces.js";
import "./layout.css";
import "./width.css";
import "./visibility.css";
import "./grid.css";
import "./flex.css";

interface IStoryEntry {
  row: number;
  col: number | string;
  title: string;
}

const DEFINITIONS: IStoryEntry[] = [
  { row: 1, col: 1, title: "First card" },
  { row: 1, col: 2, title: "Second card" },
  { row: 2, col: 1, title: "Third card" },
];

/**
 * @description Builds a layout node whose children render cards with the supplied entries.
 */
function layoutNode(entries: IStoryEntry[]): IRgxNode {
  const session = new RgxRenderSession(undefined, { globals: {} });
  const node = new RgxRenderNode({
    id: "layout-story",
    tag: "ngx-decaf-layout",
    kind: "display",
    session,
    props: {},
    componentType: DecafLayout as unknown as React.ComponentType,
  });
  entries.forEach((entry, index) => {
    node.children.push(
      new RgxRenderNode({
        id: `layout-story-${index}`,
        tag: "ngx-decaf-card",
        kind: "display",
        session,
        props: { ...entry },
        componentType: DecafCard as unknown as React.ComponentType,
      })
    );
  });
  return node;
}

const meta = {
  title: "Layout/Layout",
  component: DecafLayout,
  args: {
    rows: 2,
    cols: 2,
    gap: "small",
    grid: true,
    flexMode: false,
    borders: false,
    match: false,
    wrapItems: false,
    className: "",
    theme: undefined,
    node: layoutNode(DEFINITIONS),
  },
  render: (args) => <DecafLayout {...args} />,
  argTypes: {
    rows: { control: "number" },
    cols: { control: "number" },
    gap: {
      control: "select",
      options: ["collapse", "small", "medium", "large", ""],
    },
    grid: { control: "boolean" },
    flexMode: { control: "boolean" },
    borders: { control: "boolean" },
    match: { control: "boolean" },
    wrapItems: { control: "boolean" },
  },
} satisfies Meta<typeof DecafLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default grid layout driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Titled rows with the grid borders and match modifiers.
 */
export const TitledRows: Story = {
  name: "Titled rows",
  args: {
    rows: ["Identity", "Details"],
    cols: 2,
    borders: true,
    match: true,
    node: layoutNode(DEFINITIONS),
  },
};

/**
 * @description Flex mode with row-weight widths.
 */
export const FlexMode: Story = {
  name: "Flex mode",
  args: {
    rows: 1,
    cols: 1,
    flexMode: true,
    gap: "small",
    node: layoutNode([
      { row: 1, col: 1, title: "Weight 1" },
      { row: 1, col: 2, title: "Weight 2" },
      { row: 1, col: 3, title: "Weight 3" },
    ]),
  },
};

/**
 * @description Plain row blocks with the grid disabled.
 */
export const PlainRows: Story = {
  name: "Plain rows",
  args: { grid: false, flexMode: false, rows: 2 },
};

/**
 * @description Wrapped cell items.
 */
export const WrapItems: Story = {
  name: "Wrap items",
  args: { wrapItems: true, rows: 1, cols: 2 },
};

/**
 * @description Dark mode layout with the palette class on the document root.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  args: { borders: true },
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () => document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return <Story />;
    },
  ],
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { grid: false, flexMode: true, theme: { row: "dcf-layout-row custom-row" } },
};
