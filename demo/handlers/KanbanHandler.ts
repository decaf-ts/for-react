/**
 * @module app/handlers/KanbanHandler
 * @description Handler for the kanban model route: search filter, board state radio, status badge
 * and reset.
 * @summary Ported from `../for-angular/src/app/handlers/KanbanHandler.ts`. The React engine calls
 * handler members bound to the node handle (AD-004): the render hook captures the board, the
 * searchbar, the radio group and the badge by field name, the output methods update the captured
 * nodes through `setInput`, and the searchbar is cleared through the handle it exposes on
 * `node.api`.
 */
import { RgxEventHandler } from "../../src/lib";

/** @description Node handle surface the handler uses. */
interface IRgxNodeHandle {
  readonly name?: string;
  readonly props: Record<string, unknown>;
  readonly api: Readonly<Record<string, (...args: never[]) => unknown>>;
  setInput(key: string, value: unknown): void;
}

/** @description Badge texts of each state; no selection means the board is editable. */
const BADGE_LABELS: Record<string, string> = {
  read: "Read-only On",
  loading: "Loading",
  error: "Error",
};
const BADGE_DEFAULT = "Read-only Off";

/**
 * @description Applies the kanban toolbar to the board and resets it.
 * @class KanbanHandler
 * @extends {RgxEventHandler}
 * @memberOf module:app/handlers/KanbanHandler
 */
export class KanbanHandler extends RgxEventHandler {
  /** @description Board node captured by the render hook. */
  static board?: IRgxNodeHandle;
  /** @description Searchbar node captured by the render hook. */
  static searchbar?: IRgxNodeHandle;
  /** @description Radio group node captured by the render hook. */
  static radio?: IRgxNodeHandle;
  /** @description Badge node captured by the render hook. */
  static badge?: IRgxNodeHandle;
  /** @description Current search term. */
  static term = "";
  /** @description Selected state: `read`, `loading`, `error` or none. */
  static choice: string | undefined;
  /** @description Items the board had when it rendered, restored by {@link KanbanHandler.reset}. */
  private static initialItems: readonly unknown[] = [];

  /**
   * @description Writes the current term and state into the board and badge.
   * @return {void} Nothing when no board was captured yet.
   */
  static sync(): void {
    KanbanHandler.badge?.setInput(
      "content",
      BADGE_LABELS[KanbanHandler.choice ?? ""] ?? BADGE_DEFAULT
    );
    const board = KanbanHandler.board;
    if (!board) return;
    const term = KanbanHandler.term.trim().toLowerCase();
    board.setInput(
      "filter",
      term
        ? (task: { title: string }) => task.title.toLowerCase().includes(term)
        : null
    );
    board.setInput("readOnly", KanbanHandler.choice === "read");
    board.setInput("loading", KanbanHandler.choice === "loading");
    board.setInput("error", KanbanHandler.choice === "error" ? "error" : null);
  }

  /**
   * @description Restores the toolbar, the board state and the initial items.
   * @return {void}
   */
  static reset(): void {
    KanbanHandler.term = "";
    KanbanHandler.choice = undefined;
    KanbanHandler.board?.setInput("items", [...KanbanHandler.initialItems]);
    KanbanHandler.searchbar?.api["handleClear"]?.();
    KanbanHandler.radio?.setInput("value", null);
    KanbanHandler.sync();
  }

  /**
   * @description Captures a rendered control by its field name.
   * @param {unknown} component - Rendered node handle.
   * @param {unknown} name - Field property name.
   * @return {Promise<void>} Resolves after the capture.
   */
  override async render(component: unknown, name?: unknown): Promise<void> {
    const node = component as IRgxNodeHandle;
    switch (name) {
      case "main": {
        KanbanHandler.board = node;
        const items = node.props["items"];
        KanbanHandler.initialItems = Array.isArray(items)
          ? [...(items as unknown[])]
          : [];
        KanbanHandler.sync();
        break;
      }
      case "search":
        KanbanHandler.searchbar = node;
        KanbanHandler.term = "";
        break;
      case "filter":
        KanbanHandler.radio = node;
        KanbanHandler.choice = undefined;
        break;
      case "badge":
        KanbanHandler.badge = node;
        KanbanHandler.sync();
        break;
      default:
        break;
    }
  }

  /**
   * @description Handles `searchEvent` on the searchbar.
   * @param {unknown} _component - Emitting node handle.
   * @param {string | undefined} [value] - Emitted search term.
   * @return {void}
   */
  searchEvent(_component: unknown, value?: string): void {
    void _component;
    KanbanHandler.term = value ?? "";
    KanbanHandler.sync();
  }

  /**
   * @description Handles `changeEvent` on the board state radio.
   * @param {unknown} component - Emitting radio node handle.
   * @param {{ value?: unknown }} [detail] - Change event detail.
   * @return {void}
   */
  changeEvent(component: unknown, detail?: { value?: unknown }): void {
    const choice =
      typeof detail?.value === "string" ? detail.value : undefined;
    KanbanHandler.choice = choice;
    (component as IRgxNodeHandle).setInput("value", choice ?? null);
    KanbanHandler.sync();
  }

  /**
   * @description Resets the board when the reset button is clicked.
   * @param {unknown} _component - Component that emitted the click.
   * @param {unknown} _event - Original click event.
   * @param {unknown} prop - Property that owns the click.
   * @return {Promise<void>} Resolves after the reset.
   */
  override async handleClick(
    _component: unknown,
    _event: unknown,
    prop: unknown
  ): Promise<void> {
    if (prop === "reset") KanbanHandler.reset();
  }
}
