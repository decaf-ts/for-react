/**
 * @module stories/pagination
 * @description Storybook stories for DecafPagination in the CSF3 meta pattern.
 * @summary Covers the args-driven default canvas, the truncation positions gallery, the
 * states gallery (few pages, no truncation, nav-only), the bookmark (cursor) mode gallery,
 * dark mode and the theme override.
 */
import React from "react";
import "./pagination.css";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { fn } from "storybook/test";
import { DecafPagination } from "./DecafPagination.js";

const meta = {
  title: "Lists/Pagination",
  component: DecafPagination,
  parameters: { layout: "padded" },
  args: {
    theme: undefined,
    totalPages: 10,
    current: 1,
    truncatePages: true,
    disablePages: false,
    bookMarkPagination: false,
    nextBookmark: "",
    onClick: fn(),
  },
  argTypes: {
    totalPages: {
      control: "number",
      description: "Total number of pages available for navigation",
    },
    current: {
      control: "number",
      description: "Currently active page (advanced on every accepted navigation)",
    },
    truncatePages: {
      control: "boolean",
      description: "Show a truncated subset of pages with ellipses",
    },
    disablePages: {
      control: "boolean",
      description: "Nav-only mode: hide page numbers, show translated labels",
    },
    bookMarkPagination: {
      control: "boolean",
      description: "Bookmark (cursor) mode: page numbers hidden, forward navigation gated",
    },
    nextBookmark: {
      control: "text",
      description:
        "Cursor token gating bookmark navigation ('nil' hides previous, '' disables next)",
    },
  },
} satisfies Meta<typeof DecafPagination>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * @description Default canvas driven by Controls; clicking pages/next/previous emits
 * `onClick` and advances the rendered page.
 */
export const Default: Story = {};

/**
 * @description Gallery of the truncation positions: first page (leading ellipsis only),
 * middle page (both ellipses) and last page (trailing ellipsis only).
 */
export const Positions: Story = {
  name: "Truncation positions",
  render: () => (
    <div className="space-y-8">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          First page (leading ellipsis only)
        </h4>
        <DecafPagination totalPages={10} current={1} />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Middle page (both ellipses)
        </h4>
        <DecafPagination totalPages={10} current={5} />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Last page (trailing ellipsis only)
        </h4>
        <DecafPagination totalPages={10} current={10} />
      </div>
    </div>
  ),
};

/**
 * @description Gallery of the state surface: few pages, every page rendered without
 * ellipses, and the nav-only `disablePages` mode with translated labels.
 */
export const States: Story = {
  name: "States",
  render: () => (
    <div className="space-y-8">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Few pages (3, no truncation)
        </h4>
        <DecafPagination totalPages={3} />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          No truncation (every page rendered)
        </h4>
        <DecafPagination totalPages={8} truncatePages={false} />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Nav-only (disablePages, translated labels)
        </h4>
        <DecafPagination totalPages={10} disablePages />
      </div>
    </div>
  ),
};

/**
 * @description Gallery of the bookmark (cursor) mode: a non-`nil` cursor token gates forward
 * navigation on, while the `nil` cursor (nothing fetched yet) hides the previous control.
 */
export const Bookmarked: Story = {
  name: "Bookmark mode",
  render: () => (
    <div className="space-y-8">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Cursor token (next enabled, forward navigation gated)
        </h4>
        <DecafPagination
          totalPages={10}
          bookMarkPagination
          nextBookmark="bookmark-token"
        />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Nil cursor (no cursor fetched yet, previous hidden)
        </h4>
        <DecafPagination totalPages={10} bookMarkPagination nextBookmark="nil" />
      </div>
    </div>
  ),
};

/**
 * @description Dark mode gallery under the dark palette: truncated, every-page, nav-only
 * and bookmark modes.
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
    <div className="space-y-8">
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Truncated
        </h4>
        <DecafPagination totalPages={10} current={5} />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          No truncation
        </h4>
        <DecafPagination totalPages={8} truncatePages={false} />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Nav-only
        </h4>
        <DecafPagination totalPages={10} disablePages />
      </div>
      <div>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
          Bookmark mode
        </h4>
        <DecafPagination
          totalPages={10}
          bookMarkPagination
          nextBookmark="bookmark-token"
        />
      </div>
    </div>
  ),
};

/**
 * @description Theme override demonstration.
 */
export const ThemeOverride: Story = {
  name: "Theme override",
  args: { theme: { pagination: "dcf-pagination dcf-flex-center custom-pager" } },
};
