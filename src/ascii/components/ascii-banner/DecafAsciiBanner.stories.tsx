/**
 * @module stories/ascii/ascii-banner
 * @description Storybook stories for `DecafAsciiBanner` (`ngx-decaf-ascii-banner`) in the standard meta pattern.
 * @summary Covers the component driven by Controls (`Default`), every built-in font (`Fonts`),
 * every shadow style plus `none` (`Shadows`), all three effects (`Effects`), colour forms
 * (`Colors`), sizing options (`Sizing`), the bulk `options` object and option precedence
 * (`OptionsObject`), the mono pre fallback (`Mono`), partial theme override (`CustomTheme`),
 * invalid options and empty text (`InvalidOptions`, `Empty`) and the closing `Dark mode` story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  DecafAsciiBanner,
  type DecafAsciiBannerProps,
} from "./DecafAsciiBanner.js";
import { FONT_NAMES, SHADOW_NAMES } from "../ascii/ascii-fixtures.js";

const meta = {
  title: "Libraries/Ascii/Banner",
  component: DecafAsciiBanner,
  parameters: { layout: "padded" },
  args: {
    text: "DECAF",
    options: {},
    font: undefined,
    pixel: undefined,
    gap: undefined,
    shadow: undefined,
    fill: undefined,
    effect: undefined,
    speed: undefined,
    glint: undefined,
    type: undefined,
    color: undefined,
    shadowColor: undefined,
    pad: undefined,
    size: undefined,
    max: undefined,
    name: undefined,
    label: undefined,
    mono: false,
    fps: undefined,
    theme: undefined,
    className: "",
    uid: "dcf-ascii-banner-story",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
  },
  argTypes: {
    text: { control: "text", description: "Text drawn in block letters" },
    options: { control: "object", description: "BannerOptions object" },
    font: { control: "select", options: [undefined, ...FONT_NAMES], description: "Built-in font name or font object" },
    pixel: { control: "number", description: "Columns per font pixel" },
    gap: { control: "number", description: "Columns between letters" },
    shadow: {
      control: "select",
      options: [undefined, ...SHADOW_NAMES],
      description: "Shadow style, none, or a 16-character custom style",
    },
    fill: { control: "object", description: "Fill character or per-ground characters" },
    effect: { control: "inline-radio", options: [undefined, "glint", "type", "still"], description: "Motion effect" },
    speed: { control: "number", description: "Motion speed multiplier" },
    color: { control: "object", description: "Letter colour, fade array or per-theme colours" },
    shadowColor: { control: "object", description: "Shadow colour or per-theme colours" },
    pad: { control: "object", description: "Blank cells around the banner" },
    size: { control: "object", description: "Fixed size to centre the banner in" },
    max: { control: "number", description: "Maximum banner width" },
    name: { control: "text", description: "Banner own name" },
    label: { control: "text", description: "Accessible image name override" },
    mono: { control: "boolean", description: "Force coloured banners into a text pre" },
    fps: { control: "number", description: "Frame-rate override" },
    theme: { control: "object", description: "Partial banner theme override" },
    className: { control: "text", description: "Additional root classes" },
    uid: { control: "text", description: "Stable root identifier" },
    enableDarkMode: { control: "boolean", description: "Follow the media service dark palette" },
  },
} satisfies Meta<typeof DecafAsciiBanner>;
export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default banner driven by Controls. */
export const Default: Story = {};

/** @description Gallery rendering every built-in banner font side by side. */
export const Fonts: Story = {
  render: () => (
    <div className="grid gap-6 text-xs">
      {FONT_NAMES.map((font) => (
        <div key={font} className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">{font}</h4>
          <DecafAsciiBanner text="ASCII" font={font} shadow="none" effect="still" max={90} />
        </div>
      ))}
    </div>
  ),
};

/** @description Gallery rendering every shadow style plus `none`. */
export const Shadows: Story = {
  render: () => (
    <div className="grid gap-6 text-xs">
      {SHADOW_NAMES.map((shadow) => (
        <div key={shadow} className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">{shadow}</h4>
          <DecafAsciiBanner text="HI" shadow={shadow} effect="still" max={80} />
        </div>
      ))}
    </div>
  ),
};

/** @description Gallery of the three motion effects. */
export const Effects: Story = {
  render: () => (
    <div className="grid gap-6 text-xs">
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">glint</h4>
        <DecafAsciiBanner text="HI" effect="glint" speed={1} />
      </div>
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">type</h4>
        <DecafAsciiBanner text="HI" effect="type" type={{ step: 0.05 }} />
      </div>
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">still</h4>
        <DecafAsciiBanner text="HI" effect="still" />
      </div>
    </div>
  ),
};

/** @description Colour forms: a single colour, a fade, per-theme colours, `shadowColor` and `fill`. */
export const Colors: Story = {
  render: () => {
    const fade = ["#f97316", "#f778ba"];
    const themed = { light: "#1f2328", dark: "#f0f6fc" };
    const fill = { dark: "▓", light: "█" };
    return (
      <div className="grid gap-6 text-xs">
        <div className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">Single colour</h4>
          <DecafAsciiBanner text="GOLD" color="#f97316" shadow="rounded" effect="still" />
        </div>
        <div className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">Fade</h4>
          <DecafAsciiBanner text="FADE" color={fade} shadow="rounded" effect="still" />
        </div>
        <div className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">Per-theme colours</h4>
          <DecafAsciiBanner text="THEME" color={themed} shadow="rounded" effect="still" />
        </div>
        <div className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">Shadow colour</h4>
          <DecafAsciiBanner
            text="SHADE"
            color="#22c55e"
            shadowColor="#14532d"
            shadow="single"
            effect="still"
          />
        </div>
        <div className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">Ground fills</h4>
          <DecafAsciiBanner text="FILL" color={themed} fill={fill} shadow="none" effect="still" />
        </div>
      </div>
    );
  },
};

/** @description Sizing props: pixel, gap, pad, max and a fixed size box. */
export const Sizing: Story = {
  render: () => (
    <div className="grid gap-6 text-xs">
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">pixel 1</h4>
        <DecafAsciiBanner text="HI" pixel={1} shadow="single" effect="still" />
      </div>
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">pixel 3, gap 4</h4>
        <DecafAsciiBanner text="HI" pixel={3} gap={4} shadow="single" effect="still" />
      </div>
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">pad 2</h4>
        <DecafAsciiBanner text="HI" pad={2} shadow="double" effect="still" />
      </div>
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">max 40</h4>
        <DecafAsciiBanner text="NARROW" max={40} shadow="single" effect="still" />
      </div>
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">fixed size</h4>
        <DecafAsciiBanner
          text="HI"
          size={{ cols: 40, rows: 10 }}
          shadow="single"
          effect="still"
        />
      </div>
    </div>
  ),
};

/** @description Bulk `options` object, with individual props overriding the object values. */
export const OptionsObject: Story = {
  name: "Options object",
  args: {
    text: "OPT",
    options: { font: "round", shadow: "heavy", effect: "still", color: "#0ea5e9" },
    font: "tall",
    shadow: "none",
  },
};

/** @description Mono forces a coloured banner into a text pre. */
export const Mono: Story = {
  args: {
    text: "MONO",
    color: ["#f97316", "#f778ba"],
    shadow: "rounded",
    effect: "still",
    mono: true,
  },
};

/** @description Partial theme override with caller classes joined through `className`. */
export const CustomTheme: Story = {
  name: "Custom theme",
  args: {
    text: "THEME",
    effect: "still",
    className: "text-primary-500",
    theme: {
      root: "block rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 p-4",
    },
  },
};

/** @description Invalid options make `banner()` throw; the component logs a warning and renders no surface. */
export const InvalidOptions: Story = {
  name: "Invalid options",
  args: {
    text: "DECAF",
    font: "missing" as never,
    shadow: "not-a-shadow" as never,
  },
};

/** @description Empty text edge case: nothing is rendered. */
export const Empty: Story = {
  args: { text: "   " },
};

/** @description Closing story in dark mode. */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => (
      <div className="dcf-palette-dark">
        <Story />
      </div>
    ),
  ],
  args: {
    ...({ text: undefined } as Partial<DecafAsciiBannerProps>),
  },
  render: () => {
    const fade = ["#f97316", "#f778ba"];
    const themed = { light: "#1f2328", dark: "#f0f6fc" };
    return (
      <div className="grid gap-6 text-xs">
        <div className="overflow-x-auto">
          <DecafAsciiBanner text="DECAF" color={fade} shadow="rounded" effect="still" />
        </div>
        <div className="overflow-x-auto">
          <DecafAsciiBanner
            text="BANNER"
            font="tall"
            color={themed}
            shadow="double"
            effect="still"
          />
        </div>
        <div className="overflow-x-auto">
          <DecafAsciiBanner
            text="MONO"
            color={fade}
            shadow="rounded"
            effect="still"
            mono
          />
        </div>
      </div>
    );
  },
};
