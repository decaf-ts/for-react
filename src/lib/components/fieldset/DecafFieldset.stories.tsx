/**
 * @module stories/fieldset
 * @description Storybook stories for DecafFieldset in the CSF3 meta pattern.
 * @summary Covers the edit default, borderless, single-item, read-only, engine-child, gap,
 * dark-mode and theme-override variants of the fieldset component.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../engine/form-controls.js";
import { RgxRenderNode, RgxRenderSession } from "../../engine/render-tree.js";
import type { KeyValue } from "../../engine/types.js";
import { registerDefaultComponents } from "../register-defaults.js";
import { DecafFieldset } from "./DecafFieldset.js";

registerDefaultComponents();

const CONTACTS: KeyValue[] = [
  { id: "u1", name: "John Doe", email: "john.doe@example.com" },
  { id: "u2", name: "Jane Doe", email: "jane.doe@example.com" },
];

const CHILDREN: KeyValue[] = [
  {
    tag: "ngx-decaf-input",
    props: { name: "name", path: "name", label: "Name", type: "text", row: 1 },
  },
  {
    tag: "ngx-decaf-input",
    props: {
      name: "email",
      path: "email",
      label: "Email",
      type: "email",
      row: 1,
    },
  },
];

function buildFieldset(entries: KeyValue[]) {
  const parentForm = new RgxFormArray(
    entries.map(
      (entry) =>
        new RgxFormGroup(
          Object.fromEntries(
            Object.entries(entry).map(([key, value]) => [
              key,
              new RgxFormControl(value),
            ])
          )
        )
    )
  );
  if (!parentForm.length) {
    parentForm.push(
      new RgxFormGroup(
        Object.fromEntries(
          Object.keys(entries[0] ?? { id: "", name: "", email: "" }).map(
            (key) => [key, new RgxFormControl("")]
          )
        )
      )
    );
  }
  const session = new RgxRenderSession(undefined, { globals: {} });
  const node = new RgxRenderNode({
    id: "fieldset",
    tag: "ngx-decaf-fieldset",
    kind: "field",
    session,
    props: {},
  });
  for (const def of CHILDREN) {
    node.children.push(
      new RgxRenderNode({
        id: `fieldset-${(def["props"] as KeyValue)["name"] as string}`,
        tag: def["tag"] as string,
        kind: "field",
        session,
        props: { ...((def["props"] as KeyValue) ?? {}) },
      })
    );
  }
  return { parentForm, node };
}

const meta = {
  title: "CRUD/Fieldset",
  component: DecafFieldset,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    operation: "create",
    name: "FieldsetComponent",
    title: "Contacts",
    description: "Add one or more contacts",
    pk: "id",
    multiple: true,
    editable: true,
    ordenable: true,
    required: false,
    borders: true,
    _data: CONTACTS,
    onListen: fn(),
  },
  argTypes: {
    gap: {
      control: "select",
      options: ["default", "small", "medium", "large", "none"],
      description: "Grid gutter and wrapped-row spacing of the form layout",
    },
    flexMode: {
      control: "boolean",
      description: "Row-flex layout for the item fields",
    },
    operation: {
      control: "radio",
      options: ["create", "read", "update", "delete"],
      description: "CRUD operation driving the edit/read branches",
    },
    title: { control: "text", description: "Legend title" },
    pk: { control: "text", description: "Primary key field for persistence-aware removal" },
    multiple: { control: "boolean", description: "Support multiple entries" },
    max: { control: "number", description: "Maximum number of entries" },
    borders: { control: "boolean", description: "Show the fieldset border" },
  },
} satisfies Meta<typeof DecafFieldset>;

export default meta;
type Story = StoryObj<typeof meta>;

function renderFieldset(args: Partial<Parameters<typeof DecafFieldset>[0]>) {
  const { parentForm, node } = buildFieldset(
    (args._data as KeyValue[]) ?? CONTACTS
  );
  return <DecafFieldset {...args} parentForm={parentForm} node={node} />;
}

export const Default: Story = {
  render: (args) => renderFieldset(args),
};

export const WithoutBorders: Story = {
  name: "Without borders",
  args: { borders: false },
  render: (args) => renderFieldset(args),
};

export const SingleItem: Story = {
  args: {
    multiple: false,
    _data: [CONTACTS[0]],
  },
  render: (args) => renderFieldset(args),
};

export const ReadOnly: Story = {
  args: {
    operation: "read",
    editable: false,
    ordenable: false,
  },
  render: (args) => renderFieldset(args),
};

export const EngineChild: Story = {
  args: {
    name: "user",
    title: "User",
    description: undefined,
  },
  render: (args) => renderFieldset(args),
};

export const Gaps: Story = {
  render: () => (
    <div className="grid gap-6 xl:grid-cols-2">
      {(["default", "small", "medium", "large", "none"] as const).map((gap) => (
        <div key={gap}>
          <h4 className="mb-4 text-sm font-medium text-gray-700 dark:text-gray-300">
            {gap}
          </h4>
          {renderFieldset({
            gap,
            multiple: false,
            _data: [CONTACTS[0]],
          })}
        </div>
      ))}
    </div>
  ),
};

export const DarkMode: Story = {
  name: "Dark mode",
  render: (args) => (
    <div className="dcf-palette-dark space-y-6 bg-gray-900 p-6">
      {renderFieldset(args)}
      {renderFieldset({ ...args, operation: "read" })}
    </div>
  ),
};

export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      component: "dcf-fieldset-custom ring-2 ring-primary-500 rounded-xl",
      itemCard: "dcf-fieldset-item-card rounded-lg border border-primary-200 p-2",
    },
  },
  render: (args) => renderFieldset(args),
};
