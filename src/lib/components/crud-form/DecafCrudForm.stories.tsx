/**
 * @module stories/crud-form
 * @description Storybook stories for DecafCrudForm in the CSF3 meta pattern.
 * @summary Covers the operation branches (create, update, read, delete), helper text,
 * button configuration, the secondary action, the field-options registry, gaps, card sizes,
 * flex mode, fullscreen, dark mode and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { RgxFormControl } from "../../engine/form-controls.js";
import { RgxFormGroup } from "../../engine/form-controls.js";
import { DecafCrudField } from "../crud-field/DecafCrudField.js";
import { DecafCrudForm } from "./DecafCrudForm.js";
import { crudFormTheme } from "./theme.js";

function buildGroup(name: string, initialValue?: unknown) {
  const control = new RgxFormControl(initialValue ?? "");
  const group = new RgxFormGroup({ [name]: control });
  return { group, control };
}

const meta = {
  title: "CRUD/Crud Form",
  component: DecafCrudForm,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    operation: "create",
    locale: "component.crud_form",
    card: "blank",
    fullscreen: false,
    target: "_self",
    isModalChild: false,
    onSubmit: fn(),
    onSubmitInvalid: fn(),
  },
  argTypes: {
    operation: {
      control: "select",
      options: ["create", "update", "read", "delete"],
      description: "CRUD operation driving the form or the read/delete section branch",
    },
    card: {
      control: "select",
      options: ["blank", "small", "default", "medium", "large"],
      description: "Card size wrapping the form",
    },
    gap: {
      control: "select",
      options: ["default", "small", "medium", "large", "none"],
      description: "Gap preset of the own layout grid",
    },
  },
} satisfies Meta<typeof DecafCrudForm>;

export default meta;
type Story = StoryObj<typeof meta>;

function defaultForm(args: Parameters<typeof DecafCrudForm>[0]) {
  const { group, control } = buildGroup("name");
  return (
    <DecafCrudForm {...args} formGroup={group}>
      <DecafCrudField name="name" label="Name" formGroup={group} formControl={control} />
    </DecafCrudForm>
  );
}

/**
 * @description Default form driven by Controls.
 */
export const Default: Story = {
  render: (args) => defaultForm(args),
};

/**
 * @description Create operation.
 */
export const create: Story = {
  args: { operation: "create" },
  render: (args) => defaultForm(args),
};

/**
 * @description Update operation.
 */
export const update: Story = {
  args: { operation: "update" },
  render: (args) => defaultForm(args),
};

/**
 * @description Form with helper text.
 */
export const helperText: Story = {
  args: { helperText: "component.crud_form.helper" },
  render: (args) => defaultForm(args),
};

/**
 * @description Read operation branch.
 */
export const read: Story = {
  args: { operation: "read" },
  render: (args) => defaultForm(args),
};

/**
 * @description Delete operation branch with a model id.
 */
export const del: Story = {
  args: { operation: "delete", modelId: "1" },
  render: (args) => defaultForm(args),
};

/**
 * @description Configured button labels, colors and icons.
 */
export const buttonConfig: Story = {
  args: {
    buttons: {
      submit: { label: "Save", icon: "check", color: "success" },
      clear: { text: "common.cancel", icon: "x" },
    },
  },
  render: (args) => defaultForm(args),
};

/**
 * @description Secondary handler action beside submit.
 */
export const secondaryAction: Story = {
  args: {
    buttons: { secondary: { text: "Save draft", event: "draft", icon: "file" } },
  },
  render: (args) => defaultForm(args),
};

/**
 * @description Field-options registry joined by a CRUD field.
 */
export const fieldOptions: Story = {
  name: "Field options",
  render: () => {
    const formRef = React.createRef<import("./DecafCrudForm.js").DecafCrudFormHandle>();
    const { group, control } = buildGroup("role");
    return (
      <DecafCrudForm
        ref={formRef}
        formGroup={group}
        buttons={{ submit: { label: "common.submit" } }}
        onSubmit={fn()}
      >
        <DecafCrudField
          name="role"
          type="select"
          label="Role"
          formGroup={group}
          formControl={control}
          options={[{ value: "user", text: "User" }]}
          translatable={false}
        />
      </DecafCrudForm>
    );
  },
};

/**
 * @description Buttons and states across operations.
 */
export const States: Story = {
  render: () => {
    const first = buildGroup("name");
    const second = buildGroup("name");
    return (
      <div className="flex flex-col gap-6">
        <DecafCrudForm
          formGroup={first.group}
          operation="read"
          helperText="component.crud_form.helper"
        >
          <DecafCrudField
            name="name"
            label="Read value"
            formGroup={first.group}
            formControl={first.control}
          />
        </DecafCrudForm>
        <DecafCrudForm
          formGroup={second.group}
          operation="delete"
          modelId="1"
          onSubmit={fn()}
        >
          <DecafCrudField
            name="name"
            label="Delete value"
            formGroup={second.group}
            formControl={second.control}
          />
        </DecafCrudForm>
      </div>
    );
  },
};

/**
 * @description Every gap preset.
 */
export const Gaps: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {(["default", "small", "medium", "large", "none"] as const).map((gap) => (
        <DecafCrudForm key={gap} gap={gap} buttons={{ clear: false }}>
          <p className="text-sm">{gap}</p>
        </DecafCrudForm>
      ))}
    </div>
  ),
};

/**
 * @description Every card size preset.
 */
export const CardSizes: Story = {
  name: "Card sizes",
  render: () => (
    <div className="flex flex-col gap-6">
      {(["blank", "small", "default", "medium", "large"] as const).map((card) => (
        <DecafCrudForm key={card} card={card} buttons={{ clear: false }}>
          <p className="text-sm">{card}</p>
        </DecafCrudForm>
      ))}
    </div>
  ),
};

/**
 * @description Grid and flex layout modes.
 */
export const FlexMode: Story = {
  name: "Flex mode",
  render: () => (
    <div className="flex flex-col gap-6">
      <DecafCrudForm flexMode buttons={{ clear: false }}>
        <p className="text-sm">Flex row</p>
      </DecafCrudForm>
      <DecafCrudForm flexMode={false} buttons={{ clear: false }}>
        <p className="text-sm">Grid row</p>
      </DecafCrudForm>
    </div>
  ),
};

/**
 * @description Fullscreen container wrapper.
 */
export const Fullscreen: Story = {
  args: { fullscreen: true, card: "default" },
  render: (args) => defaultForm(args),
};

/**
 * @description Dark mode gallery.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  render: () => (
    <div className="dcf-palette-dark rounded-md bg-gray-900 p-6">
      <DecafCrudForm
        formGroup={buildGroup("name").group}
        helperText="component.crud_form.helper"
        onSubmit={fn()}
      >
        <DecafCrudField name="name" label="Dark name" />
      </DecafCrudForm>
    </div>
  ),
};

/**
 * @description Theme override replacing every slot.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    helperText: "component.crud_form.helper",
    theme: {
      buttonsGrid: `${crudFormTheme.buttonsGrid} justify-end`,
    },
  },
  render: (args) => defaultForm(args),
};
