/**
 * @module tests/unit/components/alert.spec
 * @description Proves the `DecafAlert` contract: defaults and in-flow rendering, header/message
 * translation, visibility and close sequence, action buttons, role, icon badge, layouts, borders,
 * animation classes, dark palette class, theme slots, the theme override helper and the
 * engine-materialized alert node contract.
 */
import React from "react";
import fs from "node:fs";
import path from "node:path";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uielement, uilayout, uilayoutprop } from "@decaf-ts/ui-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafAlert,
  type DecafAlertProps,
} from "../../../src/lib/components/alert/DecafAlert";
import {
  ALERT_ASSERTIVE_COLORS,
  alertTheme,
  type IAlertTheme,
} from "../../../src/lib/components/alert/theme";
import { buttonTheme } from "../../../src/lib/components/button/theme";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../src/lib/engine/RgxNodeView";
import { useRenderTree } from "../../../src/lib/hooks/useRenderTree";
import type { IRgxRenderResult } from "../../../src/lib/engine/interfaces";

const COLORS = [
  "success",
  "danger",
  "warning",
  "primary",
  "secondary",
  "tertiary",
  "info",
  "light",
  "medium",
  "dark",
];

const originalCache = I18nLoader.cache;

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
}

function renderAlert(
  props: DecafAlertProps = {},
  services: {
    translate?: RgxTranslateService;
    media?: RgxMediaService;
  } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const result = render(
    <RgxServicesProvider
      translateService={translate}
      mediaService={services.media}
    >
      <DecafAlert {...props} />
    </RgxServicesProvider>
  );
  const rerender = (next: DecafAlertProps = {}) =>
    result.rerender(
      <RgxServicesProvider
        translateService={translate}
        mediaService={services.media}
      >
        <DecafAlert {...next} />
      </RgxServicesProvider>
    );
  return { ...result, rerender, translate };
}

function elementWithClasses(root: Element, classes: string): HTMLElement | null {
  const tokens = classTokens(classes);
  const all = Array.from(root.querySelectorAll("*")) as HTMLElement[];
  return (
    all.find((element) =>
      tokens.every((token) => element.classList.contains(token))
    ) ?? null
  );
}

function expectSlotRendered(root: Element, classes: string): void {
  expect([
    `slot not rendered: "${classes}"`,
    !!elementWithClasses(root, classes),
  ]).toEqual([`slot not rendered: "${classes}"`, true]);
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

describe("DecafAlert", () => {
  it("does not override the flex root layout with the Angular host display rule", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "src/lib/components/alert/alert.css"),
      "utf8"
    );
    expect(css).not.toMatch(/\.dcf-alert\s*\{[^}]*display:\s*block/);
  });
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "alert.title": "Saved",
        "alert.message": "Item saved",
        "component.alert.close": "Close alert",
      },
      pt: {
        "alert.title": "Salvo",
        "alert.message": "Item salvo",
        "component.alert.close": "Fechar alerta",
      },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("has the expected defaults and renders in the host, not in an overlay", () => {
    const { container } = renderAlert({ message: "Hello message" });
    const surface = container.querySelector(".dcf-alert") as HTMLElement;
    expect(surface).toBeTruthy();
    expect(container.contains(surface)).toBe(true);
    expect(surface.getAttribute("role")).toBe("status");
    for (const token of classTokens(alertTheme.base)) {
      expect(surface.classList.contains(token)).toBe(true);
    }
    expect(surface.classList.contains(alertTheme.layout.baseline.split(" ")[0])).toBe(true);
    expect(surface.classList.contains("flex-row")).toBe(true);
    expect(surface.classList.contains(alertTheme.border.neutral.split(" ")[0])).toBe(true);
    expect(surface.classList.contains(alertTheme.animation.enter)).toBe(true);
    expect(getComputedStyle(surface).position).not.toBe("fixed");
    expect(container.querySelector(".alert-close")).toBeTruthy();
    expect(container.querySelector(".alert-content")).toBeTruthy();
  });

  it("renders the message, header and projected content", () => {
    const { container } = renderAlert({
      header: "Hello header",
      message: "Hello message",
      children: <span data-testid="projected">Projected content</span>,
    });
    const surface = container.querySelector(".dcf-alert") as HTMLElement;
    expect(surface.textContent).toContain("Hello message");
    expect(surface.textContent).toContain("Hello header");
    expect(surface.textContent).toContain("Projected content");
    expectSlotRendered(container, alertTheme.header);
    expectSlotRendered(container, alertTheme.message);
  });

  it("hides on close button click and emits closeEvent and onVisibleChange", () => {
    const onVisibleChange = jest.fn();
    const onClose = jest.fn();
    const { container } = renderAlert({
      message: "Hello",
      onVisibleChange,
      onClose,
    });
    const closeButton = container.querySelector(".alert-close") as HTMLElement;
    fireEvent.click(closeButton);
    expect(onVisibleChange).toHaveBeenCalledTimes(1);
    expect(onVisibleChange).toHaveBeenCalledWith(false);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith({ data: undefined, role: "cancel" });

    const surface = container.querySelector(".dcf-alert") as HTMLElement;
    expect(surface.classList.contains(alertTheme.animation.leave)).toBe(true);
    expect(surface.classList.contains(alertTheme.animation.enter)).toBe(false);
    fireEvent.animationEnd(surface);
    expect(container.querySelector(".dcf-alert")).toBeNull();
  });

  it("close is a no-op when already hidden", async () => {
    const onClose = jest.fn();
    const { container } = renderAlert({ message: "Hello", onClose });
    const closeButton = container.querySelector(".alert-close") as HTMLElement;
    fireEvent.click(closeButton);
    fireEvent.click(closeButton);
    expect(onClose).toHaveBeenCalledTimes(1);
    const surface = container.querySelector(".dcf-alert") as HTMLElement;
    fireEvent.animationEnd(surface);
    expect(container.querySelector(".dcf-alert")).toBeNull();

    const immediate = renderAlert({
      message: "Hello",
      animated: false,
      onClose,
    });
    fireEvent.click(
      immediate.container.querySelector(".alert-close") as HTMLElement
    );
    expect(immediate.container.querySelector(".dcf-alert")).toBeNull();
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("renders nothing when visible is false and renders again when set back", () => {
    const { container, rerender } = renderAlert({ visible: false, message: "Hello" });
    expect(container.querySelector(".dcf-alert")).toBeNull();
    expect(container.querySelector("[role]")).toBeNull();

    rerender({ visible: true, message: "Hello" });
    expect(container.querySelector(".dcf-alert")).toBeTruthy();

    rerender({ visible: false, message: "Hello" });
    expect(container.querySelector(".dcf-alert")).toBeNull();
  });

  it("runs a button handler and closes with its role unless it returns false", async () => {
    const onClose = jest.fn();
    const onVisibleChange = jest.fn();
    const keepHandler = jest.fn(() => false);
    const undoHandler = jest.fn();
    const { container } = renderAlert({
      message: "Hello",
      buttons: [
        { text: "Keep", handler: keepHandler },
        { text: "Undo", handler: undoHandler, role: "undo" },
      ],
      onClose,
      onVisibleChange,
    });
    const keep = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Keep")
    ) as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(keep);
    });
    expect(keepHandler).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(container.querySelector(".dcf-alert")).toBeTruthy();

    const undo = Array.from(container.querySelectorAll("button")).find((b) =>
      b.textContent?.includes("Undo")
    ) as HTMLButtonElement;
    await act(async () => {
      fireEvent.click(undo);
    });
    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(undoHandler).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith({ data: undefined, role: "undo" });
    expect(onVisibleChange).toHaveBeenCalledWith(false);
  });

  it("partitions start and end buttons and normalizes strings", () => {
    const { container } = renderAlert({
      message: "Hello",
      buttons: ["Plain", { text: "S", side: "start" }, { text: "E", side: "end" }],
    });
    const start = elementWithClasses(container, alertTheme.buttonsStart.baseline) as HTMLElement;
    const end = elementWithClasses(container, alertTheme.buttonsEnd.baseline) as HTMLElement;
    expect(start).toBeTruthy();
    expect(end).toBeTruthy();
    const startButtons = Array.from(start.querySelectorAll("button"));
    const endButtons = Array.from(end.querySelectorAll("button"));
    expect(startButtons).toHaveLength(1);
    expect(startButtons[0].textContent).toBe("S");
    expect(endButtons).toHaveLength(2);
    expect(endButtons.map((b) => b.textContent)).toEqual(["Plain", "E"]);
  });

  it("resolves button color fill classes icon and text", () => {
    const { container } = renderAlert({
      message: "Hello",
      color: "success",
      buttons: [
        {
          text: "Undo",
          color: "danger",
          fill: "solid",
          icon: "star",
          className: ["custom-a", "custom-b"],
        },
        { text: "Cancel", role: "cancel" },
        "Plain",
      ],
    });
    const buttons = Array.from(container.querySelectorAll("button"));
    const undo = buttons.find((b) => b.textContent?.includes("Undo")) as HTMLElement;
    expect(undo).toBeTruthy();
    for (const token of classTokens(buttonTheme.color.danger.solid)) {
      expect(undo.classList.contains(token)).toBe(true);
    }
    expect(undo.classList.contains("custom-a")).toBe(true);
    expect(undo.classList.contains("custom-b")).toBe(true);
    const icon = undo.querySelector("svg") as SVGElement;
    expect(icon).toBeTruthy();
    expect(icon.classList.contains("tabler-icon-star")).toBe(true);
    expect(icon.getAttribute("width")).toBe("16");

    const cancel = buttons.find((b) => b.textContent?.includes("Cancel")) as HTMLElement;
    for (const token of classTokens(buttonTheme.color.medium.clear)) {
      expect(cancel.classList.contains(token)).toBe(true);
    }
    const plain = buttons.find((b) => b.textContent?.includes("Plain")) as HTMLElement;
    for (const token of classTokens(buttonTheme.color.success.clear)) {
      expect(plain.classList.contains(token)).toBe(true);
    }
  });

  it("hides the close button when closable is false", () => {
    const { container } = renderAlert({ closable: false, message: "Hello" });
    expect(container.querySelector(".alert-close")).toBeNull();
  });

  it("gives the close button a translated accessible name", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderAlert({ message: "Hello" }, { translate });
    expect(container.querySelector(".sr-only")?.textContent).toBe("Close alert");
    const closeButton = container.querySelector(".alert-close") as HTMLElement;
    expect(closeButton.textContent).toContain("Close alert");
    const xIcon = closeButton.querySelector("svg") as SVGElement;
    expect(xIcon.classList.contains("tabler-icon-x")).toBe(true);
    expect(xIcon.getAttribute("width")).toBe("24");
  });

  it("uses the right role for every palette color and the unset color", () => {
    const { container, rerender } = renderAlert({ message: "Hello" });
    expect(container.querySelector(".dcf-alert")?.getAttribute("role")).toBe("status");
    for (const color of [...COLORS, undefined] as (string | undefined)[]) {
      rerender({ message: "Hello", color });
      const expected =
        color && ALERT_ASSERTIVE_COLORS.includes(color) ? "alert" : "status";
      expect(container.querySelector(".dcf-alert")?.getAttribute("role")).toBe(
        expected
      );
    }
  });

  it("renders the color icon badge from the theme and falls back to default", () => {
    const { container, rerender } = renderAlert({ message: "Hello", icon: "star" });
    for (const color of COLORS) {
      rerender({ message: "Hello", icon: "star", color });
      expectSlotRendered(
        container,
        `${alertTheme.iconBox.baseline} ${alertTheme.icon[color]}`
      );
    }
    rerender({ message: "Hello", icon: "star", color: "weird" });
    expectSlotRendered(
      container,
      `${alertTheme.iconBox.baseline} ${alertTheme.icon["default"]}`
    );
  });

  it("hides the icon without a status color and uses a custom icon when set", () => {
    const { container, rerender } = renderAlert({ message: "Hello" });
    expect(elementWithClasses(container, alertTheme.iconBox.baseline)).toBeNull();

    rerender({ message: "Hello", color: "light" });
    expect(elementWithClasses(container, alertTheme.iconBox.baseline)).toBeNull();

    rerender({ message: "Hello", icon: "star" });
    expectSlotRendered(
      container,
      `${alertTheme.iconBox.baseline} ${alertTheme.icon["default"]}`
    );
    expect(
      (container.querySelector(".alert-icon svg") as SVGElement).classList.contains(
        "tabler-icon-star"
      )
    ).toBe(true);
  });

  it("maps the default icon names per color", () => {
    const expected: Array<[string, string]> = [
      ["success", "check"],
      ["danger", "x"],
      ["warning", "alert-triangle"],
      ["primary", "info-circle"],
      ["info", "info-circle"],
    ];
    const { container, rerender } = renderAlert({ message: "Hello" });
    for (const [color, name] of expected) {
      rerender({ message: "Hello", color });
      const svg = container.querySelector(".alert-icon svg") as SVGElement;
      expect(svg).toBeTruthy();
      expect(svg.classList.contains(`tabler-icon-${name}`)).toBe(true);
    }
  });

  it("inherits translatable default true and translates the header and message keys", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderAlert(
      { header: "alert.title", message: "alert.message" },
      { translate }
    );
    const surface = container.querySelector(".dcf-alert") as HTMLElement;
    expect(surface.textContent).toContain("Saved");
    expect(surface.textContent).toContain("Item saved");
  });

  it("follows language changes for the translated header and message", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderAlert(
      { header: "alert.title", message: "alert.message" },
      { translate }
    );
    expect(container.querySelector(".dcf-alert")?.textContent).toContain("Saved");
    act(() => {
      translate.use("pt");
    });
    expect(container.querySelector(".dcf-alert")?.textContent).toContain("Salvo");
    expect(container.querySelector(".dcf-alert")?.textContent).toContain("Item salvo");
  });

  it("renders the keys verbatim when translatable is false", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container } = renderAlert(
      {
        header: "alert.title",
        message: "alert.message",
        translatable: false,
      },
      { translate }
    );
    const text = container.querySelector(".dcf-alert")?.textContent ?? "";
    expect(text).toContain("alert.title");
    expect(text).toContain("alert.message");
    expect(text).not.toContain("Saved");
  });

  it("renders literal strings without a matching key unchanged", () => {
    const { container } = renderAlert({
      header: "Hello header",
      message: "Hello message",
    });
    const text = container.querySelector(".dcf-alert")?.textContent ?? "";
    expect(text).toContain("Hello header");
    expect(text).toContain("Hello message");
  });

  it("resolves the content slot divider plain stacked", () => {
    const { container, rerender } = renderAlert({
      message: "Hello",
      color: "success",
    });
    expectSlotRendered(container, alertTheme.content.divider);
    expect(elementWithClasses(container, alertTheme.content.plain)).toBeNull();

    rerender({ message: "Hello", color: undefined });
    expectSlotRendered(container, alertTheme.content.plain);

    rerender({ message: "Hello", color: "success", layout: "stacked" });
    expectSlotRendered(container, alertTheme.content.stacked);
  });

  it("applies base neutral border and className on the surface and honors a baseClassName override", () => {
    const { container, rerender } = renderAlert({
      message: "Hello",
      className: "extra-class",
    });
    let surface = container.querySelector(".dcf-alert") as HTMLElement;
    for (const token of classTokens(alertTheme.base)) {
      expect(surface.classList.contains(token)).toBe(true);
    }
    for (const token of classTokens(alertTheme.border.neutral)) {
      expect(surface.classList.contains(token)).toBe(true);
    }
    for (const token of classTokens(alertTheme.layout.baseline)) {
      expect(surface.classList.contains(token)).toBe(true);
    }
    expect(Array.from(surface.classList).slice(-1)[0]).toBe("extra-class");

    rerender({
      message: "Hello",
      baseClassName: "dcf-alert custom-base",
    });
    surface = container.querySelector(".dcf-alert") as HTMLElement;
    expect(surface.classList.contains("custom-base")).toBe(true);
    expect(surface.classList.contains("shadow-sm")).toBe(false);
  });

  it("takes the color border only when borders is true and falls back to default", () => {
    const { container, rerender } = renderAlert({ message: "Hello" });
    for (const color of COLORS) {
      rerender({ message: "Hello", color });
      let surface = container.querySelector(".dcf-alert") as HTMLElement;
      expect(surface.classList.contains(alertTheme.border.neutral.split(" ")[0])).toBe(true);
      expect(elementWithClasses(container, alertTheme.border[color])).toBeNull();

      rerender({ message: "Hello", color, borders: true });
      surface = container.querySelector(".dcf-alert") as HTMLElement;
      for (const token of classTokens(alertTheme.border[color])) {
        expect(surface.classList.contains(token)).toBe(true);
      }
      expect(surface.classList.contains(alertTheme.border.neutral.split(" ")[0])).toBe(false);
    }
    rerender({ message: "Hello", borders: true });
    const surface = container.querySelector(".dcf-alert") as HTMLElement;
    for (const token of classTokens(alertTheme.border["default"])) {
      expect(surface.classList.contains(token)).toBe(true);
    }
    rerender({ message: "Hello", borders: true, color: "weird" });
    for (const token of classTokens(alertTheme.border["default"])) {
      expect(
        (container.querySelector(".dcf-alert") as HTMLElement).classList.contains(token)
      ).toBe(true);
    }
  });

  it("renders the baseline and stacked layout slots", () => {
    const { container, rerender } = renderAlert({ message: "Hello" });
    for (const layout of ["baseline", "stacked"] as const) {
      rerender({
        message: "Hello",
        color: "success",
        layout,
        buttons: [{ text: "S", side: "start" }, { text: "E" }],
      });
      const surface = container.querySelector(".dcf-alert") as HTMLElement;
      for (const token of classTokens(alertTheme.layout[layout])) {
        expect(surface.classList.contains(token)).toBe(true);
      }
      expectSlotRendered(container, alertTheme.iconBox[layout]);
      expectSlotRendered(container, alertTheme.buttonsStart[layout]);
      expectSlotRendered(container, alertTheme.buttonsEnd[layout]);
      expectSlotRendered(container, alertTheme.close[layout]);
    }
  });

  it("applies the enter and leave animation classes only while animated and removes the alert after the leave animation", () => {
    const { container } = renderAlert({ message: "Hello" });
    const surface = container.querySelector(".dcf-alert") as HTMLElement;
    expect(surface.classList.contains(alertTheme.animation.enter)).toBe(true);
    expect(surface.classList.contains(alertTheme.animation.leave)).toBe(false);

    fireEvent.click(container.querySelector(".alert-close") as HTMLElement);
    const leaving = container.querySelector(".dcf-alert") as HTMLElement;
    expect(leaving.classList.contains(alertTheme.animation.leave)).toBe(true);
    expect(leaving.classList.contains(alertTheme.animation.enter)).toBe(false);
    fireEvent.animationEnd(leaving);
    expect(container.querySelector(".dcf-alert")).toBeNull();
  });

  it("removes the alert after the leave timeout fallback", () => {
    jest.useFakeTimers();
    try {
      const { container } = renderAlert({ message: "Hello" });
      fireEvent.click(container.querySelector(".alert-close") as HTMLElement);
      expect(
        (container.querySelector(".dcf-alert") as HTMLElement).classList.contains(
          alertTheme.animation.leave
        )
      ).toBe(true);
      act(() => {
        jest.advanceTimersByTime(200);
      });
      expect(container.querySelector(".dcf-alert")).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it("removes the alert immediately when animated is false", () => {
    const onClose = jest.fn();
    const { container } = renderAlert({
      message: "Hello",
      animated: false,
      onClose,
    });
    const surface = container.querySelector(".dcf-alert") as HTMLElement;
    expect(surface.classList.contains(alertTheme.animation.enter)).toBe(false);
    fireEvent.click(container.querySelector(".alert-close") as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(container.querySelector(".dcf-alert")).toBeNull();
  });

  it("adds the dark palette class on the root and ignores it when enableDarkMode is false", async () => {
    await RgxStorage.initialize({ driver: memoryDriver(new Map()) });
    const media = new RgxMediaService();
    await media.initTheme();
    try {
      const { container, rerender } = renderAlert({ message: "Hello" }, { media });
      const root = () => container.querySelector(".dcf-alert") as HTMLElement;
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ message: "Hello", enableDarkMode: false });
      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(root().classList.contains("dcf-palette-dark")).toBe(false);

      rerender({ message: "Hello", enableDarkMode: true });
      expect(root().classList.contains("dcf-palette-dark")).toBe(true);
    } finally {
      await act(async () => {
        await media.setColorScheme("light");
      });
      media.dispose();
    }
  });

  it("keeps every alert theme string single-spaced", () => {
    const strings: string[] = [
      alertTheme.base,
      alertTheme.header,
      alertTheme.message,
    ];
    for (const key of [
      "layout",
      "border",
      "content",
      "iconBox",
      "buttonsStart",
      "buttonsEnd",
      "close",
      "animation",
      "icon",
    ] as const) {
      strings.push(...Object.values(alertTheme[key]));
    }
    for (const value of strings) {
      expect(value).not.toContain("  ");
      expect(value).toBe(value.trim());
    }
  });

  it("carries a visible focus ring and dark classes on the close button", () => {
    const { container, rerender } = renderAlert({ message: "Hello" });
    for (const layout of ["baseline", "stacked"] as const) {
      expect(alertTheme.close[layout]).toContain("focus-visible:ring-2");
      expect(alertTheme.close[layout]).toContain("dark:");
      rerender({ message: "Hello", layout });
      const closeButton = container.querySelector(".alert-close") as HTMLElement;
      for (const token of classTokens(alertTheme.close[layout])) {
        expect(closeButton.classList.contains(token)).toBe(true);
      }
    }
  });

  it("overrides every theme slot through the theme prop", () => {
    const result = render(
      <RgxServicesProvider>
        <DecafAlert
          color="success"
          header="Header"
          message="Message"
          buttons={[{ text: "S", side: "start" }, { text: "E" }]}
        />
      </RgxServicesProvider>
    );
    const rerender = (theme?: DecafAlertProps["theme"]) => {
      result.rerender(
        <RgxServicesProvider>
          <DecafAlert
            color="success"
            header="Header"
            message="Message"
            buttons={[{ text: "S", side: "start" }, { text: "E" }]}
            theme={theme}
          />
        </RgxServicesProvider>
      );
    };
    expectThemeOverrideRendered<IAlertTheme>({
      theme: alertTheme,
      rerender,
      container: result.container,
    });
  });
});

/** @description Layout fixture used by the engine-materialized alert contract. */
function AlertContractLayout(props: Record<string, any>): React.ReactElement {
  const { children, ref } = props;
  return (
    <div data-layout="" ref={ref as React.Ref<HTMLDivElement>}>
      {children}
    </div>
  );
}

/** @description Engine contract model carrying translated alert texts. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class AlertContractModel extends Model {
  /** @description Alert field with translated header and message keys. */
  @uielement("ngx-decaf-alert", {
    header: "alert.title",
    message: "alert.message",
  })
  @uilayoutprop(1)
  notice!: string;

  constructor(args: ModelArg<AlertContractModel> = {}) {
    super(args);
  }
}

/** @description Engine contract model carrying verbatim alert texts. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class RawAlertContractModel extends Model {
  /** @description Alert field with translatable disabled. */
  @uielement("ngx-decaf-alert", {
    header: "alert.title",
    message: "alert.message",
    translatable: false,
  })
  @uilayoutprop(1)
  literal!: string;

  constructor(args: ModelArg<RawAlertContractModel> = {}) {
    super(args);
  }
}

/** @description Host rendering the model through the real render tree and node view. */
function AlertContractHost({
  source,
  onTree,
}: {
  source: Model;
  onTree: (result: IRgxRenderResult) => void;
}): React.ReactElement | null {
  const result = useRenderTree({
    id: "alert-contract",
    source: { kind: "model", model: source },
    operation: "create",
  });
  onTree(result);
  return result.root ? <RgxNodeView node={result.root} /> : null;
}

describe("DecafAlert engine-materialized node contract", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent("ngx-decaf-layout", AlertContractLayout);
    RgxRenderingEngine.registerComponent("ngx-decaf-alert", DecafAlert, {
      kind: "display",
      override: true,
    });
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { "alert.title": "Saved", "alert.message": "Item saved" },
      pt: { "alert.title": "Salvo", "alert.message": "Item salvo" },
    };
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  function renderModel(source: Model, translate: RgxTranslateService) {
    let latest: IRgxRenderResult | undefined;
    const result = render(
      <RgxServicesProvider translateService={translate}>
        <AlertContractHost
          source={source}
          onTree={(tree) => {
            latest = tree;
          }}
        />
      </RgxServicesProvider>
    );
    return { ...result, tree: () => latest };
  }

  it("renders an engine-materialized alert node with translated header and message", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, tree } = renderModel(
      new AlertContractModel({ notice: "notice-1" }),
      translate
    );
    const node = tree()!.root!.findComponent("notice")!;
    expect(node).toBeDefined();
    expect(node.name).toBe("notice");
    expect(node.props["header"]).toBe("alert.title");
    expect(node.props["message"]).toBe("alert.message");
    expect(node.session.nodes).toContain(node);

    const root = container.querySelector(".dcf-alert") as HTMLElement;
    expect(root).toBeTruthy();
    expect(node.findElement("notice")).toBe(root);
    expect(root.textContent).toContain("Saved");
    expect(root.textContent).toContain("Item saved");

    act(() => {
      translate.use("pt");
    });
    expect(root.textContent).toContain("Salvo");
    expect(root.textContent).toContain("Item salvo");
  });

  it("renders the alert keys verbatim through the engine when translatable is false", () => {
    const translate = new RgxTranslateService("en", "en");
    const { container, tree } = renderModel(
      new RawAlertContractModel({ literal: "value" }),
      translate
    );
    const node = tree()!.root!.findComponent("literal")!;
    expect(node.props["translatable"]).toBe(false);
    const root = container.querySelector(".dcf-alert") as HTMLElement;
    expect(root.textContent).toContain("alert.title");
    expect(root.textContent).toContain("alert.message");
    expect(root.textContent).not.toContain("Saved");
  });
});
