/**
 * @module stories/button
 * @description Storybook stories for DecafButton in the CSF3 meta pattern.
 * @summary Covers the default button through Controls, every fill, color, size, shape, expand,
 * flex and strong variant in galleries, the disabled, pressed, label, icon and link states,
 * invalid type normalization inside a form and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafButton } from "./DecafButton.js";
import type { ElementColor, ElementFill } from "../../shared/types.js";

const meta = {
  title: "Primitives/Button",
  component: DecafButton,
  parameters: { layout: "centered" },
  args: {
    color: "primary",
    fill: "solid",
    size: "default",
    shape: "",
    type: "button",
    expand: "default",
    flex: "none",
    strong: false,
    disabled: false,
    unstyled: false,
    theme: undefined,
    children: "Button",
    onClick: fn(),
  },
  argTypes: {
    color: {
      control: "select",
      options: [
        "transparent",
        "default",
        "primary",
        "secondary",
        "tertiary",
        "success",
        "warning",
        "info",
        "danger",
        "light",
        "medium",
        "dark",
        "error",
      ],
      description: "Semantic theme color token",
    },
    fill: {
      control: "inline-radio",
      options: ["solid", "light", "outline", "clear"],
      description: "Visual fill style",
    },
    size: {
      control: "inline-radio",
      options: ["small", "default", "large"],
      description: "Button size scaling",
    },
    shape: {
      control: "select",
      options: ["", "round"],
      description: "Corner radius styling",
    },
    type: {
      control: "inline-radio",
      options: ["button", "submit", "reset"],
      description: "Native button type; unsupported values normalize to button",
    },
    expand: {
      control: "inline-radio",
      options: ["default", "block", "full"],
      description: "Width expansion behavior",
    },
    flex: {
      control: "inline-radio",
      options: ["none", "start", "center", "end"],
      description: "Content alignment",
    },
    strong: { control: "boolean", description: "Bolds the button typography" },
    disabled: { control: "boolean", description: "Disables button interactions" },
    ariaPressed: {
      control: "select",
      options: [undefined, true, false, "true", "false", "mixed"],
      description: "Pressed state forwarded to the rendered native button",
    },
    ariaControls: { control: "text", description: "IDs of elements controlled by the native control" },
    ariaHasPopup: {
      control: "select",
      options: [undefined, true, false, "menu", "listbox", "tree", "grid", "dialog"],
      description: "Popup kind forwarded to the rendered native control as aria-haspopup",
    },
    tabIndex: { control: "number", description: "Optional tab order" },
    unstyled: { control: "boolean", description: "Uses caller classes as the complete presentation" },
  },
} satisfies Meta<typeof DecafButton>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default button driven by Controls.
 */
export const Default: Story = {};

const fills: ElementFill[] = ["solid", "light", "outline", "clear"];
const colors: ElementColor[] = [
  "primary",
  "secondary",
  "tertiary",
  "success",
  "warning",
  "danger",
  "info",
  "light",
  "medium",
  "dark",
];

/**
 * @description Gallery rendering every fill value side by side.
 */
export const Fills: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      {fills.map((fill) => (
        <DecafButton key={fill} fill={fill}>
          {fill}
        </DecafButton>
      ))}
    </div>
  ),
};

/**
 * @description Gallery rendering every color value side by side.
 */
export const Colors: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      {colors.map((color) => (
        <DecafButton key={color} color={color}>
          {color}
        </DecafButton>
      ))}
    </div>
  ),
};

/**
 * @description Gallery rendering the size presets side by side.
 */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafButton size="small">Small</DecafButton>
      <DecafButton size="default">Default</DecafButton>
      <DecafButton size="large">Large</DecafButton>
    </div>
  ),
};

/**
 * @description Gallery rendering the shape values side by side.
 */
export const Shapes: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafButton shape="">Default</DecafButton>
      <DecafButton shape="round" ariaLabel="Add">
        +
      </DecafButton>
    </div>
  ),
};

/**
 * @description Gallery covering the boolean and expand states side by side.
 */
export const States: Story = {
  render: () => (
    <div className="space-y-3">
      <DecafButton strong>Strong</DecafButton>
      <DecafButton expand="block">Block</DecafButton>
      <DecafButton expand="full">Full</DecafButton>
      <DecafButton disabled>Disabled</DecafButton>
      <DecafButton flex="start">Start aligned</DecafButton>
    </div>
  ),
};

/**
 * @description Gallery covering the pressed states.
 */
export const PressedStates: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafButton ariaPressed={true}>Selected</DecafButton>
      <DecafButton ariaPressed={false}>Not selected</DecafButton>
      <DecafButton ariaPressed="mixed">Partly selected</DecafButton>
      <DecafButton>Unspecified</DecafButton>
    </div>
  ),
};

/**
 * @description Gallery covering label and sanitized icon slots on button and anchor branches.
 */
export const IconsAndLinks: Story = {
  render: () => (
    <div className="flex flex-wrap items-center gap-3">
      <DecafButton
        startIcon='<svg viewBox="0 0 24 24" width="16" height="16"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2"/></svg>'
        endIcon='<svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 12h14M12 5l7 7-7 7" stroke="currentColor" stroke-width="2"/></svg>'
      >
        With icons
      </DecafButton>
      <DecafButton href="https://example.com" target="_blank" rel="external">
        External link
      </DecafButton>
      <DecafButton href="/dashboard">Internal link</DecafButton>
      <DecafButton label="Save changes" />
    </div>
  ),
};

/**
 * @description Invalid native types normalize to an ordinary button inside a form.
 */
export const InvalidTypeInsideForm: Story = {
  render: (args) => {
    const [submitted, setSubmitted] = React.useState(false);
    return (
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmitted(true);
        }}
      >
        <DecafButton {...args} type={"invalid" as never} onClick={args.onClick}>
          Invalid type
        </DecafButton>
        <p>Form submitted: {String(submitted)}</p>
        <button type="submit">Submit form</button>
      </form>
    );
  },
};

/**
 * @description Dark mode gallery: every color under each fill, with an in-canvas theme toggle.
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
  render: () => {
    const [dark, setDark] = React.useState(true);
    const toggle = () => {
      setDark((value) => {
        document.documentElement.classList.toggle("dcf-palette-dark", !value);
        return !value;
      });
    };
    return (
      <div className="space-y-4 bg-white p-4 dark:bg-gray-900">
        <button
          type="button"
          onClick={toggle}
          className="rounded border border-gray-300 px-2 py-1 text-xs dark:border-gray-700 dark:text-white"
        >
          {dark ? "Switch to light" : "Switch to dark"}
        </button>
        {fills.map((fill) => (
          <div key={fill}>
            <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
              {fill} fills
            </h4>
            <div className="flex flex-wrap items-center gap-2">
              {(["primary", "success", "error", "warning", "info", "light", "dark"] as ElementColor[]).map(
                (color) => (
                  <DecafButton key={color} fill={fill} color={color}>
                    {color}
                  </DecafButton>
                )
              )}
            </div>
          </div>
        ))}
      </div>
    );
  },
};
