/**
 * @module stories/file-upload
 * @description Storybook stories for DecafFileUpload in the CSF3 meta pattern.
 * @summary Covers the default create-mode drop area, the multiple/engine-field/documents/
 * directory variants, the read-only list (single and multiple entries), dark mode and the
 * theme override. Live form controls are built inside the render functions so the serializable
 * args stay flat.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  RgxFormControl,
  RgxFormGroup,
} from "../../engine/form-controls.js";
import type { KeyValue } from "../../engine/types.js";
import { DecafFileUpload } from "./DecafFileUpload.js";
import { fileUploadTheme } from "./theme.js";

const RESTORED_IMAGE =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const RESTORED_XML = `data:text/xml;base64,${btoa(
  "<note><to>You</to><from>Me</from></note>"
)}`;

function buildFormState(name: string): {
  formGroup: RgxFormGroup;
  formControl: RgxFormControl;
} {
  const formControl = new RgxFormControl(null);
  const formGroup = new RgxFormGroup({ [name]: formControl });
  return { formGroup, formControl };
}

const meta = {
  title: "CRUD/File Upload",
  component: DecafFileUpload,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    operation: "create",
    valueType: "base64",
    buttonLabel: "Choose file",
    size: "large",
    position: "center",
    accept: "image/*",
    showIcon: true,
    enableDirectoryMode: false,
    maxFileSize: 1,
    required: false,
    multiple: false,
    name: "file",
    onChange: fn(),
  },
  argTypes: {
    operation: {
      control: "radio",
      options: ["create", "read", "update", "delete"],
      description: "CRUD operation driving the edit/read branches",
    },
    valueType: {
      control: "radio",
      options: ["base64", "files"],
      description:
        "Serialization of the form value: base64 data URLs or file records",
    },
    multiple: {
      control: "boolean",
      description: "Allow multiple files in the selection",
    },
    enableDirectoryMode: {
      control: "boolean",
      description: "Select whole directories (forces multiple)",
    },
    accept: { control: "text", description: "Comma-separated accept list" },
    maxFileSize: {
      control: "number",
      description: "Maximum file size in MB",
    },
    buttonLabel: {
      control: "text",
      description: "Custom select button label",
    },
  },
} satisfies Meta<typeof DecafFileUpload>;

export default meta;
type Story = StoryObj<typeof meta>;

function renderUpload(args: Partial<Parameters<typeof DecafFileUpload>[0]>) {
  const fieldName = String(args.name || "file");
  const form = buildFormState(fieldName);
  return (
    <DecafFileUpload
      {...args}
      formGroup={form.formGroup}
      formControl={form.formControl}
    />
  );
}

/**
 * @description Default create-mode drop area driven by Controls.
 */
export const Default: Story = {
  render: (args) => renderUpload(args),
};

/**
 * @description Multiple selection with the add-more actions.
 */
export const Multiple: Story = {
  args: { multiple: true, buttonLabel: "Choose files", name: "files" },
  render: (args) => renderUpload(args),
};

/**
 * @description Engine-field variant: `name` carries the model field name and the translated
 * labels keep resolving from `component.file_upload`.
 */
export const EngineField: Story = {
  args: { name: "avatar", buttonLabel: undefined },
  render: (args) => renderUpload(args),
};

/**
 * @description Document accept list hint.
 */
export const Documents: Story = {
  args: { accept: ".pdf,.doc,.docx", buttonLabel: "Choose document", name: "document" },
  render: (args) => renderUpload(args),
};

/**
 * @description Directory selection (forces `multiple` and `webkitdirectory`).
 */
export const DirectoryMode: Story = {
  args: { enableDirectoryMode: true, buttonLabel: "Choose folder", name: "folder" },
  render: (args) => renderUpload(args),
};

/**
 * @description Read-only list with a restored image and XML entry.
 */
export const ReadOnly: Story = {
  args: {
    operation: "read",
    value: JSON.stringify([RESTORED_IMAGE, RESTORED_XML]),
  },
  render: (args) => renderUpload(args),
};

/**
 * @description Read-only list with one restored image entry.
 */
export const ReadOnlySingleImage: Story = {
  args: {
    operation: "read",
    value: JSON.stringify([RESTORED_IMAGE]),
  },
  render: (args) => renderUpload(args),
};

/**
 * @description Create-mode drop area under the dark palette.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  render: (args) => (
    <div className="dcf-palette-dark space-y-6 rounded-md bg-gray-900 p-6">
      {renderUpload(args)}
      {renderUpload({
        ...args,
        operation: "read",
        value: JSON.stringify([RESTORED_IMAGE, RESTORED_XML]),
      })}
    </div>
  ),
};

/**
 * @description Theme override replacing component slots.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      emptyColumn: `${fileUploadTheme.emptyColumn} custom-upload`,
    } as KeyValue,
  },
  render: (args) => renderUpload(args),
};
