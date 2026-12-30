/**
 * @module stories/crud-field
 * @description Storybook stories for DecafCrudField in the CSF3 meta pattern.
 * @summary Covers the dispatch branches (text, pin, password, textarea, radio, select,
 * multi-select, checkbox, file input and file upload), the states gallery, the validation
 * edge cases, option sources and mappers, the theme override and the dark mode gallery.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { RgxFormControl } from "../../engine/form-controls.js";
import { RgxFormGroup } from "../../engine/form-controls.js";
import type { InputOption } from "../../engine/interfaces.js";
import { DecafCrudField } from "./DecafCrudField.js";
import { crudFieldTheme } from "./theme.js";

function buildFormState(name: string, initialValue?: unknown) {
  const formControl = new RgxFormControl(initialValue ?? null);
  const formGroup = new RgxFormGroup({ [name]: formControl });
  return { formGroup, formControl };
}

function buildInvalidState(name: string, initialValue: string) {
  const formControl = new RgxFormControl(initialValue, {
    validators: [
      (control) =>
        String(control.value ?? "").length < 5
          ? { minlength: { requiredLength: 5, actualLength: String(control.value ?? "").length } }
          : null,
    ],
  });
  formControl.markAsTouched();
  const formGroup = new RgxFormGroup({ [name]: formControl });
  return { formGroup, formControl };
}

const SELECT_OPTIONS: InputOption[] = [
  { value: "1", text: "Option 1" },
  { value: "2", text: "Option 2" },
  { value: "3", text: "Option 3" },
];

const ROLE_OPTIONS: InputOption[] = [
  { value: "admin", text: "Admin" },
  { value: "editor", text: "Editor" },
  { value: "viewer", text: "Viewer" },
];

const meta = {
  title: "CRUD/Crud Field",
  component: DecafCrudField,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    name: "field",
    type: "text",
    label: "Field",
    placeholder: "",
    translatable: true,
    disabled: false,
    readonly: false,
    multiple: false,
    switcher: false,
    onInput: fn(),
    onChange: fn(),
    onBlur: fn(),
    onFocus: fn(),
  },
  argTypes: {
    type: {
      control: "radio",
      options: ["text", "pin", "password", "textarea", "radio", "select", "checkbox", "file"],
      description: "Field type driving the dispatch branch",
    },
    multiple: {
      control: "boolean",
      description: "Switches select to multi-select and file to file-upload",
    },
    switcher: {
      control: "boolean",
      description: "Checkbox only: renders the toggle-switch appearance instead of the box",
    },
  },
} satisfies Meta<typeof DecafCrudField>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default controlled canvas driven by Controls.
 */
export const Default: Story = {
  render: (args) => {
    const state = buildFormState(String(args.name ?? "field"), args.value);
    return <DecafCrudField {...args} {...state} />;
  },
};

/**
 * @description Gallery rendering every dispatch branch side by side.
 */
export const Types: Story = {
  render: () => (
    <div className="grid gap-6 sm:grid-cols-2">
      <DecafCrudField type="text" label="Text" name="galleryText" {...buildFormState("galleryText")} />
      <DecafCrudField type="pin" label="Pin" name="galleryPin" {...buildFormState("galleryPin")} />
      <DecafCrudField
        type="password"
        label="Password"
        name="galleryPassword"
        {...buildFormState("galleryPassword")}
      />
      <DecafCrudField
        type="textarea"
        label="Textarea"
        name="galleryTextarea"
        {...buildFormState("galleryTextarea")}
      />
      <DecafCrudField
        type="radio"
        label="Radio"
        name="galleryRadio"
        options={ROLE_OPTIONS}
        translatable={false}
        {...buildFormState("galleryRadio", "viewer")}
      />
      <DecafCrudField
        type="select"
        label="Select"
        name="gallerySelect"
        options={SELECT_OPTIONS}
        translatable={false}
        {...buildFormState("gallerySelect")}
      />
      <DecafCrudField
        type="checkbox"
        label="Checkbox"
        name="galleryCheckbox"
        {...buildFormState("galleryCheckbox")}
      />
      <DecafCrudField
        type="file"
        label="File"
        name="galleryFile"
        {...buildFormState("galleryFile")}
      />
    </div>
  ),
};

/**
 * @description Disabled, read-only and required states.
 */
export const States: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <DecafCrudField name="disabled" label="Disabled" disabled {...buildFormState("disabled")} />
      <DecafCrudField name="readonly" label="Read-only" readonly {...buildFormState("readonly", "Locked")} />
      <DecafCrudField name="required" label="Required" required {...buildFormState("required")} />
    </div>
  ),
};

/**
 * @description Default text input branch.
 */
export const TextField: Story = {
  args: { type: "text", label: "Username", name: "username", placeholder: "Enter your username" },
  render: (args) => <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"))} />,
};

/**
 * @description Number input branch keeping the typed text inside the field.
 */
export const NumberField: Story = {
  args: { type: "number", label: "Quantity", name: "quantity" },
  render: (args) => (
    <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"), "7")} />
  ),
};

/**
 * @description Password input branch with the visibility toggle.
 */
export const PasswordField: Story = {
  args: { type: "password", label: "Password", name: "password" },
  render: (args) => <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"))} />,
};

/**
 * @description Textarea branch.
 */
export const TextareaField: Story = {
  args: { type: "textarea", label: "Description", name: "description", placeholder: "Describe it" },
  render: (args) => <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"))} />,
};

/**
 * @description Radio group branch driven by plain options.
 */
export const RadioField: Story = {
  args: { type: "radio", label: "Role", name: "role", options: ROLE_OPTIONS, translatable: false },
  render: (args) => (
    <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"), "viewer")} />
  ),
};

/**
 * @description Single select branch.
 */
export const SelectField: Story = {
  args: { type: "select", label: "Category", name: "category", options: SELECT_OPTIONS, translatable: false },
  render: (args) => <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"))} />,
};

/**
 * @description Multi-select branch (`multiple: true`).
 */
export const MultiSelectField: Story = {
  args: {
    type: "select",
    label: "Categories",
    name: "categories",
    options: SELECT_OPTIONS,
    translatable: false,
    multiple: true,
  },
  render: (args) => (
    <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"), [])} />
  ),
};

/**
 * @description Single file input branch.
 */
export const FileField: Story = {
  args: { type: "file", label: "Document", name: "document", accept: ["application/pdf"] },
  render: (args) => <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"))} />,
};

/**
 * @description Multiple file upload branch (`multiple: true`).
 */
export const FileUploadField: Story = {
  args: { type: "file", label: "Images", name: "images", multiple: true },
  render: (args) => (
    <DecafCrudField {...args} {...buildFormState(String(args.name ?? "field"), [])} />
  ),
};

/**
 * @description Disabled state.
 */
export const Disabled: Story = {
  args: { type: "text", label: "Username", name: "username", placeholder: "Disabled field", disabled: true },
};

/**
 * @description Already-invalid touched control rendering the translated error message.
 */
export const ValidationError: Story = {
  name: "Validation error",
  render: () => (
    <DecafCrudField
      type="text"
      label="Username"
      name="shortUsername"
      minlength={5}
      error
      {...buildInvalidState("shortUsername", "abc")}
    />
  ),
};

/**
 * @description Validation message pair with a helper beside the error.
 */
export const ValidationMessage: Story = {
  name: "Validation message",
  render: () => (
    <div className="grid gap-6 sm:grid-cols-2">
      <DecafCrudField
        type="text"
        label="Work email"
        name="defaultEmail"
        error
        helperText="component.crud_field.helper"
        {...buildInvalidState("defaultEmail", "not-an-email")}
      />
      <DecafCrudField
        type="text"
        label="Work email"
        name="customEmail"
        errorPrefix=""
        error
        {...buildInvalidState("customEmail", "not-an-email")}
      />
    </div>
  ),
};

/**
 * @description Error prefix comparison.
 */
export const ErrorPrefix: Story = {
  name: "Error prefix",
  render: () => (
    <div className="grid gap-6 sm:grid-cols-2">
      <DecafCrudField type="text" label="Default prefix" error {...buildInvalidState("defaultPrefix", "abc")} />
      <DecafCrudField
        type="text"
        label="Empty prefix"
        errorPrefix=""
        error
        {...buildInvalidState("emptyPrefix", "abc")}
      />
    </div>
  ),
};

/**
 * @description Option sources: array, synchronous resolver and asynchronous resolver.
 */
export const OptionSources: Story = {
  name: "Option sources",
  render: () => (
    <div className="grid gap-6 sm:grid-cols-3">
      <DecafCrudField
        type="select"
        label="Array"
        name="arrayOptions"
        options={SELECT_OPTIONS}
        translatable={false}
        {...buildFormState("arrayOptions")}
      />
      <DecafCrudField
        type="select"
        label="Sync resolver"
        name="syncOptions"
        options={() => ROLE_OPTIONS}
        translatable={false}
        {...buildFormState("syncOptions")}
      />
      <DecafCrudField
        type="select"
        label="Async resolver"
        name="asyncOptions"
        options={() => Promise.resolve(SELECT_OPTIONS)}
        translatable={false}
        {...buildFormState("asyncOptions")}
      />
    </div>
  ),
};

/**
 * @description Options mapper as a function and as a key map.
 */
export const OptionsMapper: Story = {
  name: "Options mapper",
  render: () => (
    <div className="grid gap-6 sm:grid-cols-2">
      <DecafCrudField
        type="select"
        label="Function mapper"
        name="functionMapper"
        options={[{ id: "a", name: "Alpha" }] as never}
        optionsMapper={(option) => ({ value: String(option["id"]), text: String(option["name"]) })}
        translatable={false}
        {...buildFormState("functionMapper")}
      />
      <DecafCrudField
        type="select"
        label="Key map"
        name="keyMap"
        options={[{ id: "b", name: "Beta" }] as never}
        optionsMapper={{ value: "id", text: "name" }}
        translatable={false}
        {...buildFormState("keyMap")}
      />
    </div>
  ),
};

/**
 * @description Theme override replacing every slot.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      field: "rounded-md bg-gray-50 p-2",
      helper: crudFieldTheme.helper,
    },
    helperText: "component.crud_field.helper",
  },
};

/**
 * @description Dark mode gallery with an in-canvas theme toggle.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  render: () => (
    <div className="dcf-palette-dark flex flex-col gap-4 rounded-md bg-gray-900 p-6">
      <DecafCrudField name="darkText" label="Dark text" helperText="component.crud_field.helper" />
      <DecafCrudField name="darkSelect" type="select" label="Dark select" options={SELECT_OPTIONS} translatable={false} />
    </div>
  ),
};
