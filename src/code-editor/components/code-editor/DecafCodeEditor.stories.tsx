/**
 * @module stories/code-editor
 * @description Storybook stories for the CodeMirror code and formula editor.
 * @summary Covers the default editor through Controls, a code sample with a syntax error, the
 * formula mode, the empty state, caller classes, custom height and minimum height, dark mode
 * and the theme override. `Default` types one character and asserts the change spy. Deliberate
 * omissions: `enableDarkMode` has no visual effect on the editor (the surface is statically One
 * Dark and the flag only gates the host `dcf-palette-dark` class), and `handlers`, `events`,
 * `locale`, `refreshing` and `uid` are contract members populated by the rendering engine, not
 * user-facing options.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { DecafCodeEditor } from "./DecafCodeEditor.js";

const codeChange = fn();

const meta = {
  title: "Libraries/Code Editor",
  component: DecafCodeEditor,
  parameters: { layout: "padded" },
  args: {
    mode: "code",
    code: 'const value = $input.value;\nif (typeof value !== "number") {\n  throw new Error("value must be a number");\n}\nreturn value * 2;',
    placeholder: "return $input.value * 2;",
    ariaLabel: "",
    className: "",
    height: "",
    minHeight: "",
    locale: "",
    refreshing: false,
    enableDarkMode: true,
    onCodeChange: codeChange,
  },
  argTypes: {
    mode: {
      control: "inline-radio",
      options: ["code", "formula"],
      description: "Full editor with diagnostics or compact expression field",
    },
    height: { control: "text", description: "CSS height in code mode" },
    minHeight: { control: "text", description: "CSS min-height in code mode" },
    enableDarkMode: {
      control: "boolean",
      description: "Gates the host dcf-palette-dark class only",
    },
  },
} satisfies Meta<typeof DecafCodeEditor>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default editor driven by Controls; types one character and checks the change spy.
 */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await waitFor(() =>
      expect(canvasElement.querySelector(".cm-content")).not.toBeNull()
    );
    const content = canvasElement.querySelector(".cm-content") as HTMLElement;
    content.focus();
    await userEvent.type(content, "x");
    await waitFor(() => expect(codeChange).toHaveBeenCalled());
  },
};

/**
 * @description Code mode with invalid JavaScript that reports a Syntax diagnostic.
 */
export const CodeWithSyntaxError: Story = {
  name: "Code with syntax error",
  args: {
    mode: "code",
    placeholder: "return ...",
    code: "return $input.value * ;",
  },
};

/**
 * @description Compact formula mode without gutters or diagnostics.
 */
export const Formula: Story = {
  args: {
    mode: "formula",
    placeholder: "$input.value > 0",
    code: "$input.value > 0",
  },
};

/**
 * @description Empty documents showing the placeholder.
 */
export const Empty: Story = {
  args: { mode: "code", placeholder: "Write your code here", code: "" },
};

/**
 * @description Caller classes appended to the host theme classes.
 */
export const CallerClasses: Story = {
  name: "Caller classes",
  args: {
    className: "max-w-md border border-gray-200 dark:border-gray-700",
  },
};

/**
 * @description Custom height and minimum height in code mode.
 */
export const CustomHeight: Story = {
  name: "Custom height",
  args: { height: "240px", minHeight: "120px" },
};

/**
 * @description Dark palette host with the statically One Dark editor surface.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  args: { mode: "code", code: "return $input.value * 2;" },
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () =>
          document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return (
        <div className="bg-gray-950 p-4">
          <Story />
        </div>
      );
    },
  ],
};

/**
 * @description Theme override merging one slot over the default theme.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { host: "border-primary-500" } },
};
