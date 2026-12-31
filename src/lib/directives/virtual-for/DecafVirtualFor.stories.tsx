/**
 * @module stories/virtual-for
 * @description Storybook stories for `DecafVirtualFor` in the CSF3 meta pattern.
 * @summary Covers the long list with Controls (estimate, overscan, count), a short list, an
 * empty list, filtering without a scroll jump, scrolling to a key through the handle, an
 * explicit scroller override and dark mode.
 */
import React, { useMemo, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  DecafVirtualFor,
  type DecafVirtualForHandle,
} from "./DecafVirtualFor.js";

interface IVirtualStoryRow {
  readonly id: string;
  readonly label: string;
  readonly height: number;
}

interface IVirtualForStoryArgs {
  estimate: number;
  overscan: number;
  count: number;
}

const ROW_HEIGHTS = [32, 44, 56, 68];

function makeRows(count: number): IVirtualStoryRow[] {
  return Array.from({ length: count }, (_value, index) => ({
    id: `item-${index}`,
    label: `Row ${index + 1}`,
    height: ROW_HEIGHTS[index % ROW_HEIGHTS.length],
  }));
}

const SCROLLER =
  "h-72 w-full overflow-y-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900";
const ROW =
  "flex items-center gap-3 border-b border-gray-100 px-3 text-sm text-gray-700 dark:border-gray-800 dark:text-gray-200";
const BUTTON =
  "cursor-pointer rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200";

const meta = {
  title: "Layout/Virtual For",
  component: VirtualList,
  parameters: { layout: "padded" },
  args: { estimate: 48, overscan: 160, count: 500 },
  argTypes: {
    estimate: { control: { type: "number", min: 16, max: 200, step: 4 } },
    overscan: { control: { type: "number", min: 0, max: 1200, step: 40 } },
    count: { control: { type: "number", min: 0, max: 5000, step: 50 } },
  },
} satisfies Meta<typeof VirtualList>;

export default meta;
type Story = StoryObj<typeof meta>;

function VirtualList({ estimate, overscan, count }: IVirtualForStoryArgs) {
  const rows = useMemo(() => makeRows(count), [count]);
  return (
    <div className={SCROLLER} data-testid="virtual-scroller">
      <DecafVirtualFor
        items={rows}
        keyOf={(row) => row.id}
        estimate={estimate}
        overscan={overscan}
      >
        {(row) => (
          <div
            className={ROW}
            style={{ height: row.item.height }}
            data-story-row={row.item.id}
          >
            <span className="truncate">{row.item.label}</span>
            <span className="ml-auto text-xs text-gray-400">
              {row.item.height} px
            </span>
          </div>
        )}
      </DecafVirtualFor>
    </div>
  );
}

/** @description Long list of variable-height rows driven by Controls. */
export const Default: Story = {};

/** @description Short list renders every row with no windowing. */
export const ShortList: Story = {
  name: "Short list",
  args: { count: 3 },
};

/** @description Empty list draws no rows and keeps the scroller usable. */
export const Empty: Story = {
  args: { count: 0 },
  render: () => (
    <div className={SCROLLER} data-testid="virtual-scroller">
      <DecafVirtualFor items={[]} keyOf={(row: IVirtualStoryRow) => row.id}>
        {(row) => <div className={ROW}>{row.item.label}</div>}
      </DecafVirtualFor>
      <p className="p-4 text-sm text-gray-500 dark:text-gray-400">
        No rows to show.
      </p>
    </div>
  ),
};

/** @description Filtering keeps the scroll position and reuses rendered rows by key. */
export const Filter: Story = {
  render: (args) => <FilteredList args={args} />,
};

function FilteredList({ args }: { args: IVirtualForStoryArgs }) {
  const all = useMemo(() => makeRows(400), []);
  const [term, setTerm] = useState("");
  const rows = useMemo(() => {
    const needle = term.trim().toLowerCase();
    return needle
      ? all.filter((row) => row.label.toLowerCase().includes(needle))
      : all;
  }, [all, term]);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <input
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
          placeholder="Filter rows"
          value={term}
          onChange={(event) => setTerm(event.target.value)}
        />
        <span className="text-sm text-gray-500">{rows.length} rows</span>
      </div>
      <div className={SCROLLER} data-testid="virtual-scroller">
        <DecafVirtualFor
          items={rows}
          keyOf={(row) => row.id}
          estimate={args.estimate}
          overscan={args.overscan}
        >
          {(row) => (
            <div
              className={ROW}
              style={{ height: row.item.height }}
              data-story-row={row.item.id}
            >
              <span className="truncate">{row.item.label}</span>
            </div>
          )}
        </DecafVirtualFor>
      </div>
    </div>
  );
}

/** @description `scrollTo` by key through the exposed handle. */
export const ScrollToKey: Story = {
  name: "Scroll to key",
  render: (args) => <ScrollToTarget args={args} />,
};

function ScrollToTarget({ args }: { args: IVirtualForStoryArgs }) {
  const rows = useMemo(() => makeRows(500), []);
  const listRef = useRef<DecafVirtualForHandle>(null);
  const [target, setTarget] = useState("item-300");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <input
          className="rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
        />
        <button
          type="button"
          className={BUTTON}
          onClick={() => listRef.current?.scrollTo(target)}
        >
          Scroll to key
        </button>
      </div>
      <div className={SCROLLER} data-testid="virtual-scroller">
        <DecafVirtualFor
          ref={listRef}
          items={rows}
          keyOf={(row) => row.id}
          estimate={args.estimate}
          overscan={args.overscan}
        >
          {(row) => (
            <div
              className={ROW}
              style={{ height: row.item.height }}
              data-story-row={row.item.id}
            >
              <span className="truncate">{row.item.label}</span>
            </div>
          )}
        </DecafVirtualFor>
      </div>
    </div>
  );
}

/** @description Explicit scroller override over a nearer scrollable container. */
export const CustomScroller: Story = {
  name: "Custom scroller",
  render: (args) => <CustomScrollerList args={args} />,
};

function CustomScrollerList({ args }: { args: IVirtualForStoryArgs }) {
  const rows = useMemo(() => makeRows(200), []);
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  return (
    <div className="flex flex-col gap-3">
      <div
        ref={setScroller}
        className={SCROLLER}
        data-testid="virtual-scroller"
      >
        <div className="h-48 overflow-y-auto">
          <DecafVirtualFor
            items={rows}
            keyOf={(row) => row.id}
            estimate={args.estimate}
            overscan={args.overscan}
            scroller={scroller}
          >
            {(row) => (
              <div
                className={ROW}
                style={{ height: row.item.height }}
                data-story-row={row.item.id}
              >
                <span className="truncate">{row.item.label}</span>
              </div>
            )}
          </DecafVirtualFor>
        </div>
      </div>
    </div>
  );
}

/** @description Dark palette rendering. */
export const DarkMode: Story = {
  name: "Dark mode",
  decorators: [
    (Story) => (
      <div className="dcf-palette-dark rounded-md bg-gray-900 p-6">
        <Story />
      </div>
    ),
  ],
};
