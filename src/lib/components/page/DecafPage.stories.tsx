/**
 * @module stories/page
 * @description Storybook stories for DecafPage in the CSF3 meta pattern.
 * @summary Covers the default list renderer, an explicit table override, the fullscreen mode,
 * the create operation routed through the same renderer contract, route list-view props
 * forwarding and the theme override.
 */
import React from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uilistmodel, uilistprop, uimodel } from "@decaf-ts/ui-decorators";
import { RgxComponentRegistry } from "../../engine/ComponentRegistry.js";
import { DecafCrudForm } from "../crud-form/DecafCrudForm.js";
import { DecafList } from "../list/DecafList.js";
import { DecafPage } from "./DecafPage.js";
import "./page.css";

RgxComponentRegistry.registerStrict("ngx-decaf-list", DecafList, {
  override: true,
  kind: "display",
});
RgxComponentRegistry.registerStrict("ngx-decaf-crud-form", DecafCrudForm, {
  override: true,
  kind: "display",
});

/**
 * @description Story model decorated with a list and a CRUD form tag.
 * @extends {Model}
 */
@uilistmodel("ngx-decaf-list-item")
@uimodel("ngx-decaf-crud-form")
@model()
class StoryPageModel extends Model {
  /** @description Numeric primary key. */
  @pk({ type: Number })
  @uilistprop("uid")
  id!: number;

  /** @description Required display name. */
  @required()
  @uilistprop("title")
  name!: string;

  /** @description Short description. */
  @uilistprop("description")
  description!: string;

  /**
   * @param {ModelArg<StoryPageModel>} [args={}] - Initial field values.
   */
  constructor(args: ModelArg<StoryPageModel> = {}) {
    super(args);
  }
}

const meta = {
  title: "Structure/Page",
  component: DecafPage,
  parameters: { layout: "fullscreen" },
  decorators: [
    (Story) => (
      <div style={{ height: "100vh", width: "100%" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    theme: undefined,
    className: "",
    locale: "category",
    route: "/categories",
    modelName: StoryPageModel.name,
    operation: "",
    views: undefined,
    props: {},
    title: "category.title",
    translatable: false,
    fullscreen: false,
    size: "expand",
    card: "default",
    onSizeChange: undefined,
    onListen: undefined,
  },
  argTypes: {
    fullscreen: { control: "boolean", description: "Viewport-height container" },
    size: {
      control: "select",
      options: ["xsmall", "small", "large", "xlarge", "expand"],
      description: "Container width preset",
    },
    card: {
      control: "select",
      options: ["blank", "small", "default", "medium", "large"],
      description: "Card size preset",
    },
  },
} satisfies Meta<typeof DecafPage>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default agnostic page with its route-driven list view.
 */
export const Default: Story = {};

/**
 * @description Smaller page surface with an explicit list tag override and table props.
 */
export const ExplicitListComponent: Story = {
  name: "Explicit list component",
  args: {
    views: {
      list: { tag: "ngx-decaf-list", props: { createButton: false } },
    },
    fullscreen: false,
    size: "small",
  },
};

/**
 * @description Fullscreen mode: the container fills the viewport height, the card still wraps
 * the content and the card title is hidden.
 */
export const Fullscreen: Story = {
  args: {
    fullscreen: true,
    size: "expand",
    className: "dcf-flex dcf-flex-middle",
  },
};

/**
 * @description Create operation routed through the same renderer contract.
 */
export const CreateOperation: Story = {
  name: "Create operation",
  args: {
    modelName: StoryPageModel.name,
    route: "/Demos/categories",
    operation: OperationKeys.CREATE,
    title: "category.title",
  },
};

/**
 * @description Route list-view props reach the rendered list through the renderer props.
 */
export const PropsForwarding: Story = {
  name: "Props forwarding",
  args: {
    route: "/Demos/categories",
    views: { list: { props: { searchbarPlaceholder: "Filter categories…" } } },
  },
};

/**
 * @description Theme override demonstration replacing the root slot classes.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { root: "dcf-page min-h-full w-full custom-page" } },
};
