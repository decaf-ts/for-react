/**
 * @module lib/components/editable-table/theme
 * @description Theme, column definitions and event contracts for the editable table component.
 * @summary Holds the template class slots consumed by {@link DecafEditableTable}, extending
 * {@link ITableTheme} with slots for editable cells, row removal and the add-row action, plus
 * the component's column configuration and output event interfaces. Class strings are copied
 * byte for byte from the for-angular `editable-table/theme.ts` at the pinned reference commit.
 */
import type { ITableTheme } from "../table/theme.js";

/**
 * @description Supported input types for editable table columns.
 * @summary Native HTML input types and the Ionic value aliases accepted by the cell inputs.
 * @typeDef EditableTableColumnType
 * @memberOf module:lib/components/editable-table/theme
 */
export type EditableTableColumnType =
  | "text"
  | "number"
  | "email"
  | "password"
  | "tel"
  | "url"
  | "search"
  | "date"
  | "time"
  | "datetime-local"
  | "month"
  | "week"
  | "checkbox"
  | "radio"
  | "select"
  | "textarea";

/**
 * @description Column definition consumed by {@link DecafEditableTable}.
 * @summary Declares the property key, translated header/cell label key, input type, and optional
 * cell input constraints for one editable column.
 * @interface IEditableTableColumn
 * @memberOf module:lib/components/editable-table/theme
 */
export interface IEditableTableColumn {
  /** @description Property name read from and written to each row record. */
  readonly key: string;
  /** @description Translation key for the column header and cell accessible label; defaults to `${locale}.${key}.label` when omitted. */
  readonly labelKey?: string;
  /** @description Native HTML input type rendered in each cell (defaults to `'text'`). */
  readonly type?: EditableTableColumnType;
  /** @description Optional placeholder translation key forwarded to cell inputs. */
  readonly placeholder?: string;
  /** @description Overrides the component-level `required` flag for this column's inputs. */
  readonly required?: boolean;
  /** @description Marks inputs in this column read-only. */
  readonly readonly?: boolean;
  /** @description Disables inputs in this column. */
  readonly disabled?: boolean;
  /** @description Minimum value attribute forwarded to numeric/date cell inputs. */
  readonly min?: string;
  /** @description Maximum value attribute forwarded to numeric/date cell inputs. */
  readonly max?: string;
  /** @description Step attribute forwarded to numeric cell inputs. */
  readonly step?: number;
  /** @description Extra CSS classes appended to the column's cell input. */
  readonly className?: string;
}

/**
 * @description Event payload emitted when an editable cell value changes.
 * @summary Carries the target row index, column metadata, raw string value, coerced value, and
 * updated row snapshot.
 * @interface IEditableTableCellEditEvent
 * @memberOf module:lib/components/editable-table/theme
 */
export interface IEditableTableCellEditEvent {
  /** @description Zero-based index of the edited row. */
  readonly rowIndex: number;
  /** @description Column definition of the edited cell. */
  readonly column: IEditableTableColumn;
  /** @description Raw string emitted by the cell input control. */
  readonly rawValue: string;
  /** @description Coerced value written into the row (`number` for numeric columns, string otherwise). */
  readonly value: string | number;
  /** @description Updated row object after applying the cell edit. */
  readonly row: Record<string, unknown>;
}

/**
 * @description Event payload emitted when a row is added to or removed from the editable table.
 * @summary Carries the affected row index, the row record itself, and the updated rows array.
 * @interface IEditableTableRowEvent
 * @memberOf module:lib/components/editable-table/theme
 */
export interface IEditableTableRowEvent {
  /** @description Zero-based index of the added or removed row. */
  readonly rowIndex: number;
  /** @description Row object that was added or removed. */
  readonly row: Record<string, unknown>;
  /** @description Full rows array after the mutation. */
  readonly rows: Record<string, unknown>[];
}

/**
 * @description Class map describing the visual contract of the editable table component.
 * @summary Extends {@link ITableTheme} with slots for the inline-editable table rows, cells,
 * cell input hosts, row removal action, add-row footer container, and screen-reader utility.
 * @property {string} headerRow - Classes applied to the header `<tr>`.
 * @property {string} headerCell - Classes applied to each data `<th>`.
 * @property {string} headerActionCell - Classes applied to the trailing remove-action `<th>`.
 * @property {string} bodyRow - Classes applied to each body `<tr>`.
 * @property {string} bodyCell - Classes applied to each editable `<td>`.
 * @property {string} cellInput - Classes applied to each cell input inside a cell.
 * @property {string} actionCell - Classes applied to the trailing remove-action `<td>`.
 * @property {string} removeIcon - Classes applied to the row remove icon button.
 * @property {string} addRowContainer - Wrapper classes around the "add row" button below the table.
 * @property {string} srOnly - Visually hidden screen-reader utility class.
 * @interface IEditableTableTheme
 * @memberOf module:lib/components/editable-table/theme
 */
export interface IEditableTableTheme extends ITableTheme {
  readonly headerRow: string;
  readonly headerCell: string;
  readonly headerActionCell: string;
  readonly bodyRow: string;
  readonly bodyCell: string;
  readonly cellInput: string;
  readonly actionCell: string;
  readonly removeIcon: string;
  readonly addRowContainer: string;
  readonly srOnly: string;
}

/**
 * @description Theme of the editable table component.
 * @summary Holds the table slots (with the overridden `tableContainer` and `table` values)
 * extended with the exact classes used for inline-editable cells, borders, paddings,
 * dark-mode surfaces, and add/remove actions.
 * @const editableTableTheme
 * @type {IEditableTableTheme}
 * @memberOf module:lib/components/editable-table/theme
 */
export const editableTableTheme = {
  gridActions: "dcf-grid-actions",
  filterContainer: "dcf-select-filter-container",
  filterSelect: "dcf-filter-select",
  tableContainer: "dcf-table-container overflow-x-auto",
  table: "dcf-table w-full text-sm",
  colActions: "dcf-col-actions",
  emptyState: "dcf-empty",
  pagination: "dcf-table-pagination",
  headerRow:
    "border-b border-gray-200 text-left text-gray-500 dark:border-gray-700 dark:text-gray-400",
  headerCell: "px-2 py-2 font-medium whitespace-nowrap",
  headerActionCell: "px-2 py-2",
  bodyRow: "border-b border-gray-200 dark:border-gray-700",
  bodyCell: "px-2 py-1.5",
  cellInput: "block w-32",
  actionCell: "px-2 py-1.5 whitespace-nowrap",
  removeIcon: "dcf-touch-target-hit",
  addRowContainer: "mt-4",
  srOnly: "sr-only",
} as const satisfies IEditableTableTheme;
