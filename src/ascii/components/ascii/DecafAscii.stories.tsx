/**
 * @module stories/ascii/ascii
 * @description Storybook stories for `DecafAscii` (`ngx-decaf-ascii`) in the standard meta pattern.
 * @summary Covers the component driven by Controls (`Default`), static and animated pieces,
 * option-driven and direct pieces, animation playback (`Playback`, `FpsOverride`), canvas pieces
 * (`CanvasPieces`, `CanvasTraces`), mono text fallback (`Mono`), width handling
 * (`WideCharacters`), theme override (`CustomTheme`), unknown and empty piece states
 * (`UnknownPiece`, `Empty`) and a closing `Dark mode` story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { cellWidth } from "../../width.js";
import { DecafAscii, type DecafAsciiProps } from "./DecafAscii.js";
import {
  ANIMATED_PIECES,
  CANVAS_PIECES,
  STATIC_PIECES,
  TRACE_PIECE,
  WIDTH_PIECE,
  WIDTH_SAMPLES,
} from "./ascii-fixtures.js";

const meta = {
  title: "Libraries/Ascii/Ascii",
  component: DecafAscii,
  parameters: { layout: "padded" },
  args: {
    piece: "donut",
    options: {},
    label: undefined,
    mono: false,
    fps: undefined,
    theme: undefined,
    className: "",
    uid: "dcf-ascii-story",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
  },
  argTypes: {
    piece: { control: "text", description: "Piece name, piece object or piece module" },
    options: { control: "object", description: "MountOptions forwarded to mount()" },
    label: { control: "text", description: "Accessible image name" },
    mono: { control: "boolean", description: "Force coloured pieces into a text pre" },
    fps: { control: "number", description: "Frame-rate override" },
    theme: { control: "object", description: "Partial ascii theme override" },
    className: { control: "text", description: "Additional surface classes" },
    uid: { control: "text", description: "Stable surface identifier" },
    enableDarkMode: { control: "boolean", description: "Follow the media service dark palette" },
  },
} satisfies Meta<typeof DecafAscii>;
export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default piece driven by Controls. */
export const Default: Story = {};

/** @description Gallery of representative static text pieces plus the option-driven `big-text` piece. */
export const StaticPieces: Story = {
  name: "Static pieces",
  render: () => (
    <div className="space-y-6 text-xs">
      {STATIC_PIECES.map((piece) => (
        <div key={piece.name} className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">{piece.label}</h4>
          <DecafAscii piece={piece.name} label={piece.label} />
        </div>
      ))}
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">Big text (options.text)</h4>
        <DecafAscii piece="big-text" options={{ text: "ASCII" }} label="Big text" />
      </div>
    </div>
  ),
};

/** @description Gallery of representative animated text pieces. */
export const AnimatedPieces: Story = {
  name: "Animated pieces",
  render: () => (
    <div className="grid gap-6 text-xs md:grid-cols-2">
      {ANIMATED_PIECES.map((piece) => (
        <div key={piece.name} className="overflow-x-auto">
          <h4 className="mb-2 text-sm font-semibold">{piece.label}</h4>
          <DecafAscii piece={piece.name} label={piece.label} />
        </div>
      ))}
    </div>
  ),
};

/** @description Playback controls through `options`: forced motion plus the `fps` override. */
export const Playback: Story = {
  args: {
    piece: "cat",
    fps: 12,
    options: { motion: true },
    label: "Cat with forced motion",
  },
};

/** @description Frame-rate override through the dedicated `fps` prop, which wins over `options.fps`. */
export const FpsOverride: Story = {
  name: "FPS override",
  args: {
    piece: "donut",
    fps: 4,
    options: { fps: 60 },
    label: "Slow donut",
  },
};

/** @description Gallery of coloured pieces drawn on a canvas. */
export const CanvasPieces: Story = {
  name: "Canvas pieces",
  render: () => (
    <div className="grid gap-6 md:grid-cols-2">
      {CANVAS_PIECES.map((piece) => (
        <div key={piece.name} className="min-w-0">
          <h4 className="mb-2 text-sm font-semibold">{piece.label}</h4>
          <DecafAscii piece={piece.name} label={piece.label} />
        </div>
      ))}
    </div>
  ),
};

/** @description Canvas traces: per-cell colour indices and full-width glyphs beside the mono fallback. */
export const CanvasTraces: Story = {
  name: "Canvas traces",
  render: () => (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <h4 className="mb-2 text-sm font-semibold">Canvas with palette and wide glyphs</h4>
        <DecafAscii piece={TRACE_PIECE} label="Canvas trace" />
      </div>
      <div>
        <h4 className="mb-2 text-sm font-semibold">Mono fallback</h4>
        <DecafAscii piece={TRACE_PIECE} mono label="Canvas trace mono" />
      </div>
    </div>
  ),
};

/** @description The `mono` prop forces a coloured piece into a text pre. */
export const Mono: Story = {
  args: {
    piece: "rust",
    mono: true,
    label: "Rust logo in mono",
  },
};

/** @description Width handling: `cellWidth` values beside a direct piece with full-width characters. */
export const WideCharacters: Story = {
  name: "Wide characters",
  render: () => (
    <div className="grid gap-6 md:grid-cols-2">
      <div>
        <h4 className="mb-2 text-sm font-semibold">cellWidth</h4>
        <table className="w-full max-w-xs text-left text-sm">
          <thead>
            <tr className="border-b border-gray-200 dark:border-gray-700">
              <th className="py-1">Character</th>
              <th className="py-1">Cells</th>
            </tr>
          </thead>
          <tbody>
            {WIDTH_SAMPLES.map((char) => (
              <tr key={char} className="border-b border-gray-100 dark:border-gray-800">
                <td className="py-1 font-mono">{char}</td>
                <td className="py-1">{cellWidth(char.charCodeAt(0))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="space-y-4">
        <div>
          <h4 className="mb-2 text-sm font-semibold">Direct piece in text</h4>
          <DecafAscii piece={WIDTH_PIECE} label="Width sample" />
        </div>
        <div>
          <h4 className="mb-2 text-sm font-semibold">Canvas trace with wide glyphs</h4>
          <DecafAscii piece={TRACE_PIECE} label="Canvas trace" />
        </div>
      </div>
    </div>
  ),
};

/** @description Partial theme override with caller classes joined through `className`. */
export const CustomTheme: Story = {
  name: "Custom theme",
  args: {
    piece: "donut",
    className: "text-primary-500",
    theme: {
      root: "block rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 p-4",
    },
    label: "Themed donut",
  },
};

/** @description Unknown piece name: nothing is rendered because `isPiece` rejects it. */
export const UnknownPiece: Story = {
  name: "Unknown piece",
  args: { piece: "not-a-piece" },
};

/** @description Empty edge case: no piece supplied, no surface rendered. */
export const Empty: Story = {
  args: { piece: null },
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
    ...({ piece: undefined } as Partial<DecafAsciiProps>),
  },
  render: () => (
    <div className="grid gap-6 text-xs md:grid-cols-2">
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">Animated piece</h4>
        <DecafAscii piece="donut" label="Donut" />
      </div>
      <div className="overflow-x-auto">
        <h4 className="mb-2 text-sm font-semibold">Static piece</h4>
        <DecafAscii piece="box-frames" label="Box frames" />
      </div>
      <div className="min-w-0">
        <h4 className="mb-2 text-sm font-semibold">Canvas piece</h4>
        <DecafAscii piece="rust" label="Rust logo" />
      </div>
      <div className="min-w-0">
        <h4 className="mb-2 text-sm font-semibold">Canvas trace</h4>
        <DecafAscii piece={TRACE_PIECE} label="Canvas trace" />
      </div>
    </div>
  ),
};
