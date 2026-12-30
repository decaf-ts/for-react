/**
 * @module tests/integration/cron-demo.spec
 * @description Proves the migrated cron demo page end to end: `demo/pages/CronPage.tsx`
 * renders the React `DecafCronBuilder` and `DecafCronSelectorField`, the builder output
 * follows an applied preset, and the selector output follows a builder change.
 */
import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { CronPage } from "../../demo/pages/CronPage";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import type { KeyValue } from "../../src/lib/engine/types";
import en from "../../src/lib/i18n/data/en.json";

const originalCache = I18nLoader.cache;

const CRON_DEMO_TRANSLATIONS = {
  title: "Cron",
  intro: "Author cron schedules with the visual builder and the form-bound field.",
  options_label: "Options",
  describe_label: "Describe",
  disabled_label: "Disabled",
  hide_daily: "Hide daily",
  hide_interval: "Hide interval",
  hide_weekly: "Hide weekly",
  selector_label: "Selector",
  builder_label: "Builder",
  note: "Cron demo note",
};

function panel(name: string): HTMLElement {
  return screen.getByRole("region", { name });
}

function outputs(container: HTMLElement): string[] {
  return Array.from(container.querySelectorAll("output")).map(
    (element) => element.textContent?.trim() ?? ""
  );
}

describe("Cron demo page — end to end", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        ...(JSON.parse(JSON.stringify(en)) as KeyValue),
        cron: CRON_DEMO_TRANSLATIONS,
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  async function renderPage(): Promise<HTMLElement> {
    const { container } = render(<CronPage />);
    await waitFor(() =>
      expect(
        container.querySelectorAll('[role="group"] .dcf-cron-builder-presets')
      ).toHaveLength(2)
    );
    return container;
  }

  it("renders the migrated cron demo page with the builder and selector field", async () => {
    const container = await renderPage();

    expect(panel("Selector")).not.toBeNull();
    expect(panel("Builder")).not.toBeNull();
    expect(container.querySelector('[data-show-selector="true"]')).not.toBeNull();
    expect(container.querySelectorAll('[role="group"]')).toHaveLength(2);
    expect(outputs(container)).toEqual(["0 9 * * *", "0 9 * * *"]);
  });

  it("updates the builder output when a preset is applied", async () => {
    const container = await renderPage();
    const builder = panel("Builder");

    fireEvent.change(within(builder).getByLabelText("Step value in minutes"), {
      target: { value: "15" },
    });

    await waitFor(() => expect(outputs(container)[1]).toBe("*/15 * * * *"));
  });

  it("updates the selector field value through the cron builder", async () => {
    const container = await renderPage();
    const selector = panel("Selector");
    const hourInput = selector.querySelector<HTMLInputElement>(
      'input[id^="cron-builder-hour-"]'
    );
    if (!hourInput) throw new Error("selector cron hour input not found");

    fireEvent.change(hourInput, { target: { value: "8" } });

    await waitFor(() => expect(outputs(container)[0]).toBe("0 8 * * *"));
  });
});
