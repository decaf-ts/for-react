/**
 * @module tests/unit/components/field-error.spec
 * @description Proves the `DecafFieldError` contract: empty rendering, the `role="alert"`
 * wrapper with `errorId`, the wrapper and text theme slots, the ported `dcf-error-message`
 * class, caller classes, theme override and dark palette class.
 */
import React from "react";
import { act, render } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafFieldError,
  type DecafFieldErrorProps,
} from "../../../src/lib/components/form-elements/error-message/DecafFieldError";
import {
  errorMessageTheme,
  type IErrorMessageTheme,
} from "../../../src/lib/components/form-elements/error-message/theme";

function renderError(
  props: DecafFieldErrorProps = {},
  services: { media?: RgxMediaService } = {}
) {
  const wrap = (next: DecafFieldErrorProps) => (
    <RgxServicesProvider mediaService={services.media}>
      <DecafFieldError {...next} />
    </RgxServicesProvider>
  );
  const result = render(wrap(props));
  const rerender = (next: DecafFieldErrorProps = {}) => result.rerender(wrap(next));
  return { ...result, rerender };
}

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

describe("DecafFieldError", () => {
  it("renders nothing when error is empty", () => {
    const { container, rerender } = renderError({ error: "" });
    expect(container.querySelector("[role='alert']")).toBeNull();

    rerender({});
    expect(container.querySelector("[role='alert']")).toBeNull();
  });

  it("renders the error with role alert errorId and the wrapper and text slots", () => {
    const { container } = renderError({
      error: "This field is required",
      errorId: "email-error",
    });
    const alert = container.querySelector("[role='alert']") as HTMLElement;
    expect(alert).toBeTruthy();
    expect(alert.getAttribute("id")).toBe("email-error");
    for (const token of errorMessageTheme.wrapper.split(" ")) {
      expect(alert.classList.contains(token)).toBe(true);
    }
    expect(alert.classList.contains("dcf-error-message")).toBe(true);
    const text = alert.querySelector("p") as HTMLElement;
    expect(text).toBeTruthy();
    expect(text.textContent).toBe("This field is required");
    for (const token of errorMessageTheme.text.split(" ")) {
      expect(text.classList.contains(token)).toBe(true);
    }
  });

  it("applies caller className to the wrapper beside dcf-error-message", () => {
    const { container } = renderError({
      error: "Invalid value",
      className: "custom-error",
    });
    const alert = container.querySelector("[role='alert']") as HTMLElement;
    expect(alert.classList.contains("custom-error")).toBe(true);
    expect(alert.classList.contains("dcf-error-message")).toBe(true);
    expect(alert.hasAttribute("id")).toBe(false);
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafFieldError error="Invalid value" />
      </RgxServicesProvider>
    );
    const rerender = (theme?: Partial<IErrorMessageTheme>) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafFieldError error="Invalid value" theme={theme} />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IErrorMessageTheme>({
      theme: errorMessageTheme,
      rerender,
      container: result.container,
    });
  });

  it("appends the dark palette class while the scheme is dark and enableDarkMode is true", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderError({ error: "Invalid value" }, { media });
      const alert = () => container.querySelector("[role='alert']") as HTMLElement;
      expect(alert().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ error: "Invalid value", enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(alert().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ error: "Invalid value", enableDarkMode: true });
      expect(alert().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });
});
