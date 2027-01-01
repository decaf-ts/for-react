/**
 * @module tests/integration/dashboard-builder-demo.spec
 * @description End-to-end coverage of the dashboard-builder demo route model
 * (`demo/models/BuilderDashboardModel.ts`) rendered through the library renderer: the palette
 * composed from `@dashcomponent()` declarations, click-to-add tiles, save persistence through
 * `BuilderDashboardHandler` (localStorage `dashboard-builder:composition`), restore on route
 * entry in view mode, per-tile delete confirmation and the poisoned-tag whitelist.
 * @summary Mirrors the for-angular dashboard-builder model route end to end in jsdom.
 */
import React from "react";
import { fireEvent, render, waitFor, within } from "@testing-library/react";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { registerBuilderComponents } from "../../src/builders/register-builders";
import type { DashDocument } from "../../src/builders/dashboard/builder-dashboard.types";
import { BuilderDashboardHandler } from "../../demo/handlers/BuilderDashboardHandler";
import { BuilderDashboardModel } from "../../demo/models/BuilderDashboardModel";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

const STORAGE_KEY = BuilderDashboardHandler.STORAGE_KEY;
const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
  registerBuilderComponents();
});

beforeEach(() => {
  I18nLoader.enabled = true;
  I18nLoader.cache = {
    en: {
      ...(JSON.parse(JSON.stringify(en)) as Record<string, unknown>),
      ...(JSON.parse(JSON.stringify(enDemo)) as Record<string, unknown>),
      component: {
        ...((JSON.parse(JSON.stringify(en)) as { component?: Record<string, unknown> }).component ?? {}),
        ...((JSON.parse(JSON.stringify(enDemo)) as { component?: Record<string, unknown> }).component ?? {}),
      },
    },
  };
  BuilderDashboardHandler.builder = undefined;
  window.localStorage.clear();
});

afterAll(() => {
  I18nLoader.cache = originalCache;
  I18nLoader.enabled = originalEnabled;
});

function gridItems(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".grid-stack-item"));
}

function paletteButton(label: string): HTMLButtonElement {
  const button = Array.from(
    document.querySelectorAll<HTMLButtonElement>(".dcf-builder-dashboard-palette button")
  ).find((candidate) => candidate.textContent?.includes(label));
  if (!button) throw new Error(`missing palette button ${label}`);
  return button;
}

async function renderPage(): Promise<void> {
  render(<DecafRenderer model={new BuilderDashboardModel()} />);
  await waitFor(() =>
    expect(document.querySelector(".dcf-builder-dashboard")).not.toBeNull()
  );
}

describe("Dashboard builder demo route model — end to end", () => {
  it("composes from the palette, persists on save and switches to view mode", async () => {
    await renderPage();
    await waitFor(() =>
      expect(document.querySelector(".dcf-builder-dashboard-canvas")).not.toBeNull()
    );

    const paletteItems = document.querySelectorAll(
      ".dcf-builder-dashboard-palette-item"
    );
    expect(paletteItems).toHaveLength(2);
    expect(paletteButton("Card")).toBeTruthy();
    expect(paletteButton("Empty state")).toBeTruthy();

    fireEvent.click(paletteButton("Card"));
    await waitFor(() => expect(gridItems()).toHaveLength(1));

    fireEvent.click(
      Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(
        (button) => button.textContent?.includes("Save Dashboard")
      ) as HTMLButtonElement
    );

    await waitFor(() =>
      expect(document.querySelector(".dcf-builder-dashboard-palette")).toBeNull()
    );
    expect(document.querySelector(".dcf-builder-dashboard-read")).not.toBeNull();
    const stored = JSON.parse(
      window.localStorage.getItem(STORAGE_KEY) || "{}"
    ) as DashDocument;
    expect(stored.placements).toHaveLength(1);
    expect(stored.placements[0].tag).toBe("ngx-decaf-card");
    expect(stored.placements[0].cols).toBe(1);
    expect(stored.placements[0].rows).toBe(1);
  });

  it("restores a saved composition in view mode and filters poisoned tags on edit", async () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        name: "Dashboard",
        cols: 4,
        rows: 1,
        placements: [
          {
            id: "seeded",
            tag: "ngx-decaf-card",
            labelKey: "Card",
            col: 1,
            row: 1,
            cols: 2,
            rows: 1,
            config: {},
          },
          {
            id: "evil",
            tag: "evil-widget",
            labelKey: "Evil",
            col: 3,
            row: 1,
            cols: 1,
            rows: 1,
            config: {},
          },
        ],
      } satisfies DashDocument)
    );

    await renderPage();
    await waitFor(() =>
      expect(document.querySelector(".dcf-builder-dashboard-read")).not.toBeNull()
    );
    expect(document.querySelector(".dcf-builder-dashboard-palette")).toBeNull();
    expect(document.querySelector(".dcf-builder-dashboard-read")?.innerHTML).not.toContain(
      "evil-widget"
    );
    const editButton = document.querySelector<HTMLButtonElement>(
      ".dcf-builder-dashboard-edit-button"
    ) as HTMLButtonElement;
    expect(editButton).not.toBeNull();

    fireEvent.click(editButton);
    await waitFor(() =>
      expect(document.querySelector(".dcf-builder-dashboard-palette")).not.toBeNull()
    );
    await waitFor(() => expect(gridItems()).toHaveLength(1));
    expect(gridItems()[0].querySelector(".dcf-builder-dashboard-tile-label")?.textContent).toBe(
      "Card"
    );
  });

  it("removes a placed tile after the per-component delete confirmation", async () => {
    await renderPage();
    await waitFor(() =>
      expect(document.querySelector(".dcf-builder-dashboard-canvas")).not.toBeNull()
    );
    fireEvent.click(paletteButton("Card"));
    await waitFor(() => expect(gridItems()).toHaveLength(1));

    const deleteButton = document.querySelector<HTMLButtonElement>(
      ".dcf-builder-dashboard-tile-delete"
    ) as HTMLButtonElement;
    expect(deleteButton).not.toBeNull();
    fireEvent.click(deleteButton);

    await waitFor(() =>
      expect(document.querySelector(".dcf-modal-confirm-body")).not.toBeNull()
    );
    const body = document.querySelector(".dcf-modal-confirm-body") as HTMLElement;
    expect(body.textContent).toContain(
      "Are you sure you want to remove this component?"
    );
    const confirm = within(body).getAllByRole("button")[1];
    fireEvent.click(confirm);

    await waitFor(() => expect(gridItems()).toHaveLength(0));
  });
});
