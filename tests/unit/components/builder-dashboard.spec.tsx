/**
 * @module tests/unit/components/builder-dashboard.spec
 * @description Contract spec of the GridStack-powered `DecafBuilderDashboard`.
 * @summary Covers the React port of the for-angular `builder-dashboard.component.spec.ts`:
 * palette rendering and click-to-add, the duplicates policy, the live settings panel, save and
 * delete submit events, per-tile delete confirmation, document restore with the tag whitelist,
 * the view surface with the floating edit button, the whole-dashboard delete confirmation and
 * the theme contract slots.
 */
import React from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  waitFor,
} from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { I18nLoader, RgxComponentRegistry } from "../../../src/lib";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import { registerBuilderComponents } from "../../../src/builders/register-builders";
import {
  DecafBuilderDashboard,
  type DecafBuilderDashboardHandle,
} from "../../../src/builders/dashboard/DecafBuilderDashboard";
import type {
  DashDocument,
  DashPaletteEntry,
} from "../../../src/builders/dashboard/builder-dashboard.types";
import type { DashboardCatalog } from "../../../src/builders/dashboard/dashboard-catalog";
import {
  builderDashboardTheme,
  DASHBOARD_CELL_HEIGHTS,
  DASHBOARD_GAP_MARGINS,
} from "../../../src/builders/dashboard/theme";
import enCatalog from "../../../src/lib/i18n/data/en.json";

const originalCache = I18nLoader.cache;

const CARD_ENTRY = {
  tag: "ngx-decaf-card",
  name: "Card",
  label: "Card",
  defaultSize: { cols: 2, rows: 1 },
  ctor: function Card() {
    return null;
  },
} as unknown as DashPaletteEntry;

const SECOND_ENTRY = {
  tag: "ngx-decaf-empty-state",
  name: "Empty state",
  label: "Empty state",
  defaultSize: { cols: 2, rows: 2 },
  ctor: function EmptyState() {
    return null;
  },
} as unknown as DashPaletteEntry;

function makeCatalog(entries: DashPaletteEntry[] = [CARD_ENTRY, SECOND_ENTRY]): DashboardCatalog {
  return {
    palette: () => entries,
    isRegistered: (tag: string) => entries.some((entry) => entry.tag === tag),
    resolve: (tag: string) => entries.find((entry) => entry.tag === tag),
  };
}

const SAVED_DOCUMENT: DashDocument = {
  name: "saved",
  cols: 6,
  rows: 2,
  placements: [
    { id: "a", tag: "ngx-decaf-card", labelKey: "Card", col: 1, row: 1, cols: 2, rows: 1, config: {} },
    { id: "b", tag: "ngx-decaf-ghost", labelKey: "Ghost", col: 3, row: 1, cols: 2, rows: 1, config: {} },
  ],
};

function text(container: HTMLElement): string {
  return container.textContent ?? "";
}

function gridItems(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(".grid-stack-item"));
}

function paletteButton(container: HTMLElement, label: string): HTMLButtonElement {
  const button = Array.from(container.querySelectorAll<HTMLButtonElement>("aside button")).find(
    (candidate) => candidate.textContent?.includes(label)
  );
  if (!button) throw new Error(`missing palette button ${label}`);
  return button;
}

function gridEl(container: HTMLElement): HTMLElement & { gridstack?: any } {
  const element = container.querySelector<HTMLElement>(".grid-stack");
  if (!element) throw new Error("missing grid element");
  return element as HTMLElement & { gridstack?: any };
}

async function waitForGrid(container: HTMLElement): Promise<void> {
  await waitFor(() => expect(gridEl(container).gridstack).toBeTruthy());
}

function fakeNode(handler?: (...args: unknown[]) => unknown) {
  const emit = jest.fn();
  const setInput = jest.fn();
  const node = {
    tag: "ngx-decaf-builder-dashboard",
    props: {},
    emit,
    setInput,
    handlers: {
      get: (key: string) => (key === "SubmitEvent" ? handler : undefined),
    },
    events: { get: () => undefined },
    subscribe: () => () => undefined,
    getSnapshot: () => ({}),
    session: { nodes: [], destroyed: false },
  };
  return { node: node as never, emit, setInput };
}

describe("DecafBuilderDashboard", () => {
  beforeAll(() => {
    RgxComponentRegistry.clear();
    registerDefaultComponents();
    registerBuilderComponents();
  });

  beforeEach(() => {
    I18nLoader.cache = {
      ...originalCache,
      en: JSON.parse(JSON.stringify(enCatalog)),
    };
  });

  afterEach(() => {
    cleanup();
    I18nLoader.cache = originalCache;
  });

  it("renders the editor shell with every theme slot and the palette entries", async () => {
    const { container } = render(
      <DecafBuilderDashboard catalog={makeCatalog()} uid="dash-shell" />
    );
    await waitForGrid(container);
    const root = container.querySelector("section") as HTMLElement;
    expect(root).toBeTruthy();
    for (const token of builderDashboardTheme.root.split(/\s+/)) {
      expect(root.classList.contains(token)).toBe(true);
    }
    const missing: string[] = [];
    for (const slot of [
      builderDashboardTheme.editor,
      builderDashboardTheme.palette,
      builderDashboardTheme.paletteHeading,
      builderDashboardTheme.paletteIcon,
      builderDashboardTheme.paletteItems,
      builderDashboardTheme.paletteDrag,
      builderDashboardTheme.paletteItem,
      builderDashboardTheme.paletteToggle,
      builderDashboardTheme.configSummary,
      builderDashboardTheme.configSummaryItem,
      builderDashboardTheme.workspace,
      builderDashboardTheme.canvasWrap,
      builderDashboardTheme.canvas,
      builderDashboardTheme.actions,
      builderDashboardTheme.closeButton,
    ]) {
      const tokens = slot.split(/\s+/).filter(Boolean);
      const host = Array.from(container.querySelectorAll<HTMLElement>("*")).find((element) =>
        tokens.every((token) => element.classList.contains(token))
      );
      missing.push(...(host ? [] : [slot]));
    }
    expect(missing).toEqual([]);
    expect(text(container)).toContain("Components");
    expect(text(container)).toContain("Card");
    expect(text(container)).toContain("Empty state");
    expect(text(container)).toContain("Columns: 4");
    expect(text(container)).toContain("Gap: Small");
    expect(text(container)).toContain("Save Dashboard");
    expect(gridEl(container).classList.contains("dcf-builder-dashboard-show-grid")).toBe(true);
  });

  it("renders the empty-palette text when the catalog has no entries", () => {
    const { container } = render(
      <DecafBuilderDashboard catalog={makeCatalog([])} uid="dash-empty" />
    );
    expect(text(container)).toContain("No dashboard components registered.");
  });

  it("click-to-add inserts one decorated tile, compacts and disables the palette entry", async () => {
    const onColsChange = jest.fn();
    const { container } = render(
      <DecafBuilderDashboard catalog={makeCatalog()} uid="dash-add" onColsChange={onColsChange} />
    );
    await waitForGrid(container);
    const button = paletteButton(container, "Card");
    await act(async () => {
      fireEvent.click(button);
    });
    await waitFor(() => expect(gridItems(container)).toHaveLength(1));
    const item = gridItems(container)[0];
    expect(item.querySelector(".dcf-builder-dashboard-tile")).toBeTruthy();
    expect(item.querySelector(".dcf-builder-dashboard-tile-label")?.textContent).toBe("Card");
    expect(item.querySelector(".dcf-builder-dashboard-tile-delete")).toBeTruthy();
    expect(item.querySelector(".ui-resizable-se .dcf-builder-dashboard-resize-icon")).toBeTruthy();
    expect(paletteButton(container, "Card").disabled).toBe(true);
    const node = (item as HTMLElement & { gridstackNode?: { w?: number; h?: number; x?: number; y?: number } })
      .gridstackNode;
    expect([node?.x, node?.y, node?.w, node?.h]).toEqual([0, 0, 1, 1]);
    expect(onColsChange).not.toHaveBeenCalled();
    expect(item.querySelector(".dcf-builder-dashboard-tile")?.textContent).toContain("Card");
  });

  it("keeps the palette entry enabled once duplicates are allowed", async () => {
    const onAllowDuplicatesChange = jest.fn();
    const { container } = render(
      <DecafBuilderDashboard
        catalog={makeCatalog()}
        uid="dash-dup"
        onAllowDuplicatesChange={onAllowDuplicatesChange}
      />
    );
    await waitForGrid(container);
    await act(async () => {
      fireEvent.click(paletteButton(container, "Card"));
    });
    await waitFor(() => expect(paletteButton(container, "Card").disabled).toBe(true));
    const toggle = container.querySelector<HTMLButtonElement>(
      ".dcf-builder-dashboard-palette-toggle"
    ) as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(toggle);
    });
    expect(text(container)).toContain("Allow duplicates");
    const boxes = Array.from(container.querySelectorAll<HTMLInputElement>('aside input[type="checkbox"]'));
    expect(boxes).toHaveLength(2);
    await act(async () => {
      fireEvent.click(boxes[0]);
    });
    expect(onAllowDuplicatesChange).toHaveBeenCalledWith(true);
    expect(text(container)).toContain("Allow duplicates: Yes");
    await act(async () => {
      fireEvent.click(toggle);
    });
    await waitFor(() => expect(paletteButton(container, "Card").disabled).toBe(false));
    await act(async () => {
      fireEvent.click(paletteButton(container, "Card"));
    });
    await waitFor(() => expect(gridItems(container)).toHaveLength(2));
  });

  it("applies settings through the imperative handle and updates the summary strip", async () => {
    const onGapChange = jest.fn();
    const onColsChange = jest.fn();
    const onDensityChange = jest.fn();
    const onLayoutChange = jest.fn();
    const onShowGridChange = jest.fn();
    const ref = React.createRef<DecafBuilderDashboardHandle>();
    const { container } = render(
      <DecafBuilderDashboard
        ref={ref}
        catalog={makeCatalog()}
        uid="dash-settings"
        onGapChange={onGapChange}
        onColsChange={onColsChange}
        onDensityChange={onDensityChange}
        onLayoutChange={onLayoutChange}
        onShowGridChange={onShowGridChange}
      />
    );
    await waitForGrid(container);
    const grid = gridEl(container).gridstack;
    await act(async () => {
      ref.current!.handleGapChange({ value: "large" });
      ref.current!.handleColsChange({ value: 6 });
      ref.current!.handleDensityChange({ value: "compact" });
      ref.current!.handleLayoutChange({ value: "compact" });
      ref.current!.handleShowGridChange({ value: false });
      ref.current!.handleDuplicatesChange({ value: true });
    });
    expect(onGapChange).toHaveBeenCalledWith("large");
    expect(onColsChange).toHaveBeenCalledWith(6);
    expect(onDensityChange).toHaveBeenCalledWith("compact");
    expect(onLayoutChange).toHaveBeenCalledWith("compact");
    expect(onShowGridChange).toHaveBeenCalledWith(false);
    expect(grid.opts.margin).toBe(DASHBOARD_GAP_MARGINS.large);
    expect(grid.getColumn()).toBe(6);
    expect(grid.getCellHeight()).toBe(DASHBOARD_CELL_HEIGHTS.compact);
    expect(text(container)).toContain("Columns: 6");
    expect(text(container)).toContain("Gap: Large");
    expect(text(container)).toContain("Density: Compact");
    expect(text(container)).toContain("Layout: Compact");
    expect(text(container)).toContain("Grid lines: No");
    expect(text(container)).toContain("Allow duplicates: Yes");
    expect(gridEl(container).classList.contains("dcf-builder-dashboard-show-grid")).toBe(false);
  });

  it("ignores invalid setting values", async () => {
    const onGapChange = jest.fn();
    const onColsChange = jest.fn();
    const ref = React.createRef<DecafBuilderDashboardHandle>();
    const { container } = render(
      <DecafBuilderDashboard
        ref={ref}
        catalog={makeCatalog()}
        uid="dash-invalid"
        onGapChange={onGapChange}
        onColsChange={onColsChange}
      />
    );
    await act(async () => {
      ref.current!.handleGapChange({ value: "huge" });
      ref.current!.handleColsChange({ value: 0 });
      ref.current!.handleColsChange({ value: 2.5 });
    });
    expect(onGapChange).not.toHaveBeenCalled();
    expect(onColsChange).not.toHaveBeenCalled();
    expect(text(container)).toContain("Gap: Small");
    expect(text(container)).toContain("Columns: 4");
  });

  it("saves the serialized composition and emits the standard submit payload", async () => {
    const handler = jest.fn();
    const { node, emit } = fakeNode(handler);
    const onSave = jest.fn();
    const ref = React.createRef<DecafBuilderDashboardHandle>();
    const { container } = render(
      <DecafBuilderDashboard
        ref={ref}
        node={node}
        operation={OperationKeys.UPDATE}
        catalog={makeCatalog()}
        uid="dash-save"
        onSave={onSave}
      />
    );
    await waitForGrid(container);
    await act(async () => {
      fireEvent.click(paletteButton(container, "Card"));
    });
    await waitFor(() => expect(gridItems(container)).toHaveLength(1));
    await act(async () => {
      ref.current!.handleSave();
    });
    const saved = onSave.mock.calls[0][0] as DashDocument;
    expect(saved.name).toBe("BuilderDashboarddash-save");
    expect(saved.cols).toBe(4);
    expect(saved.rows).toBe(1);
    expect(saved.placements).toHaveLength(1);
    expect(saved.placements[0]).toMatchObject({
      tag: "ngx-decaf-card",
      labelKey: "Card",
      col: 1,
      row: 1,
      cols: 1,
      rows: 1,
      config: {},
    });
    expect(saved.placements[0].id.startsWith("dash_dash-save_")).toBe(true);
    expect(emit).toHaveBeenCalledWith("saveEvent", saved);
    expect(emit).toHaveBeenCalledWith(
      "submitEvent",
      expect.objectContaining({
        data: saved,
        component: "DecafBuilderDashboardComponent",
        name: "SubmitEvent",
        role: OperationKeys.UPDATE,
        handler,
      })
    );
  });

  it("confirms tile deletion before removing the tile", async () => {
    const confirmDelete = jest.fn(async () => false);
    const { container, rerender } = render(
      <DecafBuilderDashboard
        catalog={makeCatalog()}
        uid="dash-del"
        confirmDelete={confirmDelete}
      />
    );
    await waitForGrid(container);
    await act(async () => {
      fireEvent.click(paletteButton(container, "Card"));
    });
    await waitFor(() => expect(gridItems(container)).toHaveLength(1));
    const deleteButton = container.querySelector<HTMLButtonElement>(
      ".dcf-builder-dashboard-tile-delete"
    ) as HTMLButtonElement;
    expect(deleteButton.getAttribute("aria-label")).toBe("Delete");
    await act(async () => {
      fireEvent.click(deleteButton);
    });
    expect(confirmDelete).toHaveBeenCalledWith(
      expect.objectContaining({ tag: "ngx-decaf-card", labelKey: "Card" })
    );
    expect(gridItems(container)).toHaveLength(1);
    confirmDelete.mockResolvedValueOnce(true);
    await act(async () => {
      fireEvent.click(deleteButton);
    });
    await waitFor(() => expect(gridItems(container)).toHaveLength(0));
    expect(paletteButton(container, "Card").disabled).toBe(false);
    rerender(
      <DecafBuilderDashboard
        catalog={makeCatalog()}
        uid="dash-del"
        confirmDelete={confirmDelete}
      />
    );
  });

  it("restores a saved document, applying cols and skipping unregistered tags", async () => {
    const onColsChange = jest.fn();
    const ref = React.createRef<DecafBuilderDashboardHandle>();
    const { container } = render(
      <DecafBuilderDashboard
        ref={ref}
        catalog={makeCatalog()}
        uid="dash-restore"
        document={SAVED_DOCUMENT}
        onColsChange={onColsChange}
      />
    );
    await waitFor(() => expect(gridItems(container)).toHaveLength(1));
    expect(onColsChange).toHaveBeenCalledWith(6);
    expect(text(container)).toContain("Columns: 6");
    const item = gridItems(container)[0];
    const node = (item as HTMLElement & { gridstackNode?: { id?: string; x?: number; y?: number; w?: number; h?: number } })
      .gridstackNode;
    expect(node).toMatchObject({ id: "a", x: 0, y: 0, w: 2, h: 1 });
    expect(ref.current!.getPlacements().map((placement) => placement.id)).toEqual(["a"]);
    expect(item.querySelector(".dcf-builder-dashboard-tile-label")?.textContent).toBe("Card");
  });

  it("renders the view surface through the renderer with the floating edit button", async () => {
    const onModeChange = jest.fn();
    const { container } = render(
      <DecafBuilderDashboard
        mode="view"
        catalog={makeCatalog()}
        uid="dash-view"
        document={SAVED_DOCUMENT}
        buttonEditPosition="top-left"
        onModeChange={onModeChange}
      />
    );
    expect(container.querySelector("aside")).toBeNull();
    const read = container.querySelector(".dcf-builder-dashboard-read");
    expect(read).toBeTruthy();
    await waitFor(() => expect(read?.querySelector(".dcf-card")).toBeTruthy());
    expect(read?.querySelector(".dcf-grid")).toBeTruthy();
    const editButton = container.querySelector<HTMLButtonElement>(
      ".dcf-builder-dashboard-edit-button"
    ) as HTMLButtonElement;
    expect(editButton).toBeTruthy();
    for (const token of builderDashboardTheme.editButtonPositions["top-left"].split(/\s+/)) {
      expect(editButton.classList.contains(token)).toBe(true);
    }
    expect(editButton.querySelector(".dcf-builder-dashboard-edit-button-label")?.textContent).toBe(
      "Edit Dashboard"
    );
    await act(async () => {
      fireEvent.click(editButton);
    });
    expect(onModeChange).toHaveBeenCalledWith("edit");
    await waitFor(() => expect(container.querySelector("aside")).toBeTruthy());

    cleanup();
    const fallback = render(
      <DecafBuilderDashboard
        mode="view"
        catalog={makeCatalog()}
        uid="dash-view-fallback"
        document={SAVED_DOCUMENT}
        buttonEditPosition={"nope" as never}
      />
    );
    const fallbackButton = fallback.container.querySelector<HTMLButtonElement>(
      ".dcf-builder-dashboard-edit-button"
    ) as HTMLButtonElement;
    for (const token of builderDashboardTheme.editButtonPositions["bottom-right"].split(/\s+/)) {
      expect(fallbackButton.classList.contains(token)).toBe(true);
    }
  });

  it("closes back to view mode without saving", async () => {
    const onSave = jest.fn();
    const onModeChange = jest.fn();
    const { container } = render(
      <DecafBuilderDashboard
        catalog={makeCatalog()}
        uid="dash-close"
        onSave={onSave}
        onModeChange={onModeChange}
      />
    );
    const close = Array.from(container.querySelectorAll<HTMLButtonElement>("button")).find(
      (button) => button.textContent?.trim() === "Close"
    ) as HTMLButtonElement;
    expect(close).toBeTruthy();
    await act(async () => {
      fireEvent.click(close);
    });
    expect(onModeChange).toHaveBeenCalledWith("view");
    expect(onSave).not.toHaveBeenCalled();
    await waitFor(() => expect(container.querySelector("aside")).toBeNull());
    expect(container.querySelector(".dcf-builder-dashboard-read")).toBeTruthy();
  });

  it("renders the whole-dashboard delete confirmation and emits the delete flow", async () => {
    const handler = jest.fn();
    const { node, emit } = fakeNode(handler);
    const onDeleted = jest.fn();
    const onListenEvent = jest.fn();
    const backSpy = jest
      .spyOn(window.history, "back")
      .mockImplementation(() => undefined);
    const model = { id: "dash-model" };
    const { container } = render(
      <DecafBuilderDashboard
        node={node}
        operation={OperationKeys.DELETE}
        catalog={makeCatalog()}
        uid="dash-delete"
        model={model}
        onDeleted={onDeleted}
        onListenEvent={onListenEvent}
      />
    );
    expect(container.querySelector(".dcf-builder-dashboard-delete")).toBeTruthy();
    expect(text(container)).toContain("Remove component");
    expect(text(container)).toContain("Are you sure you want to remove this component?");
    const buttons = Array.from(container.querySelectorAll<HTMLButtonElement>("button"));
    const cancel = buttons.find((button) => button.textContent?.trim() === "Cancel") as HTMLButtonElement;
    const confirm = Array.from(container.querySelectorAll<HTMLButtonElement>(".dcf-builder-dashboard-confirm-actions button"))
      .find((button) => button.textContent?.trim() === "Delete") as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(cancel);
    });
    expect(onListenEvent).toHaveBeenCalledWith(
      expect.objectContaining({ name: "cancel", component: "DecafBuilderDashboardComponent" })
    );
    expect(backSpy).toHaveBeenCalled();
    backSpy.mockRestore();
    await act(async () => {
      fireEvent.click(confirm);
    });
    expect(onDeleted).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledWith("deletedEvent");
    expect(emit).toHaveBeenCalledWith(
      "submitEvent",
      expect.objectContaining({
        data: model,
        name: "SubmitEvent",
        role: OperationKeys.DELETE,
        handler,
      })
    );
  });

  it("renders a consumer theme override", () => {
    const { container } = render(
      <DecafBuilderDashboard
        catalog={makeCatalog()}
        uid="dash-theme"
        theme={{ root: "theme-probe-root", palette: "theme-probe-palette" }}
      />
    );
    expect(container.querySelector("section")?.classList.contains("theme-probe-root")).toBe(true);
    expect(container.querySelector("aside")?.classList.contains("theme-probe-palette")).toBe(true);
  });

  it("stops rendering the palette after leaving edit mode and restores tiles on re-entry", async () => {
    const { container, rerender } = render(
      <DecafBuilderDashboard catalog={makeCatalog()} uid="dash-toggle" mode="edit" />
    );
    await waitForGrid(container);
    await act(async () => {
      fireEvent.click(paletteButton(container, "Card"));
    });
    await waitFor(() => expect(gridItems(container)).toHaveLength(1));
    rerender(<DecafBuilderDashboard catalog={makeCatalog()} uid="dash-toggle" mode="view" />);
    await waitFor(() => expect(container.querySelector("aside")).toBeNull());
    rerender(<DecafBuilderDashboard catalog={makeCatalog()} uid="dash-toggle" mode="edit" />);
    await waitFor(() => expect(gridItems(container)).toHaveLength(1));
    expect(container.querySelector(".dcf-builder-dashboard-tile-label")?.textContent).toBe("Card");
  });
});
