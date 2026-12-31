/**
 * @module stories/image-grid
 * @description Storybook stories for DecafImageGrid in the CSF3 meta pattern.
 * @summary Covers the 1/2/3 column responsive grids, captioned and captionless cells, the
 * grid className contract, dark mode and the theme override over the local grid assets.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafImageGrid } from "./DecafImageGrid.js";

const GRID_IMAGES = [
  { src: "/assets/images/grid-image/image-04.svg", alt: "Grid image one" },
  { src: "/assets/images/grid-image/image-05.svg" },
  { src: "/assets/images/grid-image/image-06.svg", alt: "Grid image three" },
];

const meta = {
  title: "Surfaces/Image Grid",
  component: DecafImageGrid,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    images: GRID_IMAGES,
    columns: 2,
    className: "",
    loading: "lazy",
  },
  argTypes: {
    loading: {
      control: "inline-radio",
      options: ["lazy", "eager"],
      description: "Native loading attribute forwarded to every rendered image",
    },
    columns: {
      control: "inline-radio",
      options: [1, 2, 3],
      description: "Logical column count (unknown values fall back to 2)",
    },
    className: {
      control: "text",
      description: "Extra classes appended to the grid wrapper",
    },
  },
} satisfies Meta<typeof DecafImageGrid>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default two-column grid.
 */
export const Default: Story = {
  render: (args) => (
    <div className="max-w-5xl">
      <DecafImageGrid {...args} />
    </div>
  ),
};

/**
 * @description One, two and three column layouts side by side.
 */
export const Columns: Story = {
  name: "Grid columns",
  render: () => (
    <div className="max-w-5xl space-y-8">
      {([1, 2, 3] as const).map((columns) => (
        <div key={columns}>
          <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
            columns: {columns}
          </p>
          <DecafImageGrid images={GRID_IMAGES} columns={columns} />
        </div>
      ))}
    </div>
  ),
};

/**
 * @description Grid with captioned and captionless entries.
 */
export const GridCaptions: Story = {
  name: "Grid captions",
  args: {
    columns: 3,
    images: [
      {
        src: "/assets/images/grid-image/image-04.svg",
        alt: "Grid image one",
        caption: "Caption for image one",
      },
      { src: "/assets/images/grid-image/image-05.svg", alt: "Grid image two" },
      {
        src: "/assets/images/grid-image/image-06.svg",
        alt: "Grid image three",
        caption: "Caption for image three",
      },
    ],
  },
  render: (args) => (
    <div className="max-w-5xl">
      <DecafImageGrid {...args} />
    </div>
  ),
};

/**
 * @description Grid wrapper `className` override.
 */
export const GridCustomClass: Story = {
  name: "Grid custom class",
  args: { className: "rounded-xl border border-primary-500 p-3" },
  render: (args) => (
    <div className="max-w-2xl">
      <DecafImageGrid {...args} />
    </div>
  ),
};

/**
 * @description Dark mode grid under the dark palette.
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
  args: { columns: 3 },
  render: (args) => (
    <div className="max-w-5xl">
      <DecafImageGrid {...args} />
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { figure: "m-0 flex flex-col gap-4" } },
  render: (args) => (
    <div className="max-w-5xl">
      <DecafImageGrid {...args} />
    </div>
  ),
};
