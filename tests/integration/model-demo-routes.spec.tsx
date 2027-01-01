/**
 * @module tests/integration/model-demo-routes.spec
 * @description End-to-end coverage of the scrum, kanban and storyboard demo model routes
 * (`demo/models/ScrumPageModel.ts`, `KanbanPageModel.ts`, `StoryboardPageModel.ts`) rendered
 * through the library renderer: the pages are composed from the library Decaf components (framed
 * sections, outline button, searchbar, checkbox, radio, badge, storyboard tutorial) and the
 * handlers drive their state. Mirrors the for-angular model routes.
 */
import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { registerKanbanComponents } from "../../src/kanban";
import { registerScrumComponents } from "../../src/scrum";
import { registerStoryboardComponents } from "../../src/storyboard";
import { ScrumPageModel } from "../../demo/models/ScrumPageModel";
import { KanbanPageModel } from "../../demo/models/KanbanPageModel";
import { StoryboardPageModel } from "../../demo/models/StoryboardPageModel";
import { StoryboardDemo } from "../../demo/components/StoryboardDemo";
import { RgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";
import { storyboardTutorialService } from "../../src/storyboard";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
  registerScrumComponents();
  registerKanbanComponents();
  registerStoryboardComponents();
  RgxRenderingEngine.registerComponent(
    "app-storyboard-demo",
    StoryboardDemo,
    { kind: "display" }
  );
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
});

afterEach(() => {
  if (storyboardTutorialService.status === "running") {
    storyboardTutorialService.abort();
  }
});

afterAll(() => {
  I18nLoader.cache = originalCache;
  I18nLoader.enabled = originalEnabled;
});

function pageBadge(): string {
  return (
    document.querySelector("span.rounded-full")?.textContent?.trim() ?? ""
  );
}

describe("model demo routes — end to end", () => {
  it("renders the scrum route with framed sections and the outline reset button", async () => {
    const { container } = render(<DecafRenderer model={new ScrumPageModel()} />);
    await waitFor(() =>
      expect(container.querySelector(".dcf-scrum-backlog")).not.toBeNull()
    );

    const reset = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Reset"]'
    );
    expect(reset).not.toBeNull();
    expect(reset?.className).toContain("border-primary-500");
    expect(reset?.className).toContain("text-primary-500");
    expect(container.querySelectorAll("section[data-testid='section']").length).toBeGreaterThanOrEqual(4);
    expect(container.querySelectorAll(".dcf-scrum-backlog [data-kanban-task-id]")).toHaveLength(4);
    expect(container.querySelectorAll(".dcf-scrum-sprint-board [data-kanban-task-id]")).toHaveLength(4);
    expect(
      container.querySelector(".dcf-searchbar-shell input")
    ).not.toBeNull();
    expect(container.querySelectorAll('input[type="checkbox"]')).toHaveLength(3);
    expect(container.querySelector('[aria-label="Backlog tasks"]')).not.toBeNull();
    expect(container.querySelector('[aria-label="Sprint board tasks"]')).not.toBeNull();
    expect(pageBadge()).toBe("No scrum event yet.");

    const readOnly = container.querySelector<HTMLInputElement>(
      'input[type="checkbox"][name="readOnly"]'
    ) as HTMLInputElement;
    fireEvent.click(readOnly);
    await waitFor(() => expect(pageBadge()).toBe("readOnly: true"));
    expect(container.querySelectorAll(".dcf-kanban-card__handle")).toHaveLength(0);

    fireEvent.click(reset as HTMLButtonElement);
    await waitFor(() => expect(pageBadge()).toBe("Scrum demo reset."));
    expect(
      (container.querySelector('input[type="checkbox"][name="readOnly"]') as HTMLInputElement)
        .checked
    ).toBe(false);
    expect(container.querySelectorAll(".dcf-kanban-card__handle")).toHaveLength(8);
  });

  it("keeps the scrum read-only state consistent across SPA re-entry", async () => {
    const first = render(<DecafRenderer model={new ScrumPageModel()} />);
    await waitFor(() =>
      expect(first.container.querySelector(".dcf-scrum-backlog")).not.toBeNull()
    );
    const readOnly = first.container.querySelector<HTMLInputElement>(
      'input[type="checkbox"][name="readOnly"]'
    ) as HTMLInputElement;
    fireEvent.click(readOnly);
    await waitFor(() => expect(pageBadge()).toBe("readOnly: true"));
    expect(first.container.querySelectorAll(".dcf-kanban-card__handle")).toHaveLength(0);
    first.unmount();

    const second = render(<DecafRenderer model={new ScrumPageModel()} />);
    await waitFor(() =>
      expect(second.container.querySelector(".dcf-scrum-backlog")).not.toBeNull()
    );
    const remountedReadOnly = second.container.querySelector<HTMLInputElement>(
      'input[type="checkbox"][name="readOnly"]'
    ) as HTMLInputElement;
    expect(remountedReadOnly.checked).toBe(true);
    expect(pageBadge()).toBe("readOnly: true");
    expect(second.container.querySelectorAll(".dcf-kanban-card__handle")).toHaveLength(0);
  });

  it("renders the kanban route with the state radio, searchbar and reset control", async () => {
    const { container } = render(<DecafRenderer model={new KanbanPageModel()} />);
    await waitFor(() =>
      expect(container.querySelector(".dcf-kanban")).not.toBeNull()
    );
    expect(pageBadge()).toBe("Read-only Off");
    expect(container.querySelectorAll("[data-kanban-task-id]")).toHaveLength(7);
    expect(container.querySelectorAll('input[type="radio"]')).toHaveLength(3);

    const readOption = Array.from(
      container.querySelectorAll('input[type="radio"]')
    ).find((input) => (input as HTMLInputElement).value === "read") as HTMLInputElement;
    fireEvent.click(readOption);
    await waitFor(() => expect(pageBadge()).toBe("Read-only On"));
    expect(container.querySelectorAll(".dcf-kanban-card__handle")).toHaveLength(0);

    const reset = container.querySelector<HTMLButtonElement>(
      'button[aria-label="Reset board"]'
    );
    expect(reset).not.toBeNull();
    fireEvent.click(reset as HTMLButtonElement);
    await waitFor(() => expect(pageBadge()).toBe("Read-only Off"));
    expect(container.querySelectorAll(".dcf-kanban-card__handle")).toHaveLength(7);
  });

  it("renders the storyboard route and drives the tutorial from the host buttons", async () => {
    const { container } = render(
      <DecafRenderer model={new StoryboardPageModel()} />
    );
    await waitFor(() =>
      expect(container.querySelector(".dcf-storyboard-tutorial")).not.toBeNull()
    );
    const status = (): string =>
      container
        .querySelector('[data-testid="storyboard-status"]')
        ?.textContent?.trim() ?? "";
    expect(status()).toBe("Idle");
    const start = container.querySelector<HTMLButtonElement>(
      ".dcf-storyboard-model-start"
    );
    const next = container.querySelector<HTMLButtonElement>(
      ".dcf-storyboard-model-next"
    );
    expect(start?.disabled).toBe(false);
    expect(next?.disabled).toBe(true);

    fireEvent.click(start as HTMLButtonElement);
    await waitFor(() => expect(status()).toBe("Running"));
    expect(next?.disabled).toBe(false);
    expect(
      container.querySelector('[data-testid="storyboard-active-step"]')
        ?.textContent
    ).toBe("Welcome to the feature page");

    fireEvent.click(next as HTMLButtonElement);
    await waitFor(() =>
      expect(
        container.querySelector('[data-testid="storyboard-active-step"]')
          ?.textContent
      ).toBe("Type your name")
    );
    const abort = container.querySelector<HTMLButtonElement>(
      ".dcf-storyboard-model-abort"
    );
    fireEvent.click(abort as HTMLButtonElement);
    await waitFor(() => expect(status()).toBe("Aborted"));
  });
});
