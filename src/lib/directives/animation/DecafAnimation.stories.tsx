/**
 * @module stories/animation
 * @description Storybook stories for DecafAnimation in the CSF3 meta pattern.
 * @summary Covers the default toggle, every preset, slide sizes, speeds, directions, leave
 * speed, child animation, fallback preset and dark mode.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafAnimation, type DecafAnimationProps } from "./DecafAnimation.js";
import {
  ANIMATION_DIRECTIONS,
  ANIMATION_PRESETS,
  ANIMATION_SIZES,
  ANIMATION_SPEEDS,
} from "./config.js";

const BOX =
  "flex h-24 w-48 items-center justify-center rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 shadow-theme-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200";

const meta = {
  title: "Directives/Animation",
  component: DecafAnimation,
  parameters: { layout: "padded" },
  args: {
    preset: "fade",
    animationDefault: "fade",
    animationSize: "small",
    animationSpeed: "medium",
    animationLeaveSpeed: "",
    animationDirection: "forward",
    animationChild: "",
    show: true,
  },
  argTypes: {
    preset: { control: "select", options: ["", ...ANIMATION_PRESETS] },
    animationDefault: { control: "select", options: [...ANIMATION_PRESETS] },
    animationSize: { control: "select", options: [...ANIMATION_SIZES] },
    animationSpeed: { control: "select", options: [...ANIMATION_SPEEDS] },
    animationLeaveSpeed: { control: "select", options: ["", ...ANIMATION_SPEEDS] },
    animationDirection: { control: "select", options: [...ANIMATION_DIRECTIONS] },
    animationChild: { control: "select", options: ["", ...ANIMATION_PRESETS] },
  },
} satisfies Meta<typeof DecafAnimation>;

export default meta;
type Story = StoryObj<typeof meta>;

function ToggleDemo(props: DecafAnimationProps): React.ReactElement {
  const [shown, setShown] = useState(props.show ?? true);
  return (
    <div className="flex flex-col items-start gap-4">
      <button
        type="button"
        data-testid="anim-toggle"
        className="cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
        onClick={() => setShown((value) => !value)}
      >
        Toggle element
      </button>
      <DecafAnimation {...props} show={shown}>
        <div data-testid="anim-target" className={BOX}>
          {props.preset || props.animationDefault || "fade"}
        </div>
      </DecafAnimation>
    </div>
  );
}

/** @description Default toggle driven by Controls. */
export const Default: Story = {
  render: (args) => <ToggleDemo {...args} />,
};

/** @description Gallery of every preset triggered by its own button. */
export const Presets: Story = {
  render: () => {
    function Gallery(): React.ReactElement {
      const [shown, setShown] = useState<Record<string, boolean>>({});
      return (
        <div className="flex flex-wrap gap-4">
          {ANIMATION_PRESETS.map((preset) => (
            <div key={preset} className="flex min-h-32 flex-col items-start gap-2">
              <button
                type="button"
                className="rounded border border-gray-300 px-2 py-1 text-xs"
                onClick={() =>
                  setShown((current) => ({ ...current, [preset]: !current[preset] }))
                }
              >
                {preset}
              </button>
              <DecafAnimation preset={preset} show={shown[preset] ?? true}>
                <div className={BOX}>{preset}</div>
              </DecafAnimation>
            </div>
          ))}
        </div>
      );
    }
    return <Gallery />;
  },
};

/** @description Every slide size. */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      {ANIMATION_SIZES.map((animationSize) => (
        <DecafAnimation
          key={animationSize}
          preset="slide-top"
          animationSize={animationSize}
          animationSpeed="slow"
        >
          <div className={BOX}>{animationSize}</div>
        </DecafAnimation>
      ))}
    </div>
  ),
};

/** @description Every animation speed. */
export const Speeds: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      {ANIMATION_SPEEDS.map((animationSpeed) => (
        <DecafAnimation key={animationSpeed} preset="fade" animationSpeed={animationSpeed}>
          <div className={BOX}>{animationSpeed}</div>
        </DecafAnimation>
      ))}
    </div>
  ),
};

/** @description Both directions of the directional presets. */
export const Directions: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      {["push", "pull"].flatMap((preset) =>
        ANIMATION_DIRECTIONS.map((animationDirection) => (
          <DecafAnimation
            key={`${preset}-${animationDirection}`}
            preset={preset as "push" | "pull"}
            animationDirection={animationDirection}
          >
            <div className={BOX}>
              {preset} {animationDirection}
            </div>
          </DecafAnimation>
        ))
      )}
    </div>
  ),
};

/** @description Independent leave speed on a non-directional preset. */
export const LeaveSpeed: Story = {
  render: (args) => <ToggleDemo {...args} animationSpeed="fast" animationLeaveSpeed="slow" />,
};

/** @description Scrim host with a direct-child surface preset (Angular ScrimAndSurface). */
export const Child: Story = {
  name: "Scrim and surface",
  render: (args) => <ToggleDemo {...args} preset="fade" animationChild="scale" />,
};

/** @description Empty preset falling back to animationDefault. */
export const Fallback: Story = {
  render: (args) => <ToggleDemo {...args} preset="" animationDefault="scale-up" />,
};

/** @description Dark palette rendering. */
export const DarkMode: Story = {
  render: (args) => (
    <div className="dcf-palette-dark bg-gray-900 p-6">
      <ToggleDemo {...args} />
    </div>
  ),
  args: { preset: "slide-bottom", animationSpeed: "fast" },
};
