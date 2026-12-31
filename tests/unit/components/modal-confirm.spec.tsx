/**
 * @module tests/unit/components/modal-confirm.spec
 * @description Proves the `DecafModalConfirm` contract: theme merge, prop defaults, message
 * resolution and sanitization, badge color and icon, plain and alert layouts, confirmation code
 * gate, action buttons and the theme override slots.
 */
import React from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  DecafModalConfirm,
  type DecafModalConfirmProps,
} from "../../../src/lib/components/modal/DecafModalConfirm";
import type { DecafModalHandle } from "../../../src/lib/components/modal/DecafModal";
import {
  modalConfirmTheme,
  modalTheme,
  type IModalConfirmTheme,
  type IModalTheme,
} from "../../../src/lib/components/modal/theme";
import { buttonTheme } from "../../../src/lib/components/button/theme";
import type { ElementColor } from "../../../src/lib/shared/types";

const originalCache = I18nLoader.cache;

function classTokens(value: string): string[] {
  return value.split(/\s+/).filter(Boolean);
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

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.freeze(value);
    Object.values(value as Record<string, unknown>).forEach((child) =>
      deepFreeze(child)
    );
  }
  return value;
}

function renderConfirm(
  props: DecafModalConfirmProps = {},
  services: { translate?: RgxTranslateService } = {}
) {
  const translate = services.translate ?? new RgxTranslateService("en", "en");
  const handleRef = React.createRef<DecafModalHandle>();
  const ui = (current: DecafModalConfirmProps) => (
    <RgxServicesProvider translateService={translate}>
      <DecafModalConfirm handleRef={handleRef} {...current} />
    </RgxServicesProvider>
  );
  const result = render(ui(props));
  const rerender = (next: DecafModalConfirmProps = {}) =>
    result.rerender(ui({ ...props, ...next }));
  const ion = () =>
    document.querySelector("ion-modal") as HTMLElement & {
      dismiss: (data?: unknown, role?: string) => Promise<boolean>;
    };
  const mountBody = async () => {
    const el = ion();
    if (el) {
      await act(async () => {
        el.dispatchEvent(new CustomEvent("ionMount"));
      });
    }
    await waitFor(() =>
      expect(document.querySelector('section[role="dialog"]')).toBeTruthy()
    );
  };
  return { ...result, rerender, ion, mountBody, translate, handleRef };
}

function confirmButton(): HTMLButtonElement | undefined {
  return Array.from(
    document.querySelectorAll(".dcf-buttons-grid button")
  ).find((button) => button.textContent?.includes("Confirm")) as
    | HTMLButtonElement
    | undefined;
}

function cancelButton(): HTMLButtonElement | undefined {
  return Array.from(
    document.querySelectorAll(".dcf-buttons-grid button")
  ).find((button) => button.textContent?.includes("Cancel")) as
    | HTMLButtonElement
    | undefined;
}

function okButton(): HTMLButtonElement | undefined {
  return Array.from(
    document.querySelectorAll(".dcf-buttons-grid button")
  ).find((button) => button.textContent?.trim() === "OK") as
    | HTMLButtonElement
    | undefined;
}

function badge(): HTMLElement {
  return document.querySelector(".dcf-icon-badge") as HTMLElement;
}

describe("DecafModalConfirm", () => {
  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: {
        "component.modal.confirm.operations.delete.message":
          'Are you sure you want to delete the item {0} from {1}? <p class="font-bold text-error-500">This action cannot be undone.</p>',
        "component.modal.confirm.operations.create.message": "Create item {0}?",
        "component.modal.confirm.operations.read.message": "Read item {0}?",
        "component.modal.confirm.operations.update.message": "Update item {0}?",
        "component.modal.confirm.code.message":
          "Type confirm code <strong>{0}</strong> to allow submit.",
        "component.modal.confirm.code.label": "Type confirm code",
        "component.modal.confirm.buttons.ok": "OK",
        "component.modal.confirm.buttons.cancel": "Cancel",
        "component.modal.confirm.buttons.confirm": "Confirm",
        "component.modal.buttons.close": "Close",
        "component.modal.confirm.hostile.title":
          '<b>Title</b><img src=x onerror="window.__confirmTitle=true">',
        "component.modal.test.title": "Confirm Title",
      },
      pt: {
        "component.modal.confirm.operations.delete.message":
          "Eliminar o item {0} de {1}?",
        "component.modal.confirm.operations.create.message": "Criar item {0}?",
        "component.modal.confirm.operations.read.message": "Ler item {0}?",
        "component.modal.confirm.operations.update.message":
          "Atualizar item {0}?",
        "component.modal.confirm.code.message":
          "Digite o código <strong>{0}</strong> para permitir submeter.",
        "component.modal.confirm.code.label": "Digite o código de confirmação",
        "component.modal.confirm.buttons.ok": "OK",
        "component.modal.confirm.buttons.cancel": "Cancelar",
        "component.modal.confirm.buttons.confirm": "Confirmar",
        "component.modal.buttons.close": "Fechar",
        "component.modal.test.title": "Título de confirmação",
      },
    };
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    cleanup();
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    document
      .querySelectorAll("ion-modal")
      .forEach((element) => element.remove());
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("merges the confirm theme over the modal theme one level and restores defaults", async () => {
    const { mountBody, rerender } = renderConfirm({
      uid: "confirm-theme",
      title: "Theme",
      message: "Message",
      theme: {
        iconBadgeColor: { danger: "custom-danger-badge" },
        panel: "custom-panel",
        buttonsGrid: "custom-grid",
      },
    });
    await mountBody();
    expect(badge().classList.contains("custom-danger-badge")).toBe(true);
    expect(
      document
        .querySelector('section[role="dialog"]')
        ?.classList.contains("custom-panel")
    ).toBe(true);
    expect(
      elementWithClasses(document.body, "custom-grid")?.classList.contains(
        "custom-grid"
      )
    ).toBe(true);
    expect(
      elementWithClasses(document.body, modalConfirmTheme.content)
    ).toBeTruthy();

    rerender({
      uid: "confirm-theme",
      title: "Theme",
      message: "Message",
      alert: true,
      theme: {
        iconBadgeColor: { danger: "custom-danger-badge" },
        panel: "custom-panel",
        buttonsGrid: "custom-grid",
      },
    });
    expect(
      badge().classList.contains(
        classTokens(modalConfirmTheme.iconBadgeColor["primary"])[0]
      )
    ).toBe(true);
    expect(badge().classList.contains("custom-danger-badge")).toBe(false);

    rerender({
      uid: "confirm-theme",
      title: "Theme",
      message: "Message",
      theme: undefined,
    });
    expect(
      badge().classList.contains(
        classTokens(modalConfirmTheme.iconBadgeColor["danger"])[0]
      )
    ).toBe(true);
    expect(
      document
        .querySelector('section[role="dialog"]')
        ?.classList.contains("custom-panel")
    ).toBe(false);
  });

  it("declares the confirm prop defaults", async () => {
    const { mountBody } = renderConfirm({
      uid: "confirm-defaults",
      title: "Defaults",
      message: "Default message",
    });
    await mountBody();
    expect(document.querySelectorAll(".dcf-buttons-grid button").length).toBe(2);
    expect(cancelButton()).toBeTruthy();
    expect(confirmButton()).toBeTruthy();
    expect(confirmButton()?.disabled).toBe(false);
    expect(document.querySelector(".dcf-confirm-code-container")).toBeNull();
    const body = elementWithClasses(document.body, modalConfirmTheme.body) as HTMLElement;
    expect(body).toBeTruthy();
    expect(body.classList.contains("dcf-modal-alert")).toBe(false);
    expect(badge().getAttribute("aria-hidden")).toBe("true");
    expect(badge().classList.contains("bg-danger-tint")).toBe(true);
  });

  it("resolves the translated operation message and falls back to delete for unknown roles", async () => {
    const { mountBody, rerender, translate } = renderConfirm({
      uid: "confirm-role",
      title: "Role",
      role: "update",
      data: { uid: "u1", item: "User", pk: "id" },
    });
    await mountBody();
    const content = () =>
      elementWithClasses(document.body, modalConfirmTheme.content) as HTMLElement;
    expect(content().textContent).toContain("Update item u1?");

    rerender({
      uid: "confirm-role",
      title: "Role",
      role: "confirm",
      data: { uid: "u1", item: "User", pk: "id" },
    });
    expect(content().textContent).toContain(
      "Are you sure you want to delete the item u1 from User?"
    );
    expect(content().textContent).not.toContain(
      "component.modal.confirm.operations"
    );

    rerender({
      uid: "confirm-role",
      title: "Role",
      role: "delete",
      data: { uid: "u1", item: "User", pk: "id" },
    });
    expect(content().textContent).toContain(
      "Are you sure you want to delete the item u1 from User?"
    );

    act(() => {
      translate.use("pt");
    });
    expect(content().textContent).toContain("Eliminar o item u1 de User?");
  });

  it("uses a caller message as given and sanitizes translated title and message", async () => {
    const { mountBody, rerender } = renderConfirm({
      uid: "confirm-message",
      title: "component.modal.confirm.hostile.title",
      message: '<b>Custom</b><img src=x onerror="window.__confirmMsg=true">',
    });
    await mountBody();
    const title = elementWithClasses(document.body, modalConfirmTheme.title) as HTMLElement;
    expect(title.innerHTML).toContain("<b>Title</b>");
    expect(title.innerHTML).not.toContain("onerror");
    const content = elementWithClasses(document.body, modalConfirmTheme.content) as HTMLElement;
    expect(content.innerHTML).toContain("<b>Custom</b>");
    expect(content.innerHTML).not.toContain("onerror");
    expect(
      (window as unknown as { __confirmTitle?: boolean }).__confirmTitle
    ).toBeUndefined();
    expect(
      (window as unknown as { __confirmMsg?: boolean }).__confirmMsg
    ).toBeUndefined();

    rerender({
      uid: "confirm-message",
      title: "component.modal.test.title",
      message: "Plain custom message",
    });
    const plainContent = elementWithClasses(
      document.body,
      modalConfirmTheme.content
    ) as HTMLElement;
    expect(plainContent.textContent).toContain("Plain custom message");
    const plainTitle = elementWithClasses(
      document.body,
      modalConfirmTheme.title
    ) as HTMLElement;
    expect(plainTitle.textContent).toBe("Confirm Title");
  });

  it("resolves the badge color and icon per mode and role", async () => {
    const { mountBody, rerender } = renderConfirm({
      uid: "confirm-badge",
      title: "Badge",
      message: "Message",
      role: "delete",
    });
    await mountBody();
    expect(badge().classList.contains("bg-danger-tint")).toBe(true);
    expect(badge().querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-trash"
    );
    expect(badge().querySelector("svg")?.getAttribute("width")).toBe("22");

    rerender({
      uid: "confirm-badge",
      title: "Badge",
      message: "Message",
      alert: true,
    });
    expect(badge().classList.contains("bg-primary-tint")).toBe(true);
    expect(badge().querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-alert-square-rounded"
    );

    rerender({
      uid: "confirm-badge",
      title: "Badge",
      message: "Message",
      role: "create",
    });
    expect(badge().classList.contains("bg-danger-tint")).toBe(true);
    expect(badge().querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-info-circle"
    );

    rerender({
      uid: "confirm-badge",
      title: "Badge",
      message: "Message",
      role: "create",
      icon: "ti-settings",
    });
    expect(badge().querySelector("svg")?.getAttribute("class")).toContain(
      "tabler-icon-settings"
    );

    rerender({
      uid: "confirm-badge",
      title: "Badge",
      message: "Message",
      role: "create",
      buttonColor: "success",
    });
    expect(badge().classList.contains("bg-success-tint")).toBe(true);
  });

  it("stamps the confirm host classes on the standalone modal shell", async () => {
    const { ion, rerender } = renderConfirm({
      uid: "confirm-host",
      title: "Delete",
      message: "Message",
      role: "delete",
    });
    expect(ion().classList.contains("dcf-modal-confirm")).toBe(true);
    expect(ion().classList.contains("dcf-delete")).toBe(true);
    expect(ion().classList.contains("dcf-modal-alert")).toBe(false);

    rerender({
      uid: "confirm-host",
      title: "Alert",
      message: "Message",
      alert: true,
      buttonColor: "primary",
    });
    expect(ion().classList.contains("dcf-modal-confirm")).toBe(true);
    expect(ion().classList.contains("dcf-modal-alert")).toBe(true);
    expect(ion().classList.contains("dcf-delete")).toBe(true);
    expect(ion().classList.contains("dcf-modal-header-transparent")).toBe(true);
  });

  it("renders the plain and alert title layouts", async () => {
    const { mountBody, rerender } = renderConfirm({
      uid: "confirm-layout",
      title: "Plain title",
      message: "Message",
    });
    await mountBody();
    const plainTitle = elementWithClasses(
      document.body,
      modalConfirmTheme.title
    ) as HTMLElement;
    expect(plainTitle.tagName).toBe("H2");
    expect(plainTitle.textContent).toBe("Plain title");
    expect(
      Array.from(document.querySelectorAll("h2, h3")).filter(
        (heading) => heading.textContent === "Plain title"
      ).length
    ).toBe(1);
    expect(document.querySelector("ion-modal h3")).toBeNull();
    expect(
      elementWithClasses(document.body, modalConfirmTheme.titleContainer)
    ).toBeNull();

    rerender({
      uid: "confirm-layout",
      title: "Alert title",
      message: "Message",
      alert: true,
    });
    const titleContainer = elementWithClasses(
      document.body,
      modalConfirmTheme.titleContainer
    ) as HTMLElement;
    expect(titleContainer).toBeTruthy();
    expect(titleContainer.querySelector("h2")?.textContent).toBe("Alert title");
    expect(
      document
        .querySelector(".dcf-modal-confirm-body.dcf-modal-alert")
    ).toBeTruthy();

    rerender({
      uid: "confirm-layout",
      title: "",
      message: "Message",
      alert: true,
    });
    expect(
      (
        elementWithClasses(
          document.body,
          modalConfirmTheme.titleContainer
        ) as HTMLElement
      ).querySelector("h2")
    ).toBeNull();
  });

  it("accepts deep-frozen confirm props without mutation", async () => {
    const props = deepFreeze({
      uid: "confirm-frozen",
      title: "Frozen",
      message: "Frozen message",
      data: { uid: "u1", item: "Item", pk: "id" },
      theme: { buttonsGrid: "frozen-grid" },
    });
    const { mountBody } = renderConfirm(props as DecafModalConfirmProps);
    await mountBody();
    expect(
      elementWithClasses(document.body, "frozen-grid")?.classList.contains(
        "frozen-grid"
      )
    ).toBe(true);
    expect(props.data).toEqual({ uid: "u1", item: "Item", pk: "id" });
    expect(props.theme).toEqual({ buttonsGrid: "frozen-grid" });
  });

  it("locks submission with the generated confirmation code and unlocks on match", async () => {
    const { mountBody } = renderConfirm({
      uid: "confirm-code",
      title: "Confirm code",
      requireConfirmCode: true,
    });
    await mountBody();
    const container = elementWithClasses(
      document.body,
      modalConfirmTheme.confirmCodeContainer
    ) as HTMLElement;
    expect(container).toBeTruthy();
    const message = container.querySelector(
      ".dcf-message"
    ) as HTMLElement;
    const code = message.querySelector("strong")?.textContent ?? "";
    expect(code).toMatch(/^[a-z0-9]{6}$/);
    expect(code).toBe(code.toLowerCase());

    const input = container.querySelector("input") as HTMLInputElement;
    expect(input).toBeTruthy();
    expect(input.getAttribute("type")).toBe("text");
    expect(input.getAttribute("autocomplete")).toBe("one-time-code");
    expect(input.getAttribute("maxlength")).toBe(String(code.length));
    const label = container.querySelector("label") as HTMLElement;
    expect(label.textContent?.trim()).toBe("Type confirm code");
    expect(label.getAttribute("for")).toBe(input.id);
    const codeInputTokens = classTokens(modalConfirmTheme.codeInput);
    for (const token of codeInputTokens) {
      expect(input.classList.contains(token)).toBe(true);
    }

    expect(confirmButton()?.disabled).toBe(true);
    fireEvent.input(input, { target: { value: `${code}x` } });
    expect(confirmButton()?.disabled).toBe(true);
    fireEvent.input(input, { target: { value: code } });
    expect(confirmButton()?.disabled).toBe(false);
  });

  it("associates the code message with the input and confirm button only while required", async () => {
    const { mountBody, rerender } = renderConfirm({
      uid: "confirm-code-link",
      title: "Code link",
      requireConfirmCode: true,
    });
    await mountBody();
    const message = document.querySelector(
      ".dcf-confirm-code-container .dcf-message"
    ) as HTMLElement;
    expect(message.id).toBe("confirm-code-link-confirm-code-message");
    const input = document.querySelector(
      ".dcf-confirm-code-container input"
    ) as HTMLInputElement;
    expect(input.getAttribute("aria-describedby")).toBe(message.id);
    expect(confirmButton()?.getAttribute("aria-describedby")).toBe(message.id);
    const inputTokens = input.className.split(/\s+/).filter(Boolean);
    for (const token of [
      "focus:outline-hidden",
      "focus:ring-3",
      "focus:border-primary-500",
    ]) {
      expect(inputTokens).toContain(token);
    }

    rerender({
      uid: "confirm-code-link",
      title: "Code link",
      requireConfirmCode: false,
    });
    expect(document.querySelector(".dcf-confirm-code-container")).toBeNull();
    expect(confirmButton()?.hasAttribute("aria-describedby")).toBe(false);
    expect(confirmButton()?.disabled).toBe(false);
  });

  it("renders the alert OK button and plain cancel and confirm buttons with defaults", async () => {
    const { mountBody, rerender } = renderConfirm({
      uid: "confirm-buttons",
      title: "Buttons",
      message: "Message",
    });
    await mountBody();
    expect(document.querySelectorAll(".dcf-buttons-grid button").length).toBe(2);
    const cancel = cancelButton()!;
    const confirm = confirmButton()!;
    for (const token of classTokens(buttonTheme.color.default.clear)) {
      expect(cancel.classList.contains(token)).toBe(true);
    }
    for (const token of classTokens(buttonTheme.color.danger.solid)) {
      expect(confirm.classList.contains(token)).toBe(true);
    }

    rerender({
      uid: "confirm-buttons",
      title: "Buttons",
      message: "Message",
      alert: true,
    });
    expect(document.querySelectorAll(".dcf-buttons-grid button").length).toBe(1);
    const ok = okButton()!;
    expect(ok).toBeTruthy();
    for (const token of classTokens(buttonTheme.color.primary.solid)) {
      expect(ok.classList.contains(token)).toBe(true);
    }

    rerender({
      uid: "confirm-buttons",
      title: "Buttons",
      message: "Message",
      alert: true,
      buttonColor: "success",
    });
    for (const token of classTokens(buttonTheme.color.success.solid)) {
      expect(okButton()!.classList.contains(token)).toBe(true);
    }
  });

  it("hides the buttons when showCancelButton or showConfirmButton is false", async () => {
    const { mountBody, rerender } = renderConfirm({
      uid: "confirm-hide",
      title: "Hide",
      message: "Message",
    });
    await mountBody();
    rerender({
      uid: "confirm-hide",
      title: "Hide",
      message: "Message",
      showCancelButton: false,
    });
    expect(document.querySelectorAll(".dcf-buttons-grid button").length).toBe(1);
    expect(cancelButton()).toBeUndefined();
    expect(confirmButton()).toBeTruthy();

    rerender({
      uid: "confirm-hide",
      title: "Hide",
      message: "Message",
      showConfirmButton: false,
    });
    expect(document.querySelectorAll(".dcf-buttons-grid button").length).toBe(1);
    expect(confirmButton()).toBeUndefined();
    expect(cancelButton()).toBeTruthy();

    rerender({
      uid: "confirm-hide",
      title: "Hide",
      message: "Message",
      alert: true,
      showConfirmButton: false,
    });
    expect(document.querySelectorAll(".dcf-buttons-grid button").length).toBe(0);
  });

  it("confirms with the modal confirm payload and cancels through handleAction", async () => {
    const data = { uid: "u9", item: "Record", pk: "id" };
    const { mountBody, ion } = renderConfirm({
      uid: "confirm-action",
      title: "Action",
      data,
    });
    await mountBody();
    const dismissSpy = jest.fn().mockResolvedValue(true);
    ion().dismiss = dismissSpy;

    await act(async () => {
      fireEvent.click(confirmButton()!);
    });
    expect(dismissSpy).toHaveBeenCalledWith(
      { role: "confirm", data },
      "confirm"
    );

    dismissSpy.mockClear();
    await act(async () => {
      fireEvent.click(cancelButton()!);
    });
    expect(dismissSpy).toHaveBeenCalledWith(undefined, "cancel");
  });

  it("overrides every confirm theme slot through the theme prop", async () => {
    const combined = { ...modalTheme, ...modalConfirmTheme } as unknown as IModalTheme &
      IModalConfirmTheme;
    const plain = renderConfirm({
      uid: "confirm-override-plain",
      title: "Override",
      message: "Message",
      requireConfirmCode: true,
    });
    await plain.mountBody();
    expectThemeOverrideRendered({
      theme: combined,
      rerender: (override) =>
        plain.rerender({
          theme: override as DecafModalConfirmProps["theme"],
        }),
      container: document.body,
    });
    plain.unmount();

    const alert = renderConfirm({
      uid: "confirm-override-alert",
      title: "Override",
      message: "Message",
      alert: true,
    });
    await alert.mountBody();
    expectThemeOverrideRendered({
      theme: combined,
      rerender: (override) =>
        alert.rerender({
          theme: override as DecafModalConfirmProps["theme"],
        }),
      container: document.body,
    });
  });

  it("walks every icon badge color entry from the theme constant", async () => {
    const { mountBody, rerender } = renderConfirm({
      uid: "confirm-badge-walk",
      title: "Walk",
      message: "Message",
      alert: true,
    });
    await mountBody();
    for (const [color, classes] of Object.entries(
      modalConfirmTheme.iconBadgeColor
    )) {
      rerender({
        uid: "confirm-badge-walk",
        title: "Walk",
        message: "Message",
        alert: true,
        buttonColor: color as ElementColor,
      });
      for (const token of classTokens(classes)) {
        expect([color, token, badge().classList.contains(token)]).toEqual([
          color,
          token,
          true,
        ]);
      }
    }
  });
});
