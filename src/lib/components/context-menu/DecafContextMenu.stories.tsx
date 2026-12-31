/**
 * @module stories/context-menu
 * @description Storybook stories for DecafContextMenu in the CSF3 meta pattern.
 * @summary Covers the projected area with right click, the caller-controlled button (`open` +
 * `anchor`), opening at a `point`, `beside` an anchor, `placement` top, `searchable`, `disabled`,
 * the projected row template, every row ability, a long label and the dark mode variant.
 */
import React, { useCallback, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { DecafContextMenu } from "./DecafContextMenu.js";
import type {
  IContextMenuItem,
  IContextMenuPoint,
} from "./theme.js";

const storyItems: IContextMenuItem[] = [
  { id: "open", label: "Open", literal: true, icon: "external-link" },
  {
    id: "open-with",
    label: "Open with",
    literal: true,
    icon: "apps",
    children: [
      {
        id: "code",
        label: "VS Code",
        literal: true,
        icon: "code",
        action: { icon: "pin", label: "Pin app", pressed: false },
      },
      {
        id: "terminal",
        label: "Terminal",
        literal: true,
        icon: "terminal",
        action: { icon: "pin", label: "Pin app", pressed: true },
      },
    ],
  },
  { id: "rename", label: "Rename", literal: true, icon: "pencil", key: "R" },
  {
    id: "pinned",
    label: "Pinned",
    literal: true,
    icon: "pin",
    checked: true,
    key: "P",
  },
  {
    id: "sort-name",
    label: "Sort by name",
    literal: true,
    radio: true,
    checked: true,
  },
  {
    id: "sort-date",
    label: "Sort by date",
    literal: true,
    radio: true,
    checked: false,
  },
  {
    id: "delete",
    label: "Delete",
    literal: true,
    icon: "trash",
    danger: true,
    separatorBefore: true,
    key: "D",
  },
];

const areaStyle: React.CSSProperties = {
  display: "flex",
  height: "10rem",
  width: "100%",
  maxWidth: "28rem",
  cursor: "context-menu",
  alignItems: "center",
  justifyContent: "center",
  borderRadius: "0.5rem",
  border: "1px dashed var(--dcf-border-color)",
  fontSize: "0.875rem",
  color: "var(--dcf-color-text-muted)",
};

const meta = {
  title: "Overlays/Context menu",
  component: DecafContextMenu,
  parameters: { layout: "padded" },
  args: {
    items: storyItems,
    open: false,
    label: "",
    point: null,
    anchor: null,
    placement: "bottom",
    beside: false,
    searchable: false,
    disabled: false,
    className: "",
    uid: "story-context-menu",
    enableDarkMode: true,
  },
  argTypes: {
    placement: {
      control: "inline-radio",
      options: ["bottom", "top"],
    },
    searchable: { control: "boolean" },
    beside: { control: "boolean" },
    disabled: { control: "boolean" },
  },
  render: (args) => (
    <DecafContextMenu {...args}>
      <div style={areaStyle}>Right click here</div>
    </DecafContextMenu>
  ),
} satisfies Meta<typeof DecafContextMenu>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Right click on the projected area opens the menu at the pointer. */
export const Default: Story = {};

function ButtonTriggerDemo() {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const setTrigger = useCallback((element: HTMLButtonElement | null) => {
    if (element) setAnchor(element);
  }, []);
  return (
    <div
      style={{
        display: "flex",
        minHeight: "18rem",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <button
        type="button"
        ref={setTrigger}
        onClick={() => setOpen(true)}
      >
        Open menu
      </button>
      <DecafContextMenu
        items={storyItems}
        open={open}
        anchor={anchor}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

/** @description A button opens the same menu through `anchor` and `open`. */
export const ButtonTrigger: Story = {
  name: "Button trigger",
  render: () => <ButtonTriggerDemo />,
};

function PointOpenDemo() {
  const [open, setOpen] = useState(false);
  const [point, setPoint] = useState<IContextMenuPoint | null>(null);
  return (
    <div
      style={{
        display: "flex",
        minHeight: "18rem",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{ ...areaStyle, cursor: "pointer" }}
        onClick={(event) => {
          setPoint({ x: event.clientX, y: event.clientY });
          setOpen(true);
        }}
      >
        Click here to open at the pointer
      </div>
      <DecafContextMenu
        items={storyItems}
        open={open}
        point={point}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

/** @description Opens at a caller-given point. */
export const PointOpen: Story = {
  name: "Open at a point",
  render: () => <PointOpenDemo />,
};

function BesideAnchorDemo() {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLDivElement | null>(null);
  return (
    <div
      style={{
        display: "flex",
        minHeight: "18rem",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        ref={anchor}
        style={{
          display: "flex",
          width: "18rem",
          alignItems: "center",
          justifyContent: "space-between",
          borderRadius: "0.5rem",
          border: "1px solid var(--dcf-border-color)",
          padding: "0.5rem 0.75rem",
          fontSize: "0.875rem",
        }}
      >
        <span>Document.pdf</span>
        <button type="button" onClick={() => setOpen(true)}>
          More
        </button>
      </div>
      <DecafContextMenu
        items={storyItems}
        open={open}
        anchor={anchor.current}
        beside
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

/** @description The first box opens beside an anchor. */
export const BesideAnchor: Story = {
  name: "Beside an anchor",
  render: () => <BesideAnchorDemo />,
};

function PlacementTopDemo() {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const setTrigger = useCallback((element: HTMLButtonElement | null) => {
    if (element) setAnchor(element);
  }, []);
  return (
    <div
      style={{
        display: "flex",
        minHeight: "18rem",
        alignItems: "flex-end",
        justifyContent: "center",
      }}
    >
      <button
        type="button"
        ref={setTrigger}
        onClick={() => setOpen(true)}
      >
        Open above
      </button>
      <DecafContextMenu
        items={storyItems}
        open={open}
        anchor={anchor}
        placement="top"
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

/** @description `placement="top"` asks for the first box above the trigger. */
export const PlacementTop: Story = {
  name: "Placement top",
  render: () => <PlacementTopDemo />,
};

/** @description `searchable`: a field filters the rows as a combobox over a listbox. */
export const Searchable: Story = {
  name: "Search",
  args: { searchable: true },
  render: (args) => (
    <DecafContextMenu {...args}>
      <div style={areaStyle}>Right click to search the actions</div>
    </DecafContextMenu>
  ),
};

/** @description The `rowTemplate` render prop draws the row content. */
export const ProjectedRow: Story = {
  name: "Projected row template",
  render: () => (
    <DecafContextMenu
      items={storyItems}
      rowTemplate={(item, state) => (
        <>
          <span style={{ fontFamily: "monospace", fontSize: "0.75rem", opacity: 0.6 }}>
            L{state.level}
          </span>
          <span style={{ minWidth: 0, flex: 1 }}>{item.label}</span>
          {state.checked ? <span aria-hidden="true">✓</span> : null}
          {state.hasChildren ? <span aria-hidden="true">›</span> : null}
          {state.disabled ? <span aria-hidden="true">off</span> : null}
        </>
      )}
    >
      <div style={areaStyle}>Right click here (projected row)</div>
    </DecafContextMenu>
  ),
};

/** @description Every row state and variant in one open box. */
export const States: Story = {
  name: "Row states",
  args: {
    open: true,
    point: { x: 120, y: 120 },
    items: [
      ...storyItems,
      {
        id: "image",
        label: "Image icon",
        literal: true,
        icon: "/assets/icons/search.svg",
      },
      {
        id: "disabled-row",
        label: "Disabled row",
        literal: true,
        icon: "lock",
        disabled: true,
      },
      {
        id: "switch-off",
        label: "Switch off",
        literal: true,
        action: { icon: "pin", label: "Toggle pin", pressed: false },
      },
      {
        id: "switch-on",
        label: "Switch on",
        literal: true,
        action: { icon: "pin", label: "Toggle pin", pressed: true },
      },
    ] as IContextMenuItem[],
  },
  render: (args) => (
    <DecafContextMenu {...args}>
      <div style={areaStyle}>The box opens at a point over the page.</div>
    </DecafContextMenu>
  ),
};

/** @description A long label wraps inside the box instead of being cut. */
export const LongLabel: Story = {
  name: "Long label",
  args: {
    open: true,
    point: { x: 24, y: 24 },
    items: [
      {
        id: "long",
        label:
          "A very long action label that keeps wrapping inside the box without being cut",
        literal: true,
        icon: "info",
      },
      {
        id: "unbroken",
        label: "supercalifragilisticexpialidocious-without-any-spaces-at-all",
        literal: true,
      },
      { id: "short", label: "Short", literal: true },
    ] as IContextMenuItem[],
  },
  render: (args) => (
    <DecafContextMenu {...args}>
      <div style={areaStyle}>A long label wraps inside the box.</div>
    </DecafContextMenu>
  ),
};

/** @description `disabled`: the projected area leaves the browser menu alone. */
export const Disabled: Story = {
  name: "Disabled menu",
  args: { disabled: true },
  render: (args) => (
    <DecafContextMenu {...args}>
      <div style={areaStyle}>
        Disabled: right click opens the browser menu here
      </div>
    </DecafContextMenu>
  ),
};

/** @description Dark palette reaction: enters in dark and carries the in-canvas theme toggle. */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () =>
          document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return (
        <div className="bg-gray-900 p-4">
          <Story />
        </div>
      );
    },
  ],
  args: {
    open: true,
    point: { x: 120, y: 120 },
  },
  render: (args) => (
    <DecafContextMenu {...args}>
      <div style={areaStyle}>The menu opens at a point over the page.</div>
    </DecafContextMenu>
  ),
};

/** @description Theme override on the panel slot. */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    open: true,
    point: { x: 24, y: 24 },
    theme: { panel: "pointer-events-auto absolute top-full z-50 mt-1 flex w-64 flex-col gap-0.5 rounded-[10px] border border-[var(--dcf-border-color)] bg-[var(--dcf-color-surface)] p-1.5 text-[var(--dcf-text-color)] shadow-lg" },
  },
  render: (args) => (
    <DecafContextMenu {...args}>
      <div style={areaStyle}>The menu opens at a point over the page.</div>
    </DecafContextMenu>
  ),
};
