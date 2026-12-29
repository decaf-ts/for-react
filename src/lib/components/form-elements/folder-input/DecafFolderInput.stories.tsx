/**
 * @module stories/folder-input
 * @description Storybook stories for DecafFolderInput in the CSF3 meta pattern.
 * @summary Covers the default folder field, the states, browse options, the open folder tree
 * over an in-memory folder tree, the inline new folder row, loading/empty/error states, root
 * path bounds, Windows paths, long content, dark mode and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafInputField } from "../input-field/DecafInputField.js";
import { DecafFolderInput } from "./DecafFolderInput.js";
import type {
  FolderInputListFoldersHandler,
  FolderInputPickFolderHandler,
  IFolderInputEntry,
  IFolderInputListing,
} from "./DecafFolderInput.js";
import "../error-message/error-message.css";

/** Seed of the in-memory tree every story instance starts from. */
const SEED_TREE: Record<string, IFolderInputEntry[]> = {
  "/projects": [
    { name: "atlas", path: "/projects/atlas", badge: "Git", icon: "folder-code" },
    { name: "reports", path: "/projects/reports" },
    { name: "archive", path: "/projects/archive" },
  ],
  "/projects/atlas": [
    { name: "src", path: "/projects/atlas/src" },
    { name: "docs", path: "/projects/atlas/docs" },
    {
      name: "a-very-long-folder-name-for-a-long-content-check",
      path: "/projects/atlas/a-very-long-folder-name-for-a-long-content-check",
    },
  ],
  "/projects/atlas/src": [],
  "/projects/atlas/docs": [{ name: "guides", path: "/projects/atlas/docs/guides" }],
  "/projects/reports": [{ name: "2026", path: "/projects/reports/2026" }],
  "/projects/archive": [],
};

/** Resolves after a short delay so the loading state is visible in the canvas. */
const settle = (ms = 150): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

/**
 * In-memory folder tree answering `listFolders`, `createFolder` and `pickFolder` without a server.
 * @param {object} [options] - Behaviour switches.
 * @param {boolean} [options.empty] - List no folders.
 * @param {boolean} [options.fail] - Reject the listing with an error message.
 * @param {boolean} [options.loading] - Never resolve the listing (shows the loading state).
 * @return {Record<string, unknown>} The handlers registry for the component.
 */
function memoryHandlers(
  options: { empty?: boolean; fail?: boolean; loading?: boolean } = {}
): Record<string, unknown> {
  const tree: Record<string, IFolderInputEntry[]> = Object.fromEntries(
    Object.entries(SEED_TREE).map(([path, folders]) => [
      path,
      folders.map((folder) => ({ ...folder })),
    ])
  );
  const listFolders: FolderInputListFoldersHandler = async (
    path?: string
  ): Promise<IFolderInputListing> => {
    if (options.loading)
      return new Promise<IFolderInputListing>(() => undefined);
    await settle();
    if (options.fail) throw new Error("The server refused to list this folder");
    const listed = path || "/projects";
    return {
      path: listed,
      folders: options.empty ? [] : [...(tree[listed] ?? [])],
    };
  };
  const createFolder = async (
    parent: string,
    name: string
  ): Promise<IFolderInputEntry> => {
    await settle();
    const entry: IFolderInputEntry = { name, path: `${parent}/${name}` };
    tree[parent] = [...(tree[parent] ?? []), entry];
    tree[entry.path] = [];
    return entry;
  };
  const pickFolder: FolderInputPickFolderHandler = async () => ({
    name: "atlas",
    path: "/projects/atlas",
  });
  return { listFolders, createFolder, pickFolder };
}

/** Opens the folder tree of the first field in the canvas and waits for the listing. */
const openFirst = async ({
  canvasElement,
}: {
  canvasElement: HTMLElement;
}): Promise<void> => {
  canvasElement
    .querySelector<HTMLButtonElement>("[data-folder-toggle] button")
    ?.click();
  await settle(300);
};

/** Opens the folder tree of every field in the canvas and waits for the listings. */
const openAll = async ({
  canvasElement,
}: {
  canvasElement: HTMLElement;
}): Promise<void> => {
  for (const button of Array.from(
    canvasElement.querySelectorAll<HTMLButtonElement>(
      "[data-folder-toggle] button"
    )
  )) {
    button.click();
  }
  await settle(300);
};

/** Opens the tree and the inline new folder row. */
const openNewFolder = async ({
  canvasElement,
}: {
  canvasElement: HTMLElement;
}): Promise<void> => {
  await openFirst({ canvasElement });
  canvasElement
    .querySelector<HTMLButtonElement>("[data-folder-new] button")
    ?.click();
  await settle(150);
};

/** Dark palette decorator toggling the palette class around the story. */
const darkDecorator = (Story: () => React.ReactElement) => {
  React.useEffect(() => {
    document.documentElement.classList.add("dcf-palette-dark");
    return () => document.documentElement.classList.remove("dcf-palette-dark");
  }, []);
  return (
    <div
      className="p-4"
      style={{ backgroundColor: "#030712", minHeight: "100vh" }}
    >
      <Story />
    </div>
  );
};

const meta = {
  title: "Form Elements/Folder Input",
  component: DecafFolderInput,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "folder",
    label: "Folder",
    placeholder: "Choose or type a path",
    value: "",
    required: false,
    disabled: false,
    readonly: false,
    error: undefined,
    success: undefined,
    hint: "",
    browse: true,
    startPath: "",
    rootPath: "",
    newFolder: true,
    handlers: memoryHandlers(),
    onValueChange: fn(),
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
    onFolderChosen: fn(),
  },
  argTypes: {
    label: { control: "text", description: "Field label rendered above the row" },
    placeholder: {
      control: "text",
      description: "Placeholder inside the text input",
    },
    value: { control: "text", description: "Current folder path" },
    required: { control: "boolean", description: "Required mark and aria-required" },
    disabled: { control: "boolean", description: "Disables the field and its buttons" },
    readonly: {
      control: "boolean",
      description: "Switches to the read-only branch (label plus static path)",
    },
    error: { control: "boolean", description: "Error palette on the field" },
    success: { control: "boolean", description: "Success palette on the field" },
    hint: { control: "text", description: "Helper text under the field" },
    browse: {
      control: "boolean",
      description: "false turns both browse buttons off (plain typed field)",
    },
    startPath: { control: "text", description: "Folder the tree opens at" },
    rootPath: {
      control: "text",
      description: "Screen bound of the tree (not an access control)",
    },
    newFolder: {
      control: "boolean",
      description: "Offers the inline New folder row when createFolder exists",
    },
    handlers: {
      control: false,
      description: "Handlers registry: listFolders, createFolder, pickFolder",
    },
    theme: { control: "object", description: "Partial override of the component theme" },
  },
} satisfies Meta<typeof DecafFolderInput>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default canvas driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Field states side by side: prefilled, required, hint, disabled, read-only,
 * error and success.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafFolderInput name="s1" label="Prefilled" value="/projects/atlas" />
      <DecafFolderInput
        name="s2"
        label="Required"
        placeholder="Pick a folder"
        required
      />
      <DecafFolderInput
        name="s3"
        label="With hint"
        placeholder="Pick a folder"
        hint="Use a project folder"
      />
      <DecafFolderInput
        name="s4"
        label="Disabled"
        value="/projects/atlas"
        disabled
      />
      <DecafFolderInput
        name="s5"
        label="Read only"
        value="/projects/atlas"
        readonly
      />
      <DecafFolderInput
        name="s6"
        label="Error"
        value="/projects/atlas"
        error
        hint="This folder is not allowed"
      />
      <DecafFolderInput
        name="s7"
        label="Success"
        value="/projects/atlas"
        success
      />
    </div>
  ),
};

/**
 * @description The folder input beside a plain input and a date input for geometry comparison.
 */
export const SideBySide: Story = {
  name: "Side by side",
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafFolderInput
        name="cmp-folder"
        label="Folder input"
        value="/projects/atlas"
        handlers={memoryHandlers()}
      />
      <DecafInputField
        name="cmp-input"
        label="Plain input"
        value="/projects/atlas"
      />
      <DecafInputField
        name="cmp-date"
        label="Date input"
        type="date"
        value="2026-12-28"
      />
    </div>
  ),
};

/**
 * @description Browse affordances side by side: both buttons, tree only, chooser only and
 * `browse=false`.
 */
export const BrowseOptions: Story = {
  name: "Browse options",
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafFolderInput
        name="bo1"
        label="Tree and chooser"
        handlers={memoryHandlers()}
      />
      <DecafFolderInput
        name="bo2"
        label="Tree only"
        handlers={{ listFolders: memoryHandlers().listFolders }}
      />
      <DecafFolderInput
        name="bo3"
        label="Chooser only"
        handlers={{ pickFolder: memoryHandlers().pickFolder }}
      />
      <DecafFolderInput
        name="bo4"
        label="browse=false"
        handlers={memoryHandlers()}
        browse={false}
      />
    </div>
  ),
};

/**
 * @description The folder tree open over the in-memory tree: clickable path, up row, folder
 * rows with badge and icon, "Use this folder" and "New folder".
 */
export const TreeOpen: Story = {
  name: "Tree open",
  args: { startPath: "/projects", value: "/projects/atlas" },
  play: openFirst,
};

/**
 * @description The inline new folder row at the bottom of the panel.
 */
export const NewFolder: Story = {
  name: "New folder",
  args: { startPath: "/projects", value: "/projects/atlas" },
  play: openNewFolder,
};

/**
 * @description Loading state with the skeleton rows and the status region.
 */
export const Loading: Story = {
  name: "Loading",
  args: { startPath: "/projects", handlers: memoryHandlers({ loading: true }) },
  play: openFirst,
};

/**
 * @description Empty state: the listed folder has no child folder.
 */
export const Empty: Story = {
  name: "Empty",
  args: { startPath: "/projects", handlers: memoryHandlers({ empty: true }) },
  play: openFirst,
};

/**
 * @description Failure state: a failing listing shows its message and Retry.
 */
export const ErrorState: Story = {
  name: "Error",
  args: { startPath: "/projects", handlers: memoryHandlers({ fail: true }) },
  play: openFirst,
};

/**
 * @description `rootPath` bounds the tree on screen: steps start there and up stops there.
 */
export const RootPath: Story = {
  name: "Root path",
  args: {
    startPath: "/projects/atlas",
    rootPath: "/projects",
    newFolder: false,
  },
  play: openFirst,
};

/**
 * @description Windows paths: drive root, backslash separators and the drive-rooted path bar.
 */
export const WindowsPaths: Story = {
  name: "Windows paths",
  render: () => (
    <DecafFolderInput
      name="win"
      label="Windows folder"
      value="C:\\Users\\Ana"
      handlers={{
        listFolders: async (path?: string) => ({
          path: path ?? "C:\\Users\\Ana",
          folders: [{ name: "Loja", path: "C:\\Users\\Ana\\Loja" }],
          parent: "C:\\Users",
        }),
      }}
    />
  ),
  play: openFirst,
};

/**
 * @description Long folder names truncate inside the row; the path bar wraps.
 */
export const LongContent: Story = {
  name: "Long content",
  args: { startPath: "/projects/atlas", value: "/projects/atlas" },
  play: openFirst,
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { panel: "theme-probe-panel" } },
};

/**
 * @description Dark mode gallery of the folder input states.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [darkDecorator],
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafFolderInput name="d1" label="Default" handlers={memoryHandlers()} />
      <DecafFolderInput
        name="d2"
        label="Prefilled"
        value="/projects/atlas"
        handlers={memoryHandlers()}
      />
      <DecafFolderInput name="d3" label="Disabled" value="/projects/atlas" disabled />
      <DecafFolderInput name="d4" label="Read only" value="/projects/atlas" readonly />
      <DecafFolderInput
        name="d5"
        label="Error"
        value="/projects/atlas"
        error
        hint="This folder is not allowed"
      />
      <DecafFolderInput
        name="d6"
        label="No browse"
        placeholder="Plain typed path"
        browse={false}
      />
    </div>
  ),
};

/**
 * @description Dark palette with the folder tree panel open.
 */
export const DarkOpen: Story = {
  name: "Dark mode (open)",
  decorators: [darkDecorator],
  args: { startPath: "/projects", value: "/projects/atlas", handlers: memoryHandlers() },
  play: openAll,
};
