/**
 * @module tests/unit/components/dialog-section.spec
 * @description Proves the `DecafDialogSection` contract: wrapping scroll block with
 * `data-dialog-scroll`, section theme slot, className, dark palette class and theme override.
 */
import React from "react";
import { render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import { DecafDialogSection } from "../../../src/lib/components/dialog-section/DecafDialogSection";
import { dialogSectionTheme } from "../../../src/lib/components/dialog-section/theme";

function renderSection(props: React.ComponentProps<typeof DecafDialogSection> = {}) {
  const translate = new RgxTranslateService("en", "en");
  return render(
    <RgxServicesProvider translateService={translate}>
      <DecafDialogSection {...props}>Content</DecafDialogSection>
    </RgxServicesProvider>
  );
}

describe("DecafDialogSection", () => {
  it("renders the wrapping scroll block with the section slot and data-dialog-scroll", () => {
    const { container } = renderSection({ className: "max-h-20" });
    const block = container.querySelector('[data-testid="dialog-section"]') as HTMLElement;
    expect(block).toBeTruthy();
    expect(block.hasAttribute("data-dialog-scroll")).toBe(true);
    expect(block.textContent).toBe("Content");
    for (const token of ["min-w-0", "overflow-x-hidden", "overflow-y-auto", "wrap-anywhere"]) {
      expect(block.classList.contains(token)).toBe(true);
    }
    expect(block.className).toContain("max-h-20");
    expect(block.className).toContain(dialogSectionTheme.section);
  });

  it("renders a theme override", () => {
    const view = renderSection();
    expectThemeOverrideRendered({
      theme: dialogSectionTheme,
      container: view.container,
      rerender: (theme) => view.rerender(
        <RgxServicesProvider translateService={new RgxTranslateService("en", "en")}>
          <DecafDialogSection theme={theme}>Content</DecafDialogSection>
        </RgxServicesProvider>
      ),
    });
  });
});
