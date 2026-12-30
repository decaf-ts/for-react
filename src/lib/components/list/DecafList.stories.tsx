/**
 * @module stories/list
 * @description Storybook stories for DecafList in the CSF3 meta pattern.
 * @summary Covers both paging modes, the searchbar/refresher/create-button toggles, line
 * treatments, pagination truncation, the empty state, the list-only READ narrowing, the
 * projected-content branch, dark mode and the theme override. Stories drive the list with
 * preloaded `customSource` data so every canvas renders without a repository adapter; the
 * `@uilistmodel`/`@uilistprop` decorations on the story models supply the renderer tag and
 * mapper positions.
 */
import React from "react";
import "./list.css";
import "../pagination/pagination.css";
import "../searchbar/searchbar.css";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { pk } from "@decaf-ts/core";
import { OperationKeys, type CrudOperations } from "@decaf-ts/db-decorators";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uilistmodel, uilistprop, uimodel } from "@decaf-ts/ui-decorators";
import { RgxComponentRegistry } from "../../engine/ComponentRegistry.js";
import type { KeyValue } from "../../engine/types.js";
import { DecafListItem } from "../list-item/DecafListItem.js";
import { DecafList, type DecafListProps } from "./DecafList.js";

RgxComponentRegistry.registerStrict(
  "ngx-decaf-list-item",
  DecafListItem,
  { override: true, kind: "display" }
);

/**
 * @description Story model with the `@uilistmodel` tag and `@uilistprop` mapper positions.
 * @extends {Model}
 */
@uilistmodel("ngx-decaf-list-item")
@uimodel("ngx-decaf-crud-form")
@model()
class StoryCategoryModel extends Model {
  @pk({ type: Number })
  @uilistprop("uid")
  id!: number;

  @required()
  @uilistprop("title")
  name!: string;

  @uilistprop("description")
  description!: string;

  constructor(args: ModelArg<StoryCategoryModel> = {}) {
    super(args);
  }
}

/**
 * @description List-only story model: `@uilistmodel` without `@uimodel` narrows operations.
 * @extends {Model}
 */
@uilistmodel("ngx-decaf-list-item")
@model()
class StoryListOnlyModel extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<StoryListOnlyModel> = {}) {
    super(args);
  }
}

const RECORDS: KeyValue[] = Array.from({ length: 15 }, (_, i) => ({
  id: i + 1,
  name: `Category ${i + 1}`,
  description: `Description for category ${i + 1}`,
}));

const MAPPER = { uid: "id", title: "name", description: "description" };

const allOperations: CrudOperations[] = [
  OperationKeys.READ,
  OperationKeys.CREATE,
  OperationKeys.UPDATE,
  OperationKeys.DELETE,
];

const meta = {
  title: "Lists/List",
  component: DecafList,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    type: "infinite",
    locale: "component.list",
    model: new StoryCategoryModel({}),
    customSource: true,
    data: RECORDS,
    mapper: MAPPER,
    item: { tag: "ngx-decaf-list-item" },
    limit: 5,
    showSearchbar: true,
    showRefresher: true,
    showShortcutBadge: false,
    searchbarHeight: "",
    inset: false,
    lines: "full",
    loadMoreData: true,
    createButton: false,
    disablePaginationPages: false,
    truncatePaginationPages: true,
    operations: [OperationKeys.READ],
    onClick: fn(),
    onRefresh: fn(),
    onCreate: fn(),
    onListen: fn(),
  },
  argTypes: {
    type: {
      control: "select",
      options: ["infinite", "paginated"],
      description: "Loading mode: infinite appends pages, paginated replaces them",
    },
    lines: {
      control: "select",
      options: ["inset", "full", "none"],
      description: "Dividing lines style around the list items",
    },
    scrollPosition: {
      control: "select",
      options: ["bottom", "top"],
      description: "Position of the infinite scroll control",
    },
  },
} satisfies Meta<typeof DecafList>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default infinite list driven by Controls.
 */
export const Default: Story = {};

/**
 * @description List with the create button enabled and all CRUD operations granted.
 */
export const WithActions: Story = {
  name: "With actions",
  args: {
    createButton: true,
    operations: allOperations,
  },
};

/**
 * @description Infinite scrolling list.
 */
export const Infinite: Story = {
  name: "Infinite",
  args: {
    createButton: true,
    operations: allOperations,
  },
};

/**
 * @description Paginated list with the pager control.
 */
export const Paginated: Story = {
  name: "Paginated",
  args: {
    type: "paginated",
    createButton: true,
    operations: allOperations,
  },
};

/**
 * @description List without the searchbar.
 */
export const WithoutSearchbar: Story = {
  name: "Without searchbar",
  args: {
    showSearchbar: false,
  },
};

/**
 * @description List without the pull-to-refresh control.
 */
export const WithoutRefresher: Story = {
  name: "Without refresher",
  args: {
    showRefresher: false,
  },
};

/**
 * @description Inset list styling.
 */
export const InsetStyle: Story = {
  name: "Inset lines",
  args: {
    inset: true,
  },
};

/**
 * @description Paginated list without page truncation.
 */
export const PaginationWithoutTruncate: Story = {
  name: "Pagination without truncate",
  args: {
    type: "paginated",
    truncatePaginationPages: false,
  },
};

/**
 * @description Empty list state.
 */
export const Empty: Story = {
  name: "Empty",
  args: {
    type: "paginated",
    customSource: true,
    data: [],
  },
};

/**
 * @description List-only model: requesting CREATE still narrows operations to READ and hides
 * the create button.
 */
export const ListOnlyModelRead: Story = {
  name: "List-only model (READ only)",
  args: {
    type: "paginated",
    model: new StoryListOnlyModel(),
    customSource: true,
    data: [
      { id: 1, name: "Published record" },
      { id: 2, name: "Archived record" },
    ],
    operations: allOperations,
    createButton: true,
  },
};

/**
 * @description Projected-content branch: without an item tag the caller supplies the item
 * markup rendered inside the list.
 */
export const ProjectedContent: Story = {
  name: "Projected content",
  args: {
    item: { tag: "" },
    mapper: MAPPER,
    limit: 5,
  },
  render: (args: DecafListProps) => (
    <DecafList {...args}>
      {RECORDS.map((entry) => (
        <DecafListItem
          key={`projected-${entry["id"]}`}
          item={{
            uid: entry["id"],
            title: entry["name"],
            description: entry["description"],
          }}
          pk="id"
          operations={[OperationKeys.READ]}
        />
      ))}
    </DecafList>
  ),
};

/**
 * @description Dark mode list under the forced dark palette.
 */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (StoryComponent) => {
      React.useEffect(() => {
        document.documentElement.classList.add("dcf-palette-dark");
        return () =>
          document.documentElement.classList.remove("dcf-palette-dark");
      }, []);
      return <StoryComponent />;
    },
  ],
  args: {
    type: "paginated",
    limit: 5,
  },
};

/**
 * @description Consumer theme override replacing the base slot.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { base: "dcf-list-component custom-list" } },
};
