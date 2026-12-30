/**
 * @module stories/cron-selector-field
 * @description Storybook stories for DecafCronSelectorField in the CSF3 meta pattern.
 * @summary Covers the Default canvas (required schedule field), the With value canvas seeded
 * with a cron expression, the Describe cron enabled variant, the Optional field with the eye
 * button, the Read only operation, the Limited options variant, the States gallery, the Always
 * open variant, a theme override and the closing Dark mode story.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { RgxServicesProvider } from "../../../lib/services/RgxContext.js";
import { RgxFormControl, RgxFormGroup } from "../../../lib/engine/form-controls.js";
import { DecafCronSelectorField } from "./DecafCronSelectorField.js";
import type { DecafCronSelectorFieldProps } from "./DecafCronSelectorField.js";

/** @description Props of the story harvester holding an optional initial cron value. */
interface FieldHarnessProps extends DecafCronSelectorFieldProps {
  initialValue?: string;
}

/**
 * @description Story wrapper that builds a stable form group and control for the field.
 * @param {FieldHarnessProps} props - Field props plus the initial control value.
 * @return {React.ReactElement} The field wrapped in the services provider.
 */
function FieldHarness(props: FieldHarnessProps): React.ReactElement {
  const { initialValue = "", ...rest } = props;
  const controlRef = React.useRef<RgxFormControl | null>(null);
  if (!controlRef.current) controlRef.current = new RgxFormControl(initialValue);
  const groupRef = React.useRef<RgxFormGroup | null>(null);
  if (!groupRef.current) {
    groupRef.current = new RgxFormGroup({ cronExpression: controlRef.current });
  }
  React.useEffect(() => {
    const control = controlRef.current;
    if (control && control.value !== initialValue) {
      control.setValue(initialValue);
    }
  }, [initialValue]);
  return (
    <RgxServicesProvider>
      <DecafCronSelectorField
        {...rest}
        name={rest.name ?? "cronExpression"}
        path={rest.path ?? rest.name ?? "cronExpression"}
        formGroup={groupRef.current}
        formControl={controlRef.current}
        value={initialValue}
      />
    </RgxServicesProvider>
  );
}

const meta = {
  title: "Libraries/Cron/Cron Selector Field",
  component: DecafCronSelectorField,
  parameters: { layout: "padded" },
  args: {
    operation: OperationKeys.CREATE,
    name: "cronExpression",
    label: "Schedule",
    value: "",
    allowEmpty: false,
    collapsable: true,
    hideDaily: false,
    hideInterval: false,
    hideWeekly: false,
    hideFields: false,
    compact: false,
    describeCron: false,
    required: true,
    multiple: true,
  },
  argTypes: {
    operation: {
      control: "select",
      options: [
        OperationKeys.CREATE,
        OperationKeys.READ,
        OperationKeys.UPDATE,
        OperationKeys.DELETE,
      ],
      description: "CRUD operation context (READ renders the read-only view)",
    },
    name: { control: "text", description: "Field name and form control lookup key" },
    label: { control: "text", description: "Field label rendered above the builder" },
    value: { control: "text", description: "Current cron expression" },
    allowEmpty: {
      control: "boolean",
      description: "Renders the show-schedule button instead of the builder outright",
    },
    collapsable: {
      control: "boolean",
      description: "Hides the toggle and keeps the builder open when false",
    },
    hideDaily: { control: "boolean", description: "Hides the daily-at-hour preset" },
    hideInterval: {
      control: "boolean",
      description: "Hides the every-minutes and stepped-hour presets",
    },
    hideWeekly: { control: "boolean", description: "Hides the weekdays preset" },
    hideFields: { control: "boolean", description: "Hides the raw cron fields" },
    compact: { control: "boolean", description: "Compact intake-schedule layout" },
    describeCron: {
      control: "boolean",
      description: "Describes the schedule in natural language (cronstrue)",
    },
    multiple: {
      control: "boolean",
      description: "Enables accumulating several semicolon-joined expressions",
    },
    required: { control: "boolean", description: "Marks the field required" },
  },
  render: (args) => (
    <FieldHarness {...args} initialValue={String(args.value ?? "")} />
  ),
} satisfies Meta<typeof DecafCronSelectorField>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @description Required schedule field with the builder revealed. */
export const Default: Story = {};

/** @description Field seeded with a cron expression. */
export const WithValue: Story = {
  name: "With value",
  args: { value: "0 9 * * *" },
};

/** @description Natural-language description enabled. */
export const DescribeCronEnabled: Story = {
  name: "Describe cron enabled",
  args: { describeCron: true },
};

/** @description Optional field collapsed behind the eye button. */
export const Optional: Story = {
  args: { allowEmpty: true, required: false },
};

/** @description Read-only operation view. */
export const ReadOnly: Story = {
  name: "Read only",
  args: { operation: OperationKeys.READ, value: "0 9 * * 1-5" },
};

/** @description Daily and interval presets hidden. */
export const LimitedOptions: Story = {
  name: "Limited options",
  args: { hideDaily: true, hideInterval: true },
};

/**
 * @description Gallery covering the required, optional, read-only and described treatments
 * side by side.
 */
export const States: Story = {
  name: "States",
  render: (args) => (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
          Required (builder revealed)
        </p>
        <FieldHarness {...args} label="Required schedule" initialValue="0 9 * * 1-5" />
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
          Optional (eye button)
        </p>
        <FieldHarness
          {...args}
          label="Optional schedule"
          allowEmpty
          required={false}
          initialValue=""
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
          Read only
        </p>
        <FieldHarness
          {...args}
          label="Read-only schedule"
          operation={OperationKeys.READ}
          initialValue="0 9 * * 1-5"
        />
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
          Describe cron
        </p>
        <FieldHarness
          {...args}
          label="Described schedule"
          describeCron
          initialValue="15 14 1 * *"
        />
      </div>
    </div>
  ),
};

/** @description Non-collapsable optional field with the clear action available. */
export const AlwaysOpen: Story = {
  name: "Always open",
  args: {
    value: "0 9 * * *",
    required: false,
    allowEmpty: true,
    collapsable: false,
  },
};

/** @description Theme override applied to the field wrapper and required mark. */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      field: "dcf-cron-selector-field flex flex-col gap-2 rounded-lg border border-primary-500 p-4",
      requiredMark: "ml-0.5 text-primary-500",
    },
  },
};

/** @description Field treatments under the dark palette. */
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
        <div className="bg-gray-950 p-4">
          <Story />
        </div>
      );
    },
  ],
  render: (args) => (
    <div className="space-y-6">
      <FieldHarness {...args} label="Required schedule" initialValue="0 9 * * 1-5" />
      <FieldHarness
        {...args}
        label="Described schedule"
        describeCron
        initialValue="15 14 1 * *"
      />
      <FieldHarness
        {...args}
        label="Read-only schedule"
        operation={OperationKeys.READ}
        initialValue="0 9 * * 1-5"
      />
    </div>
  ),
};
