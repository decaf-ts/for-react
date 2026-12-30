/**
 * @module stories/filter
 * @description Storybook stories for DecafFilter in the CSF3 meta pattern.
 * @summary Covers the args-driven default canvas bound to a model with indexes, the states
 * gallery (single-filter and sort-disabled variants), the without-model edge case, dark mode
 * and the theme override.
 */
import React from "react";
import "./filter.css";
import "../searchbar/searchbar.css";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { index, pk } from "@decaf-ts/core";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { DecafFilter } from "./DecafFilter.js";

/**
 * @description Story model whose indexes feed the builder and sort select.
 * @class StoryFilterModel
 * @extends {Model}
 */
@model()
class StoryFilterModel extends Model {
  @pk({ type: String })
  @required()
  uuid!: string;

  @index()
  @required()
  name!: string;

  @index()
  @required()
  email!: string;

  @index()
  @required()
  contact!: string;

  constructor(args: ModelArg<StoryFilterModel> = {}) {
    super(args);
  }
}

const meta = {
  title: "Lists/Filter",
  component: DecafFilter,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    model: new StoryFilterModel({}),
    multiple: true,
    disableSort: false,
    onFilter: fn(),
    onSearch: fn(),
  },
  argTypes: {
    multiple: {
      control: "boolean",
      description: "Allow more than one committed filter",
    },
    conditions: {
      control: "object",
      description: "Comparison conditions offered at step 2",
    },
    sortOptions: {
      control: "object",
      description:
        "Extra caller-provided sort entries merged with the model's indexes",
    },
    disableSort: {
      control: "boolean",
      description: "Hide the sort select and direction toggle",
    },
  },
} satisfies Meta<typeof DecafFilter>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default canvas driven by Controls.
 */
export const Default: Story = {};

/**
 * @description Gallery covering the state surface: the single-filter variant and the
 * sort-disabled variant side by side.
 */
export const States: Story = {
  name: "States",
  render: () => (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
          multiple=false (single committed filter)
        </p>
        <DecafFilter model={new StoryFilterModel({})} multiple={false} />
      </div>
      <div>
        <p className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">
          disableSort=true (sort select and direction toggle hidden)
        </p>
        <DecafFilter model={new StoryFilterModel({})} disableSort />
      </div>
    </div>
  ),
};

/**
 * @description Edge case: no bound model — no indexes resolve, so only the embedded
 * searchbar renders while the builder wrapper carries `dcf-hidden`.
 */
export const WithoutModel: Story = {
  name: "Without model",
  render: () => (
    <DecafFilter disableSort={false} onFilter={fn()} onSearch={fn()} />
  ),
};

/**
 * @description Dark mode gallery under the dark palette: the default builder and the
 * sort-disabled variant.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () => document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return <Story />;
    },
  ],
  render: () => (
    <div className="space-y-6">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          default builder
        </h4>
        <DecafFilter model={new StoryFilterModel({})} />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          disableSort=true
        </h4>
        <DecafFilter model={new StoryFilterModel({})} disableSort />
      </div>
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { filterBox: "dcf-filter custom-filter" } },
};
