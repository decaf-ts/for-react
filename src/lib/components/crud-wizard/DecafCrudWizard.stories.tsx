/**
 * @module stories/crud-wizard
 * @description Storybook stories for DecafCrudWizard in the CSF3 meta pattern.
 * @summary Covers the paginated default, the paginated/sectioned gallery, start page,
 * sectioned mode, slow and refused page gates, projected actions, gaps, dark mode and the
 * theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../engine/form-controls.js";
import type { IRgxNode } from "../../engine/interfaces.js";
import { RgxRenderNode, RgxRenderSession } from "../../engine/render-tree.js";
import type { KeyValue } from "../../engine/types.js";
import { DecafCrudField } from "../crud-field/DecafCrudField.js";
import {
  CRUD_WIZARD_PAGE_CHANGE_HANDLER,
  DecafCrudWizard,
} from "./DecafCrudWizard.js";
import { crudWizardTheme } from "./theme.js";

interface WizardField {
  name: string;
  label: string;
  type: string;
  page: number;
  required?: boolean;
}

function buildPages(fields: WizardField[]) {
  const controls: Record<string, RgxFormControl> = {};
  for (const field of fields) {
    controls[field.name] = new RgxFormControl("", {
      validators: field.required
        ? [(control) => (control.value ? null : { required: true })]
        : undefined,
    });
  }
  const groups = new Map<number, Record<string, RgxFormControl>>();
  for (const field of fields) {
    const entry = groups.get(field.page) ?? {};
    entry[field.name] = controls[field.name];
    groups.set(field.page, entry);
  }
  const pageKeys = Array.from(groups.keys()).sort((a, b) => a - b);
  const formGroup = new RgxFormArray(
    pageKeys.map((key) => new RgxFormGroup(groups.get(key) ?? {}))
  );
  const session = new RgxRenderSession(undefined, { globals: {} });
  const node = new RgxRenderNode({
    id: "wizard",
    tag: "ngx-decaf-crud-wizard",
    kind: "field",
    session,
    props: {},
  });
  for (const field of fields) {
    const pageIndex = pageKeys.indexOf(field.page);
    const group = formGroup.at(pageIndex) as RgxFormGroup;
    node.children.push(
      new RgxRenderNode({
        id: `wizard-field-${field.name}`,
        tag: "ngx-decaf-crud-field",
        kind: "field",
        session,
        props: {
          name: field.name,
          path: field.name,
          label: field.label,
          type: field.type,
          page: field.page,
          required: field.required ?? false,
          formGroup: group,
          formControl: group.get(field.name) as RgxFormControl,
        },
        componentType: DecafCrudField as unknown as React.ComponentType,
      })
    );
  }
  return { formGroup, node };
}

const ACCOUNT_FIELDS: WizardField[] = [
  { name: "name", label: "Name", type: "text", page: 1, required: true },
  { name: "email", label: "Email", type: "email", page: 1, required: true },
];
const PROFILE_FIELDS: WizardField[] = [
  { name: "address", label: "Address", type: "text", page: 2 },
  { name: "city", label: "City", type: "text", page: 2 },
];
const REVIEW_FIELDS: WizardField[] = [
  { name: "bio", label: "Bio", type: "textarea", page: 3 },
];
const ALL_FIELDS = [...ACCOUNT_FIELDS, ...PROFILE_FIELDS, ...REVIEW_FIELDS];
const PAGE_DEFS = [
  { title: "Account", description: "Your login credentials" },
  { title: "Profile", description: "Where you live" },
  { title: "Review", description: "Tell us about yourself" },
];

const meta = {
  title: "CRUD/Crud Wizard",
  component: DecafCrudWizard,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    paginated: true,
    notifyOnInvalidSubmit: false,
    startPage: 1,
    operation: "create",
    locale: "component.crud_wizard",
    pages: PAGE_DEFS,
    handlers: {},
    onPage: fn(),
    onSubmit: fn(),
  },
  argTypes: {
    pages: { control: "object", description: "Page count or page metadata" },
    paginated: { control: "boolean", description: "Paginated steps or sectioned mode" },
    startPage: { control: "number", description: "1-based page the wizard opens on" },
    gap: {
      control: "select",
      options: ["default", "small", "medium", "large", "none"],
      description: "Gap preset of the own layout grids",
    },
    flexMode: { control: "boolean", description: "Row-flex layout of the page fields" },
  },
} satisfies Meta<typeof DecafCrudWizard>;

export default meta;
type Story = StoryObj<typeof meta>;

function defaultWizard(args: Parameters<typeof DecafCrudWizard>[0]) {
  const { formGroup, node } = buildPages(ALL_FIELDS);
  return <DecafCrudWizard {...args} node={node} formGroup={formGroup} />;
}

/**
 * @description Default three-page paginated wizard.
 */
export const Default: Story = {
  render: (args) => defaultWizard(args),
};

/**
 * @description Paginated and sectioned modes side by side.
 */
export const States: Story = {
  render: () => {
    const paginated = buildPages([...ACCOUNT_FIELDS, ...PROFILE_FIELDS]);
    const sectioned = buildPages([...ACCOUNT_FIELDS, ...PROFILE_FIELDS]);
    return (
      <div className="flex flex-col gap-6">
        <div className="rounded-lg bg-white p-6 dark:bg-gray-800">
          <h4 className="mb-4 text-sm font-semibold">paginated</h4>
          <DecafCrudWizard
            node={paginated.node}
            formGroup={paginated.formGroup}
            pages={PAGE_DEFS.slice(0, 2)}
            onPage={fn()}
            onSubmit={fn()}
          />
        </div>
        <div className="rounded-lg bg-white p-6 dark:bg-gray-800">
          <h4 className="mb-4 text-sm font-semibold">sectioned</h4>
          <DecafCrudWizard
            node={sectioned.node}
            formGroup={sectioned.formGroup}
            pages={PAGE_DEFS.slice(0, 2)}
            paginated={false}
            onPage={fn()}
            onSubmit={fn()}
          />
        </div>
      </div>
    );
  },
};

/**
 * @description Reference wizard story alias.
 */
export const wizard: Story = {
  render: (args) => defaultWizard(args),
};

/**
 * @description Wizard opening on the second page.
 */
export const startPageTwo: Story = {
  name: "Start page two",
  args: { startPage: 2 },
  render: (args) => defaultWizard(args),
};

/**
 * @description Sectioned mode rendering every section at once.
 */
export const sectioned: Story = {
  args: { paginated: false, pages: PAGE_DEFS.slice(0, 2) },
  render: (args) => defaultWizard(args),
};

/**
 * @description Page gate resolving true after a delay, holding the busy state.
 */
export const SlowSave: Story = {
  name: "Slow save",
  args: {
    handlers: {
      [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: () =>
        new Promise<boolean>((resolve) => setTimeout(() => resolve(true), 1200)),
    },
  },
  render: (args) => defaultWizard(args),
};

/**
 * @description Page gate returning false, keeping the page and its data.
 */
export const RefusedSave: Story = {
  name: "Refused save",
  args: {
    handlers: {
      [CRUD_WIZARD_PAGE_CHANGE_HANDLER]: () => false,
    },
  },
  render: (args) => defaultWizard(args),
};

/**
 * @description Consumer actions projected between Back and Next.
 */
export const ProjectedActions: Story = {
  name: "Projected actions",
  render: (args) => (
    <DecafCrudWizard {...args} {...pickWizardData(ALL_FIELDS)}>
      <button type="button" className="rounded-lg border px-4 py-2 text-sm">
        Save draft
      </button>
      <button type="button" className="rounded-lg border px-4 py-2 text-sm">
        Preview
      </button>
    </DecafCrudWizard>
  ),
};

function pickWizardData(fields: WizardField[]): {
  node: IRgxNode;
  formGroup: RgxFormArray;
} {
  const { node, formGroup } = buildPages(fields);
  return { node, formGroup };
}

/**
 * @description Every gap preset on the wizard grids.
 */
export const Gaps: Story = {
  render: () => (
    <div className="flex flex-col gap-6">
      {(["default", "small", "medium", "large", "none"] as const).map((gap) => {
        const data = buildPages([...ACCOUNT_FIELDS, ...PROFILE_FIELDS]);
        return (
          <div key={gap}>
            <h4 className="mb-2 text-sm font-medium">{gap}</h4>
            <DecafCrudWizard
              node={data.node}
              formGroup={data.formGroup}
              pages={PAGE_DEFS.slice(0, 2)}
              gap={gap}
            />
          </div>
        );
      })}
    </div>
  ),
};

/**
 * @description Paginated wizard under the dark palette.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  render: () => {
    const data = buildPages(ALL_FIELDS);
    return (
      <div className="dcf-palette-dark rounded-md bg-gray-900 p-6">
        <DecafCrudWizard
          node={data.node}
          formGroup={data.formGroup}
          pages={PAGE_DEFS}
        />
      </div>
    );
  },
};

/**
 * @description Theme override replacing wizard slots.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: {
    theme: {
      host: `${crudWizardTheme.host} custom-wizard`,
    } as KeyValue,
  },
  render: (args) => defaultWizard(args),
};
