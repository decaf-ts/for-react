/**
 * @module lib/components/layout
 * @description Responsive row orchestrator for layout children.
 * @summary Exposes {@link DecafLayout}, which groups engine node children or legacy
 * `childrenDefinitions` by their configured row, resolves the grid/flex width of each cell and
 * renders the rows through {@link DecafGrid} or a plain row block and the cells through
 * {@link DecafCol}.
 */
import React from "react";
import { UIKeys } from "@decaf-ts/ui-decorators";
import type { UIMediaBreakPointsType } from "@decaf-ts/ui-decorators";
import type { FieldDefinition } from "@decaf-ts/ui-decorators";
import { useTranslate } from "../../services/RgxContext.js";
import { useRgxBase } from "../../hooks/useRgxBase.js";
import { ReactEngineKeys } from "../../engine/constants.js";
import { getRgxRenderingEngine } from "../../engine/RgxRenderingEngine.js";
import type { IRgxNode } from "../../engine/interfaces.js";
import type { ControlFieldProps, KeyValue } from "../../engine/types.js";
import { RgxNodeView } from "../../engine/RgxNodeView.js";
import {
  isDefinitionVisibilityHidden,
  mergeTheme,
  resolveDefinitionVisibility,
  type IDefinitionVisibility,
  type ThemeOverride,
} from "../../utils/helpers.js";
import { DecafCard } from "../card/DecafCard.js";
import { DecafCol } from "./col/DecafCol.js";
import { DecafGrid } from "./grid/DecafGrid.js";
import type { LayoutGridGap } from "../../shared/types.js";
import type { ILayoutTheme } from "./theme.js";
import { layoutTheme } from "./theme.js";
import { resolveFlexWidth, resolveGridWidth } from "./layout.helpers.js";

/**
 * @description Public props accepted by {@link DecafLayout}.
 * @summary Keeps the for-angular layout input names, defaults and unions; projected content
 * becomes `children`, the engine node handle is passed through `node` and the React 19 `ref`
 * prop attaches to the root section.
 * @memberOf module:for-react
 */
export interface DecafLayoutProps {
  /** @description Consumer theme override merged one level deep over {@link layoutTheme}. */
  theme?: ThemeOverride<ILayoutTheme>;
  /** @description Gap preset or custom value applied to the row grids; default `collapse`. */
  gap?: LayoutGridGap | string;
  /** @description Whether rows render through {@link DecafGrid}; default `true`. */
  grid?: boolean;
  /** @description Whether children use flex-based width calculation; default `false`. */
  flexMode?: boolean;
  /** @description Maximum number of columns considered in the row denominator; default `6`. */
  maxColsLength?: number;
  /** @description Wraps each cell content in a `dcf-list-item` element; default `false`. */
  wrapItems?: boolean;
  /** @description Declared rows: a count, or an array of titles/row objects; default `1`. */
  rows?: number | Array<string | KeyValue>;
  /** @description Declared column count; boolean counts as one column; default `1`. */
  cols?: boolean | number | string[];
  /** @description Whether the grid host carries `dcf-grid-bordered`; default `false`. */
  borders?: boolean;
  /** @description Whether the grid host carries `dcf-grid-match`; default `false`. */
  match?: boolean;
  /** @description Breakpoint forwarded to the columns; default `medium`. */
  breakpoint?: UIMediaBreakPointsType | string;
  /** @description Additional classes handed to the row grid host. */
  className?: string;
  /** @description Whether the root follows the active dark palette; default `true`. */
  enableDarkMode?: boolean;
  /** @description Optional locale identifier. */
  locale?: string;
  /** @description Optional generated unique id. */
  uid?: string;
  /** @description Active CRUD operation forwarded to legacy definitions. */
  operation?: string;
  /** @description Renders hidden definitions visually hidden instead of omitting them. */
  includeHidden?: boolean;
  /** @description Parent form forwarded to legacy definitions. */
  parentForm?: unknown;
  /** @description Legacy child definitions rendered through the engine. */
  childrenDefinitions?: KeyValue[];
  /** @description Legacy form provider accepted for compatibility until R13. */
  formProvider?: unknown;
  /** @description Card body padding used when wrapping a `ngx-decaf-crud-form`; default `default`. */
  cardBody?: "default" | "small" | "blank";
  /** @description Card shadow mode for a wrapped crud form; `shadow` maps to `default`; default `clear`. */
  cardType?: "clear" | "shadow";
  /** @description React 19 ref attached to the root section. */
  ref?: React.Ref<HTMLElement>;
  /** @description Raw projected content; never distributed into rows. */
  children?: React.ReactNode;
  /** @description Engine node handle; when present its children supply the rows and cells. */
  node?: IRgxNode;
  /** @description Hidden flag passed by {@link RgxNodeView} for a hidden engine node. */
  hidden?: boolean;
}

interface ILayoutEntry {
  key: string;
  props: KeyValue;
  visibility?: IDefinitionVisibility;
  definition?: KeyValue;
  node?: IRgxNode;
}

interface ILayoutCell {
  key: string;
  width: string;
  hidden: boolean;
  definition?: KeyValue;
  node?: IRgxNode;
}

interface IBuiltRow {
  title: string;
  cols: ILayoutCell[];
}

function normalizeRows(rows: number | Array<string | KeyValue> | undefined): KeyValue[] {
  if (typeof rows === "number") {
    return Array.from({ length: rows }, () => ({ title: "" }));
  }
  if (Array.isArray(rows)) {
    return rows.map((row) =>
      typeof row === "string" ? { title: row } : (row as KeyValue)
    );
  }
  return [{ title: "" }];
}

function declaredColsLength(cols: boolean | number | string[] | undefined): number {
  if (typeof cols === "boolean") return 1;
  if (typeof cols === "number") return Math.max(1, Number(cols));
  return Array.isArray(cols) && cols.length ? cols.length : 1;
}

function childRow(props: KeyValue, lastRow = 1): number {
  if (props["row"] == null && props["order"] === UIKeys.LAST) return lastRow;
  const row = Number(props["row"] ?? 1);
  return Number.isFinite(row) && row > 0 ? row : 1;
}

function growFlexRows(
  rowDefs: KeyValue[],
  entries: ILayoutEntry[],
  flexMode: boolean
): KeyValue[] {
  if (!flexMode || rowDefs.length !== 1) return rowDefs;
  const maxRow = entries.reduce((max, entry) => {
    const props = entry.props;
    return props["row"] == null && props["order"] === UIKeys.LAST
      ? max
      : Math.max(max, childRow(props));
  }, rowDefs.length);
  return [
    ...rowDefs,
    ...Array.from({ length: maxRow - rowDefs.length }, () => ({ title: "" })),
  ];
}

function buildLayoutRows(
  entries: ILayoutEntry[],
  rows: number | Array<string | KeyValue> | undefined,
  cols: boolean | number | string[] | undefined,
  options: { flexMode: boolean; maxColsLength: number }
): IBuiltRow[] {
  const rowDefs = growFlexRows(normalizeRows(rows), entries, options.flexMode);
  const colsLength = declaredColsLength(cols);
  const maxColsLength = options.maxColsLength;
  return rowDefs
    .map((row, rowIndex) => {
      const maxRow = rowDefs.length;
      const rowEntries = entries.filter(
        (entry) => Math.min(childRow(entry.props, maxRow), maxRow) === rowIndex + 1
      );
      const normalized = rowEntries.map((entry) => ({
        entry,
        col: (entry.props["col"] ?? colsLength) as number | string,
      }));
      let denominator: number | string = Math.min(normalized.length, maxColsLength);
      if (denominator !== colsLength) {
        denominator = colsLength;
        if (options.flexMode) {
          denominator = normalized.reduce<number | string>((total, item) => {
            const weight =
              typeof item.col === "number"
                ? item.col
                : rowDefs.length > 1
                  ? 1
                  : item.col === "full"
                    ? 0
                    : item.col;
            return (total as number) + (weight as number);
          }, 0);
        }
      }
      const title = typeof row["title"] === "string" ? row["title"] : `${row["title"] ?? ""}`;
      return {
        title,
        cols: normalized.map(({ entry, col }) => ({
          key: entry.key,
          width: options.flexMode
            ? resolveFlexWidth(col, denominator, rowIndex, maxColsLength)
            : resolveGridWidth(col, denominator),
          hidden: entry.visibility
            ? Boolean(entry.visibility.shouldRenderHidden)
            : isDefinitionVisibilityHidden(entry.props),
          definition: entry.definition,
          node: entry.node,
        })),
      };
    })
    .filter((row) => row.cols.length > 0);
}

/**
 * @description Responsive row orchestrator for engine nodes and legacy definitions.
 * @summary Resolves rows from `node.children` (each cell rendered through {@link RgxNodeView})
 * or, when no node is present, from `childrenDefinitions` filtered with
 * {@link resolveDefinitionVisibility} and rendered through the engine. Row titles translate
 * through `useTranslate` and follow language changes; `rows`/`cols`/`flexMode`/`maxColsLength`
 * follow the upstream grid/flex width contract. The root is a `section` carrying the dark
 * palette class when the active scheme is dark and `enableDarkMode` is true.
 * @param {DecafLayoutProps} props - Layout rows, widths, legacy compatibility, theme and content props.
 * @returns {React.ReactElement} The rendered layout section.
 * @memberOf module:for-react
 * @example
 * ```tsx
 * <DecafLayout rows={2} cols={2} gap="small">
 *   <DecafGrid />
 * </DecafLayout>
 * ```
 */
export function DecafLayout({
  theme,
  gap = "collapse",
  grid = true,
  flexMode = false,
  maxColsLength = 6,
  wrapItems = false,
  rows = 1,
  cols = 1,
  borders = false,
  match = false,
  breakpoint = "medium",
  className = "",
  enableDarkMode = true,
  locale,
  operation,
  includeHidden = false,
  parentForm,
  childrenDefinitions,
  formProvider,
  cardBody = "default",
  cardType = "clear",
  ref,
  children,
  node,
  hidden,
}: DecafLayoutProps): React.ReactElement {
  const translate = useTranslate();
  const { isDarkMode } = useRgxBase({ enableDarkMode, locale, operation });
  const resolvedTheme = mergeTheme<ILayoutTheme>(layoutTheme, theme);

  let entries: ILayoutEntry[];
  if (node) {
    entries = node.children.map((child, index) => ({
      key: child.id ?? `node-${index}`,
      props: (child.props as KeyValue) ?? {},
      node: child,
    }));
  } else {
    const definitions = childrenDefinitions ?? [];
    const visible = definitions
      .map((child, index) => ({
        index,
        child,
        visibility: resolveDefinitionVisibility(child, {
          inheritedHidden: false,
          inheritedIncludeHidden: includeHidden,
          operation,
        }),
      }))
      .filter(({ visibility }) => !visibility.shouldSkip)
      .map(({ index, child, visibility }) => {
        if (!visibility.shouldRenderHidden && !visibility.includeHidden) {
          return { index, child, visibility };
        }
        const props = (child["props"] ?? {}) as KeyValue;
        const needsHidden =
          visibility.shouldRenderHidden && !isDefinitionVisibilityHidden(props);
        const needsInclude = visibility.includeHidden && props["includeHidden"] !== true;
        if (!needsHidden && !needsInclude) return { index, child, visibility };
        return {
          index,
          visibility,
          child: {
            ...child,
            props: {
              ...props,
              ...(visibility.shouldRenderHidden ? { visibility: { hidden: true } } : {}),
              ...(visibility.includeHidden ? { includeHidden: true } : {}),
            },
          },
        };
      });
    entries = visible.map(({ index, child, visibility }) => ({
      key: `definition-${index}`,
      props: (child["props"] as KeyValue) ?? {},
      visibility,
      definition: child,
    }));
  }

  const builtRows = buildLayoutRows(entries, rows, cols, {
    flexMode,
    maxColsLength,
  });
  const rowClassName = [className, flexMode && resolvedTheme.flexMode]
    .filter(Boolean)
    .join(" ");
  const resolvedBreakpoint = breakpoint || "medium";

  const renderCellContent = (cell: ILayoutCell): React.ReactNode => {
    if (cell.node) {
      return <RgxNodeView node={cell.node} />;
    }
    const definition = (cell.definition ?? {}) as KeyValue;
    const props = {
      ...((definition["props"] as KeyValue) ?? {}),
      ...(operation !== undefined ? { operation } : {}),
      ...(formProvider !== undefined ? { formProvider } : {}),
      ...(parentForm !== undefined && (definition["props"] as KeyValue | undefined)?.["parentForm"] === undefined
        ? { parentForm }
        : {}),
    };
    const forwarded = { ...definition, props };
    const rendered = getRgxRenderingEngine().renderFieldDefinition(
      forwarded as unknown as FieldDefinition<ControlFieldProps>
    );
    if (definition["tag"] === "ngx-decaf-crud-form") {
      return (
        <DecafCard
          size={cardBody}
          boxShadow={cardType === "shadow" ? "default" : "none"}
        >
          {rendered}
        </DecafCard>
      );
    }
    return rendered;
  };

  const rowContent = (row: IBuiltRow): React.ReactElement => (
    <>
      {row.title ? (
        <DecafCol
          width="full"
          breakpoint={resolvedBreakpoint}
          first
          className={resolvedTheme.title}
        >
          <h3>{translate(row.title)}</h3>
        </DecafCol>
      ) : null}
      {row.cols.map((cell, colIndex) => {
        const content = renderCellContent(cell);
        return (
          <DecafCol
            key={cell.key}
            width={cell.width}
            breakpoint={resolvedBreakpoint}
            first={colIndex === 0 && !row.title}
            hidden={cell.hidden}
          >
            {wrapItems ? <div className="dcf-list-item">{content}</div> : content}
          </DecafCol>
        );
      })}
    </>
  );

  return (
    <section
      ref={ref}
      hidden={hidden || undefined}
      className={isDarkMode ? ReactEngineKeys.DARK_PALETTE_CLASS : undefined}
    >
      {builtRows.map((row, rowIndex) =>
        grid ? (
          <DecafGrid
            key={`row-${rowIndex}`}
            gap={gap}
            match={match}
            bordered={borders}
            className={rowClassName}
          >
            {rowContent(row)}
          </DecafGrid>
        ) : (
          <div
            key={`row-${rowIndex}`}
            className={[resolvedTheme.row, flexMode && resolvedTheme.flexMode]
              .filter(Boolean)
              .join(" ")}
          >
            {rowContent(row)}
          </div>
        )
      )}
      {!node && !(childrenDefinitions && childrenDefinitions.length) ? children : null}
    </section>
  );
}
