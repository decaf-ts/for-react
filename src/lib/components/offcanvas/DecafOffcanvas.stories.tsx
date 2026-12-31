/**
 * @module stories/offcanvas
 * @description Storybook stories for `DecafOffcanvas` in the CSF3 meta pattern.
 * @summary Covers the right and left anchors, the three presentation modes (`slide`, `push`,
 * `none`), the page mask, the fullscreen top layer, the three close-button variants with a props
 * override, the projected header/footer/body slots, renderer content by tag, the closed state,
 * dark mode and a theme override.
 */
import React, { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafOffcanvas } from "./DecafOffcanvas.js";
import { registerDefaultComponents } from "../register-defaults.js";
import "./offcanvas.css";

const BODY = (
  <>
    <p className="text-sm text-gray-500 dark:text-gray-400">
      The panel body scrolls on its own while the header and footer stay pinned.
    </p>
    <div className="mt-4 space-y-2">
      <label
        className="block text-sm font-medium text-gray-900 dark:text-white"
        htmlFor="offcanvas-story-filter"
      >
        Filter
      </label>
      <input
        id="offcanvas-story-filter"
        type="search"
        autoFocus
        className="h-11 w-full rounded-lg border border-gray-300 px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
        placeholder="Type a filter"
      />
    </div>
  </>
);

const FOOTER = (
  <div className="flex items-center justify-end gap-2">
    <span className="text-xs text-gray-500 dark:text-gray-400">Footer actions</span>
  </div>
);

const meta = {
  title: "Overlays/Offcanvas",
  component: DecafOffcanvas,
  args: {
    uid: "storybook-offcanvas",
    isOpen: true,
    side: "right",
    mode: "slide",
    overlay: false,
    width: "290px",
    maxHeight: undefined,
    offsetTop: undefined,
    escClose: true,
    bgClose: true,
    closeButton: "icon",
    closeButtonProps: {},
    fullscreen: false,
    title: "Filters",
    children: BODY,
    footer: FOOTER,
    onWillOpen: fn(),
    onOpen: fn(),
    onWillClose: fn(),
    onClose: fn(),
  },
  argTypes: {
    side: { control: "inline-radio", options: ["left", "right"] },
    mode: { control: "inline-radio", options: ["slide", "push", "none"] },
    closeButton: {
      control: "inline-radio",
      options: ["icon", "button", "none"],
    },
  },
} satisfies Meta<typeof DecafOffcanvas>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Default open right-anchored slide panel. */
export const Default: Story = {};

/** @description Text close button variant. */
export const ButtonClose: Story = {
  args: { closeButton: "button", title: "Text close" },
};

/** @description No close control variant. */
export const NoClose: Story = {
  args: { closeButton: "none", title: "No close button" },
};

/** @description Close button with caller overrides. */
export const ClosePropsOverride: Story = {
  args: {
    title: "Custom close",
    closeButtonProps: {
      fill: "solid",
      color: "primary",
      size: "default",
      icon: "ti-plus",
      text: "Fechar",
      ariaLabel: "Close filters",
      className: "rounded-full!",
    },
  },
};

/** @description Full-viewport-height panel through the Popover API top layer. */
export const Fullscreen: Story = {
  args: { fullscreen: true, title: "Fullscreen panel" },
};

/** @description Panel size limits: maxHeight and offsetTop cap the panel while the body scrolls. */
export const SizeLimits: Story = {
  name: "Size limits",
  args: { maxHeight: "70vh", offsetTop: "3rem", title: "Size limits" },
};

/** @description Left-anchored panel. */
export const LeftSide: Story = {
  args: { side: "left", title: "Navigation" },
};

/** @description `push` mode with a flex sibling pushed by layout reflow. */
export const Push: Story = {
  render: () => {
    function PushDemo(): React.ReactElement {
      const [open, setOpen] = useState(true);
      return (
        <div className="flex h-[420px] w-full overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
          <div className="min-w-0 flex-1 p-6">
            <button
              type="button"
              className="rounded-lg bg-primary-500 px-3 py-2 text-sm font-medium text-white"
              onClick={() => setOpen(!open)}
            >
              Toggle panel
            </button>
            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
              Main content — the panel pushes this column through layout reflow.
            </p>
          </div>
          <DecafOffcanvas
            isOpen={open}
            mode="push"
            side="right"
            width="260px"
            title="Details"
            uid="storybook-offcanvas-push"
            onIsOpenChange={setOpen}
            onClose={() => setOpen(false)}
          >
            {BODY}
          </DecafOffcanvas>
        </div>
      );
    }
    return <PushDemo />;
  },
};

/** @description `none` mode: fixed placement without the transition. */
export const NoAnimation: Story = {
  args: { mode: "none", title: "Instant panel" },
};

/** @description Overlay mask on, with the page scroll locked while open. */
export const Overlay: Story = {
  args: { overlay: true, title: "Overlay panel" },
};

/** @description Both projection slots populated. */
export const ProjectedSlots: Story = {
  args: {
    overlay: true,
    title: "Projected",
    header: (
      <span className="rounded-full bg-primary-50 px-2 py-0.5 text-xs font-medium text-primary-600 dark:bg-primary-500/20 dark:text-primary-300">
        Custom header
      </span>
    ),
  },
};

/** @description Body rendered by `tag` through the component renderer. */
export const RendererContent: Story = {
  args: {
    uid: "storybook-offcanvas-renderer",
    title: "Renderer",
    children: undefined,
    footer: undefined,
    tag: "ngx-decaf-button",
    globals: { label: "Rendered by tag", fill: "solid" },
  },
  render: (args) => {
    registerDefaultComponents();
    return <DecafOffcanvas {...args} />;
  },
};

/** @description Closed panel that opens from a trigger. */
export const Closed: Story = {
  render: (args) => {
    function ClosedDemo(): React.ReactElement {
      const [open, setOpen] = useState(false);
      return (
        <div className="p-6">
          <button
            type="button"
            className="rounded-lg bg-primary-500 px-3 py-2 text-sm font-medium text-white"
            onClick={() => setOpen(true)}
          >
            Open panel
          </button>
          <DecafOffcanvas
            {...args}
            isOpen={open}
            onIsOpenChange={setOpen}
            onClose={() => setOpen(false)}
          >
            {BODY}
          </DecafOffcanvas>
        </div>
      );
    }
    return <ClosedDemo />;
  },
  args: { uid: "storybook-offcanvas-closed", title: "Closed" },
};

/** @description Dark palette rendering. */
export const DarkMode: Story = {
  render: (args) => (
    <div className="dcf-palette-dark min-h-[400px] bg-gray-900">
      <DecafOffcanvas {...args} />
    </div>
  ),
  args: {
    uid: "storybook-offcanvas-dark",
    overlay: true,
    title: "Dark panel",
  },
};

/** @description Theme override on the panel slot. */
export const ThemeOverride: Story = {
  args: {
    uid: "storybook-offcanvas-theme",
    theme: { panel: "shadow-2xl" },
    title: "Theme override",
  },
};
