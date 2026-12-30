/**
 * @module stories/storyboard-tutorial
 * @description Storybook stories for DecafStoryboardTutorial in the CSF3 meta pattern.
 * @summary Covers every message placement, each completion trigger (timeout, click,
 * input, keys, drag, minTime floor, combined and requireAction), auto/manual start,
 * persistence, custom strategies and labels, lifecycle outputs, a complex walkthrough,
 * the abort flow and a closing DarkMode entry.
 */
import React, { useRef } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  DecafStoryboardTutorial,
  type DecafStoryboardTutorialHandle,
  type DecafStoryboardTutorialProps,
} from "./DecafStoryboardTutorial.js";
import type { StoryboardTutorialScenario } from "./storyboard-tutorial.types.js";
import { HighlightFocusStrategy, SpotlightFocusStrategy } from "./storyboard-tutorial.focus.js";
import { GuideCalloutMessageStrategy } from "./storyboard-tutorial.message.js";
import { storyboardTutorialTheme } from "./theme.js";

type Ctx = Record<string, unknown>;

/**
 * @description Story harness rendering a stable page target next to the tutorial host.
 * @param {DecafStoryboardTutorialProps<Ctx>} props - Tutorial host props under test.
 * @returns {React.ReactElement} The stage with a focusable target button.
 * @function StoryboardStage
 */
function StoryboardStage(
  props: DecafStoryboardTutorialProps<Ctx>
): React.ReactElement {
  return (
    <div className="relative min-h-64 p-6">
      <button
        id="story-target"
        type="button"
        className="rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-600"
      >
        Story target
      </button>
      <DecafStoryboardTutorial<Ctx>
        uid="storyboard-story"
        persist={false}
        {...props}
      />
    </div>
  );
}

const singleStep = (
  overrides: Partial<StoryboardTutorialScenario<Ctx>> = {}
): StoryboardTutorialScenario<Ctx> => ({
  id: "story",
  steps: [
    {
      id: "step-one",
      title: "Story step",
      content: "Follow the highlighted target.",
      target: "#story-target",
      whitelist: ["#story-target"],
    },
  ],
  ...overrides,
});

const meta = {
  title: "Storyboard/DecafStoryboardTutorial",
  component: StoryboardStage,
  parameters: { layout: "fullscreen" },
  args: {
    autoStart: true,
    persist: false,
    scenario: singleStep(),
  },
} satisfies Meta<typeof StoryboardStage>;

export default meta;

type Story = StoryObj<typeof meta>;

/**
 * @description Shows every message placement across five steps.
 * @type {Story}
 */
export const Placements: Story = {
  args: {
    scenario: singleStep({
      id: "placements",
      steps: (["top", "bottom", "left", "right", "center"] as const).map(
        (placement) => ({
          id: `placement-${placement}`,
          title: `Placement ${placement}`,
          target: "#story-target",
          whitelist: ["#story-target"],
          placement,
        })
      ),
    }),
  },
};

/**
 * @description Auto-advances a step through its timeout completion policy.
 * @type {Story}
 */
export const TimeoutCompletion: Story = {
  args: {
    scenario: singleStep({
      id: "timeout",
      steps: [
        { id: "timed", title: "Timed step", completion: { timeout: 3000 } },
        { id: "next", title: "Next step" },
      ],
    }),
  },
};

/**
 * @description Completes a step when the whitelisted target is clicked.
 * @type {Story}
 */
export const ClickAction: Story = {
  args: {
    scenario: singleStep({
      id: "click",
      steps: [
        {
          id: "click-step",
          title: "Click the target",
          action: { type: "click", selector: "#story-target" },
          whitelist: ["#story-target"],
        },
        { id: "after-click", title: "Clicked" },
      ],
    }),
  },
};

/**
 * @description Completes a step when text is typed into the target field.
 * @type {Story}
 */
export const InputAction: Story = {
  args: {
    scenario: singleStep({
      id: "input",
      steps: [
        {
          id: "input-step",
          title: "Type into the field",
          completion: { action: { type: "input", minLength: 3 } },
        },
        { id: "after-input", title: "Typed" },
      ],
    }),
  },
};

/**
 * @description Completes a step when the configured key is pressed.
 * @type {Story}
 */
export const KeysAction: Story = {
  args: {
    scenario: singleStep({
      id: "keys",
      steps: [
        {
          id: "keys-step",
          title: "Press Enter",
          action: { type: "keys", keys: "Enter" },
        },
        { id: "after-keys", title: "Key pressed" },
      ],
    }),
  },
};

/**
 * @description Completes a step when the target is dragged past the threshold.
 * @type {Story}
 */
export const DragAction: Story = {
  args: {
    scenario: singleStep({
      id: "drag",
      steps: [
        {
          id: "drag-step",
          title: "Drag the target",
          action: { type: "drag", selector: "#story-target", threshold: 20 },
          whitelist: ["#story-target"],
        },
        { id: "after-drag", title: "Dragged" },
      ],
    }),
  },
};

/**
 * @description Honours the minimum time floor before a manual close completes.
 * @type {Story}
 */
export const MinTimeFloor: Story = {
  args: {
    scenario: singleStep({
      id: "min-time",
      steps: [
        { id: "floor", title: "Wait before closing", completion: { minTime: 2000 } },
        { id: "after-floor", title: "Floor elapsed" },
      ],
    }),
  },
};

/**
 * @description Combines a timeout and an action; the first trigger wins.
 * @type {Story}
 */
export const CombinedCompletion: Story = {
  args: {
    scenario: singleStep({
      id: "combined",
      steps: [
        {
          id: "combined-step",
          title: "Click or wait",
          completion: {
            timeout: 5000,
            minTime: 1000,
            action: { type: "click", selector: "#story-target" },
          },
          whitelist: ["#story-target"],
        },
        { id: "after-combined", title: "Completed" },
      ],
    }),
  },
};

/**
 * @description Gates completion until the declared action is detected.
 * @type {Story}
 */
export const RequireAction: Story = {
  args: {
    scenario: singleStep({
      id: "require-action",
      steps: [
        {
          id: "required",
          title: "Click to continue",
          action: { type: "click", selector: "#story-target" },
          completion: { requireAction: true, timeout: 5000 },
          whitelist: ["#story-target"],
        },
        { id: "after-required", title: "Action detected" },
      ],
    }),
  },
};

/**
 * @description Starts the scenario automatically when no run is active.
 * @type {Story}
 */
export const AutoStart: Story = {
  args: { autoStart: true, scenario: singleStep({ id: "auto-start" }) },
};

/**
 * @description Leaves the scenario registered until the host start method runs.
 * @type {Story}
 */
export const ManualStart: Story = {
  args: {
    autoStart: false,
    scenario: singleStep({ id: "manual-start" }),
  },
  render: (args) => <ManualStartStage {...args} />,
};

/**
 * @description Controlled harness that starts the bound scenario from a button.
 * @param {DecafStoryboardTutorialProps<Ctx>} props - Tutorial host props under test.
 * @returns {React.ReactElement} The manual-start stage.
 * @function ManualStartStage
 */
function ManualStartStage(
  props: DecafStoryboardTutorialProps<Ctx>
): React.ReactElement {
  const hostRef = useRef<DecafStoryboardTutorialHandle>(null);
  return (
    <div className="flex min-h-64 flex-col gap-3 p-6">
      <button
        type="button"
        className="self-start rounded-md border border-gray-300 px-3 py-2 text-sm"
        onClick={() => hostRef.current?.start()}
      >
        Start tutorial
      </button>
      <button id="story-target" type="button" className="self-start">
        Story target
      </button>
      <DecafStoryboardTutorial<Ctx>
        uid="storyboard-manual"
        {...props}
        ref={hostRef}
      />
    </div>
  );
}

/**
 * @description Persists the run to sessionStorage for hard-reload survival.
 * @type {Story}
 */
export const PersistEnabled: Story = {
  args: {
    persist: true,
    scenario: singleStep({ id: "persist", persist: true }),
  },
};

/**
 * @description Disables sessionStorage persistence.
 * @type {Story}
 */
export const PersistDisabled: Story = {
  args: {
    persist: false,
    scenario: singleStep({ id: "no-persist", persist: false }),
  },
};

/**
 * @description Applies a custom spotlight focus strategy.
 * @type {Story}
 */
export const CustomFocusStrategy: Story = {
  args: {
    focusStrategy: new SpotlightFocusStrategy<Ctx>(),
    scenario: singleStep({ id: "custom-focus" }),
  },
};

/**
 * @description Applies a custom guide callout message strategy.
 * @type {Story}
 */
export const CustomMessageStrategy: Story = {
  args: {
    messageStrategy: new GuideCalloutMessageStrategy<Ctx>(),
    scenario: singleStep({ id: "custom-message" }),
  },
};

/**
 * @description Overrides the default labels through scenario labels.
 * @type {Story}
 */
export const CustomLabels: Story = {
  args: {
    scenario: singleStep({
      id: "custom-labels",
      labels: {
        next: "Advance",
        abort: "Quit",
        finish: "Done",
        progress: "{current} of {total}",
      },
    }),
  },
};

/**
 * @description Reports the started/stepped/finished lifecycle callbacks.
 * @type {Story}
 */
export const OutputsLifecycle: Story = {
  args: {
    scenario: singleStep({
      id: "outputs",
      steps: [
        { id: "one", title: "One" },
        { id: "two", title: "Two" },
      ],
    }),
  },
};

/**
 * @description Runs a multi-step walkthrough mixing strategies and completions.
 * @type {Story}
 */
export const ComplexWalkthrough: Story = {
  args: {
    focusStrategy: new SpotlightFocusStrategy<Ctx>(),
    messageStrategy: new GuideCalloutMessageStrategy<Ctx>(),
    scenario: singleStep({
      id: "complex-walkthrough",
      steps: [
        {
          id: "welcome",
          title: "Welcome",
          content: "Review the page first.",
          final: false,
        },
        {
          id: "spotlight",
          title: "Spotlight the target",
          target: "#story-target",
          whitelist: ["#story-target"],
          focus: new SpotlightFocusStrategy<Ctx>(),
          placement: "bottom",
        },
        {
          id: "highlight",
          title: "Highlight the target",
          target: "#story-target",
          whitelist: ["#story-target"],
          focus: new HighlightFocusStrategy<Ctx>(),
          final: true,
        },
      ],
    }),
  },
};

/**
 * @description Shows the abort flow with the Skip control.
 * @type {Story}
 */
export const AbortFlow: Story = {
  args: { scenario: singleStep({ id: "abort-flow" }) },
};

/**
 * @description Closing story rendered under the dark palette class.
 * @type {Story}
 */
export const DarkMode: Story = {
  args: {
    enableDarkMode: true,
    theme: { bubble: `${storyboardTutorialTheme.bubble}` },
    scenario: singleStep({ id: "dark-mode" }),
  },
  render: (args) => (
    <div className="dcf-palette-dark min-h-64 bg-gray-950 p-6 text-gray-100">
      <DecafStoryboardTutorial<Ctx>
        uid="storyboard-story"
        persist={false}
        {...args}
      />
    </div>
  ),
};
