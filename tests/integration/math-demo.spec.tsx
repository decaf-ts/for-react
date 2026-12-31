/**
 * @module tests/integration/math-demo.spec
 * @description End-to-end coverage of the math demo route model (`demo/models/MathPageModel.ts`)
 * rendered through the library renderer: the initial LaTeX and badges, the Clear and example
 * buttons, and the input event updating the LaTeX and evaluated Result badges. Mirrors the
 * for-angular math model route.
 */
import React from "react";
import { fireEvent, render, waitFor } from "@testing-library/react";
import { I18nLoader } from "../../src/lib/i18n/Loader";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";
import { DecafRenderer } from "../../src/lib/components/renderer/DecafRenderer";
import { registerMathComponents } from "../../src/math";
import { MathPageModel } from "../../demo/models/MathPageModel";
import en from "../../src/lib/i18n/data/en.json";
import enDemo from "../../public/i18n/en.json";

jest.mock("mathlive", () => ({
  __esModule: true,
  then(resolve: (value: unknown) => void): void {
    resolve({ default: {} });
  },
}));

const originalCache = I18nLoader.cache;
const originalEnabled = I18nLoader.enabled;

beforeAll(() => {
  registerDefaultComponents();
  registerMathComponents();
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

function mathField(): HTMLElement {
  const element = document.querySelector("math-field");
  if (!element) throw new Error("math-field was not mounted");
  return element as HTMLElement;
}

function button(label: string): HTMLElement {
  const found = Array.from(document.querySelectorAll("button")).find((element) =>
    element.textContent?.trim().toLowerCase().includes(label.toLowerCase())
  );
  if (!found) throw new Error(`Button "${label}" was not found`);
  return found;
}

async function renderPage(): Promise<void> {
  render(<DecafRenderer model={new MathPageModel()} />);
  await waitFor(() => expect(document.querySelector("math-field")).not.toBeNull());
}

describe("Math demo route model — end to end", () => {
  it("renders the input, the buttons and the initial LaTeX and result badges", async () => {
    await renderPage();
    expect(document.body.textContent).toContain("LaTeX formula");
    expect(document.body.textContent).toContain("Quadratic expression");
    expect(document.body.textContent).toContain("Fractions");
    expect(document.body.textContent).toContain("Definite integral");
    expect(document.body.textContent).toContain("\\frac{1}{2} x^{2} + 3");
  });

  it("clears the math field and both badges from the Clear button", async () => {
    await renderPage();
    fireEvent.click(button("Clear"));
    await waitFor(() => expect(mathField().value).toBe(""));
    await waitFor(() =>
      expect(document.body.textContent).not.toContain("\\frac{1}{2} x^{2} + 3")
    );
  });

  it("applies an example to the math field and the badges", async () => {
    await renderPage();
    fireEvent.click(button("Quadratic expression"));
    await waitFor(() => expect(mathField().value).toBe("x^{2} - 4x + 4"));
    expect(document.body.textContent).toContain("x^{2} - 4x + 4");
  });

  it("updates the LaTeX and Result badges from the input event", async () => {
    await renderPage();
    const field = mathField();
    field.value = "x+1";
    fireEvent.input(field);
    await waitFor(() => expect(document.body.textContent).toContain("x+1"));
    await waitFor(() => expect(document.body.textContent).toContain("x + 1"));
  });
});
