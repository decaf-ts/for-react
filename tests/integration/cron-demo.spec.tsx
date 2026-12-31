/**
 * @module tests/integration/cron-demo.spec
 * @description End-to-end coverage of the cron selector demo route model
 * (`demo/models/CronSelectorPageModel.ts`) rendered through the library renderer: the title,
 * the cron builder and the current-cron line, and the builder `changeEvent` mirrored into the
 * line. Mirrors the for-angular cron selector model route.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { RgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";
import { registerCronComponents } from "../../src/cron";
import { CronCurrentLine } from "../../demo/components/CronCurrentLine";
import { CronSelectorPageModel } from "../../demo/models/CronSelectorPageModel";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
  registerCronComponents();
  RgxRenderingEngine.registerComponent("app-cron-current", CronCurrentLine, {
    kind: "display",
  });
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

afterAll(() => {
  I18nLoader.cache = originalCache;
  I18nLoader.enabled = originalEnabled;
});

function renderPage(): HTMLElement {
  const { container } = render(<DecafRenderer model={new CronSelectorPageModel()} />);
  return container;
}

function currentLine(): string {
  const line = Array.from(document.querySelectorAll("p")).find((element) =>
    (element.textContent ?? "").includes("Current cron")
  );
  return line?.textContent?.trim() ?? "";
}

describe("Cron selector demo route model — end to end", () => {
  it("renders the title, the builder and the current cron line", () => {
    renderPage();

    expect(screen.getByText("Cron Selector")).toBeDefined();
    expect(
      document.querySelectorAll('[role="group"] .dcf-cron-builder-presets')
    ).toHaveLength(1);
    expect(currentLine().replace(/\s+/g, " ")).toBe("Current cron: 0 9 * * *");
  });

  it("updates the current cron line when a raw field changes", async () => {
    renderPage();
    const minute = document.querySelector<HTMLInputElement>(
      'input[id^="cron-builder-minute-"]'
    );
    if (!minute) throw new Error("raw minute input not found");

    fireEvent.change(minute, { target: { value: "5" } });

    await waitFor(() =>
      expect(currentLine().replace(/\s+/g, " ")).toBe("Current cron: 5 9 * * *")
    );
  });

  it("updates the current cron line when a preset is applied", async () => {
    renderPage();

    fireEvent.change(screen.getByLabelText("Step value in minutes"), {
      target: { value: "15" },
    });

    await waitFor(() =>
      expect(currentLine().replace(/\s+/g, " ")).toBe("Current cron: */15 * * * *")
    );
  });
});
