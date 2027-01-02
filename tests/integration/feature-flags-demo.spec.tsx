/**
 * @module tests/integration/feature-flags-demo.spec
 * @description End-to-end coverage of the feature-flags demo route model
 * (`demo/models/FeatureFlagsPageModel.ts`) rendered through the library renderer: the live
 * in-memory provider evaluation, class/field/stacked/composition gates, baseline hide vs render,
 * `@hideOn(DELETE)`, form participation and submit/reset actions. Mirrors the for-angular
 * feature-flags model route.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { FeatureFlagRuntime } from "@decaf-ts/integrations/feature-flags";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { FeatureFlagsHandler } from "../../demo/handlers/FeatureFlagsHandler";
import { FeatureFlagsPageModel } from "../../demo/models/FeatureFlagsPageModel";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
});

beforeEach(() => {
  FeatureFlagsHandler.resetStatics();
  FeatureFlagsHandler.session = undefined;
  FeatureFlagRuntime.reset();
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

function badge(marker: string): string {
  return document.querySelector(`.${marker}`)?.textContent?.trim() ?? "";
}

function checkbox(name: string): HTMLInputElement {
  const input = document.querySelector(`input[type="checkbox"][name="${name}"]`);
  expect(input).not.toBeNull();
  return input as HTMLInputElement;
}

async function renderPage(): Promise<void> {
  render(<DecafRenderer model={new FeatureFlagsPageModel()} />);
  await waitFor(() => expect(badge("dcf-ff-badge-class")).toContain("allowed"));
  await waitFor(() => expect(badge("dcf-ff-badge-eval")).toContain("enabled=9/9"));
}

function toggle(name: string, checked: boolean): void {
  const input = checkbox(name);
  if (input.checked !== checked) fireEvent.click(input);
}

describe("Feature flags demo route model — end to end", () => {
  it("renders live provider badges and all gates on by default", async () => {
    await renderPage();

    expect(badge("dcf-ff-badge-provider-active")).toBe("decaf-in-memory");
    expect(badge("dcf-ff-badge-provider-default")).toBe("decaf-environment");
    expect(badge("dcf-ff-badge-class")).toContain("allowed · fields: classField");
    expect(badge("dcf-ff-badge-field")).toContain(
      "fields: flagField, renderField, hideAliasField, alwaysField"
    );
    expect(badge("dcf-ff-badge-form-state")).toContain("controls: [flagRequired, alwaysField] · valid=true");
    expect(badge("dcf-ff-badge-form-submit")).toBe("Not submitted yet.");
    expect(badge("dcf-ff-badge-eval")).toContain("unknown=true/FLAG_NOT_FOUND");
    expect(badge("dcf-ff-badge-eval")).toContain("notReady=false/PROVIDER_NOT_READY");
    expect(checkbox("demoClass").checked).toBe(true);
    expect(checkbox("baselineDenied").checked).toBe(true);
    expect(checkbox("operationDelete").checked).toBe(false);
  });

  it("flips the class-level decision and each field gate through the provider", async () => {
    await renderPage();

    toggle("demoClass", false);
    await waitFor(() => expect(badge("dcf-ff-badge-class")).toContain("denied · fields: none"));
    toggle("demoClass", true);
    await waitFor(() => expect(badge("dcf-ff-badge-class")).toContain("allowed · fields: classField"));

    for (const [toggleName, field] of [
      ["demoField", "flagField"],
      ["demoRender", "renderField"],
      ["demoHideAlias", "hideAliasField"],
    ] as const) {
      toggle(toggleName, false);
      await waitFor(() => expect(badge("dcf-ff-badge-field")).not.toContain(field));
      expect(badge("dcf-ff-badge-field")).toContain("alwaysField");
      toggle(toggleName, true);
      await waitFor(() => expect(badge("dcf-ff-badge-field")).toContain(field));
    }
  });

  it("omits the feature-flag form field from controls and submit payload when off", async () => {
    await renderPage();

    toggle("demoFormFlag", false);
    await waitFor(() => expect(badge("dcf-ff-badge-form-state")).toContain("controls: [alwaysField]"));
    expect(badge("dcf-ff-badge-form-state")).not.toContain("flagRequired");

    fireEvent.click(screen.getByRole("button", { name: /submit demo form/i }));
    await waitFor(() => expect(badge("dcf-ff-badge-form-submit")).toContain("valid=true"));
    expect(badge("dcf-ff-badge-form-submit")).toContain("always-value");
    expect(badge("dcf-ff-badge-form-submit")).not.toContain("flagRequired");
  });

  it("keeps baseline hidden/render-gated fields out until the namespace is allowed and includeHidden opts in", async () => {
    await renderPage();
    const baseline = (): string => badge("dcf-ff-badge-baseline");

    expect(baseline()).toContain("baseline: alwaysField");
    expect(baseline()).toContain("skipped: 1");
    expect(badge("dcf-ff-badge-form-state")).toContain("controls: [flagRequired, alwaysField]");
    expect(badge("dcf-ff-badge-form-state")).not.toContain("hiddenRequired");

    toggle("baselineDenied", false);
    await waitFor(() => expect(baseline()).toContain("hiddenRequired"));
    expect(baseline()).toContain("renderRequired");
    expect(baseline()).toContain("skipped: 0");
    expect(badge("dcf-ff-badge-form-state")).toContain("controls: [hiddenRequired, renderRequired, flagRequired, alwaysField]");

    toggle("baselineDenied", true);
    toggle("includeHidden", true);
    await waitFor(() => expect(baseline()).toContain("hiddenRequired (hidden)"));
    expect(baseline()).not.toContain("renderRequired");
    expect(baseline()).toContain("skipped: 0");
    expect(badge("dcf-ff-badge-form-state")).toContain("hiddenRequired");
  });

  it("hides the operation field only under DELETE", async () => {
    await renderPage();

    expect(badge("dcf-ff-badge-baseline")).toContain("op(create): operationField");
    toggle("operationDelete", true);
    await waitFor(() => expect(badge("dcf-ff-badge-baseline")).toContain("op(delete): none"));
    expect(badge("dcf-ff-badge-baseline")).toContain("skipped: 2");
    toggle("operationDelete", false);
    await waitFor(() => expect(badge("dcf-ff-badge-baseline")).toContain("op(create): operationField"));
  });

  it("evaluates stacked gates in either order and match any/all composition", async () => {
    await renderPage();
    const stacked = (): string => badge("dcf-ff-badge-stacked");
    const composition = (): string => badge("dcf-ff-badge-composition");

    toggle("demoStackA", false);
    await waitFor(() => expect(stacked()).not.toContain("forwardStack"));
    expect(stacked()).not.toContain("reverseStack");
    toggle("demoStackB", false);
    toggle("demoStackA", true);
    await waitFor(() => expect(stacked()).not.toContain("forwardStack"));
    toggle("demoStackB", true);
    await waitFor(() => expect(stacked()).toContain("forwardStack"));
    expect(stacked()).toContain("reverseStack");

    toggle("demoComposeA", false);
    await waitFor(() => expect(composition()).not.toContain("allField"));
    expect(composition()).toContain("anyField");
    toggle("demoComposeB", false);
    await waitFor(() => expect(composition()).not.toContain("anyField"));
    expect(composition()).toContain("alwaysField");
  });

  it("submits the form and resets flags, controls and submit badge", async () => {
    await renderPage();

    toggle("demoClass", false);
    toggle("includeHidden", true);
    await waitFor(() => expect(badge("dcf-ff-badge-class")).toContain("denied"));
    fireEvent.click(screen.getByRole("button", { name: /submit demo form/i }));
    await waitFor(() => expect(badge("dcf-ff-badge-form-submit")).toContain("valid=true"));
    expect(badge("dcf-ff-badge-form-submit")).toContain("hiddenRequired");

    fireEvent.click(screen.getByRole("button", { name: /reset defaults/i }));
    await waitFor(() => expect(badge("dcf-ff-badge-class")).toContain("allowed"));
    expect(checkbox("demoClass").checked).toBe(true);
    expect(checkbox("includeHidden").checked).toBe(false);
    expect(badge("dcf-ff-badge-form-submit")).toBe("Not submitted yet.");
  });
});
