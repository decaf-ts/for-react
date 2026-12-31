/**
 * @module tests/unit/components/modal-helpers.spec
 * @description Proves the modal presentation helpers: `presentModal` defaults and adapter
 * surface, host cleanup on dismissal, the server-safe `undefined`, and the confirm/alert builders.
 */
import { act, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { IDecafModal } from "@decaf-ts/ui-decorators";
import {
  presentModal,
  presentModalAlert,
  presentModalConfirm,
} from "../../../src/lib/components/modal/modal.helpers";
import * as overlayHost from "../../../src/lib/utils/overlay-host";
import type { ActionRole } from "../../../src/lib/shared/types";

async function dismiss(adapter: IDecafModal): Promise<void> {
  await act(async () => {
    await adapter.handleWillDismiss({ detail: { data: "done" } });
  });
  await waitFor(() => expect(document.querySelector("ion-modal")).toBeNull());
}

describe("modal presentation helpers", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    cleanup();
    await new Promise<void>((resolve) => setTimeout(resolve, 200));
    document
      .querySelectorAll("ion-modal")
      .forEach((element) => element.remove());
  });

  it("presentModal defaults globals.operation to create and returns the presented adapter", async () => {
    let adapter: IDecafModal | undefined;
    await act(async () => {
      adapter = await presentModal({
        uid: "helper-create",
        title: "Helper",
        globals: {},
      });
    });
    expect(adapter).toBeDefined();
    expect(adapter!.isOpen).toBe(true);
    expect(adapter!.title).toBe("Helper");
    expect(adapter!.globals?.["operation"]).toBe(OperationKeys.CREATE);
    expect(adapter!.globals?.["isModalChild"]).toBe(true);
    expect(adapter!.modal).toBeTruthy();
    expect((adapter!.modal as HTMLElement).tagName).toBe("ION-MODAL");
    await dismiss(adapter!);
  });

  it("presentModal exposes every IDecafModal member and unmounts the host once dismissed", async () => {
    const before = new Set(Array.from(document.body.children));
    let adapter: IDecafModal | undefined;
    await act(async () => {
      adapter = await presentModal({
        uid: "helper-members",
        title: "Members",
        tag: "ngx-decaf-unregistered-tag",
        globals: { operation: "read" },
      });
    });
    expect(adapter).toBeDefined();
    const host = Array.from(document.body.children).find(
      (element) =>
        !before.has(element) && element.tagName === "DIV"
    ) as HTMLElement;
    expect(host).toBeTruthy();
    for (const name of [
      "isOpen",
      "title",
      "tag",
      "options",
      "globals",
      "inlineContent",
      "inlineContentPosition",
      "fullscreen",
      "expandable",
      "borders",
      "lightBox",
      "headerTransparent",
      "headerBackground",
      "showHeader",
      "showCloseButton",
      "expanded",
      "iconColor",
      "modal",
      "prepare",
      "present",
      "create",
      "cancel",
      "confirm",
      "handleEvent",
      "handleWillDismiss",
      "handleExpandToggle",
      "willDismissEvent",
    ]) {
      expect([name, name in (adapter as unknown as Record<string, unknown>)]).toEqual([
        name,
        true,
      ]);
    }
    for (const method of [
      "prepare",
      "present",
      "create",
      "cancel",
      "confirm",
      "handleEvent",
      "handleWillDismiss",
      "handleExpandToggle",
    ]) {
      expect([method, typeof (adapter as unknown as Record<string, unknown>)[method]]).toEqual([
        method,
        "function",
      ]);
    }
    expect(typeof adapter!.willDismissEvent.emit).toBe("function");
    expect(adapter!.globals?.["operation"]).toBe("read");
    expect(adapter!.tag).toBe("ngx-decaf-unregistered-tag");

    await dismiss(adapter!);
    expect(host.isConnected).toBe(false);
  });

  it("presentModal returns undefined without document", async () => {
    const mountSpy = jest
      .spyOn(overlayHost, "mountOverlay")
      .mockReturnValue(undefined);
    await expect(presentModal({ uid: "helper-server" })).resolves.toBeUndefined();
    mountSpy.mockRestore();
  });

  it("presentModalConfirm builds the confirm modal with the confirm classes and no transparent header", async () => {
    let adapter: IDecafModal | undefined;
    await act(async () => {
      adapter = await presentModalConfirm(
        {
          data: { uid: "u1", item: "User", pk: "id" },
          title: "Delete User",
          message: "Confirm action?",
        },
        "delete" as ActionRole
      );
    });
    expect(adapter).toBeDefined();
    expect(adapter!.tag).toBe("ngx-decaf-modal-confirm");
    expect(adapter!.headerTransparent).not.toBe(true);
    expect(adapter!.globals?.["alert"]).toBe(false);
    expect(adapter!.globals?.["role"]).toBe("delete");
    expect(adapter!.globals?.["data"]).toEqual({
      uid: "u1",
      item: "User",
      pk: "id",
    });
    expect(adapter!.globals?.["operation"]).toBe(OperationKeys.CREATE);
    const element = adapter!.modal as HTMLElement;
    expect(element.classList.contains("dcf-modal-confirm")).toBe(true);
    expect(element.classList.contains("dcf-delete")).toBe(true);
    await waitFor(() =>
      expect(
        document.querySelector(
          "ion-modal.dcf-modal-confirm section.dcf-modal-body .dcf-modal-confirm-body"
        )
      ).toBeTruthy()
    );
    const body = document.querySelector(
      "ion-modal.dcf-modal-confirm section.dcf-modal-body .dcf-modal-confirm-body"
    ) as HTMLElement;
    expect(body.textContent).toContain("Delete User");
    expect(body.textContent).toContain("Confirm action?");
    expect(body.querySelector(".dcf-icon-badge")).toBeTruthy();
    expect(body.classList.contains("dcf-modal-alert")).toBe(false);
    const buttons = Array.from(
      body.querySelectorAll(".dcf-buttons-grid button")
    ) as HTMLButtonElement[];
    expect(buttons.length).toBe(2);
    const titles = Array.from(
      document.querySelectorAll(
        "ion-modal.dcf-modal-confirm h2, ion-modal.dcf-modal-confirm h3"
      )
    ).filter((heading) => heading.textContent?.includes("Delete User"));
    expect(titles.length).toBe(1);

    const dismissSpy = jest.fn().mockResolvedValue(true);
    (element as unknown as { dismiss: jest.Mock }).dismiss = dismissSpy;
    await act(async () => {
      fireEvent.click(buttons[1]);
    });
    expect(dismissSpy).toHaveBeenCalledWith(
      { role: "confirm", data: { uid: "u1", item: "User", pk: "id" } },
      "confirm"
    );
    await dismiss(adapter!);
  });

  it("presentModalAlert builds the alert modal with the alert shape and close default role", async () => {
    let adapter: IDecafModal | undefined;
    await act(async () => {
      adapter = await presentModalAlert({
        data: { uid: "u1" },
        title: "Alert title",
        message: "Alert action?",
      });
    });
    expect(adapter).toBeDefined();
    expect(adapter!.tag).toBe("ngx-decaf-modal-confirm");
    expect(adapter!.headerTransparent).toBe(true);
    expect(adapter!.showCloseButton).toBe(true);
    expect(adapter!.globals?.["alert"]).toBe(true);
    expect(adapter!.globals?.["role"]).toBe("close");
    expect(adapter!.globals?.["operation"]).toBe(OperationKeys.CREATE);
    const element = adapter!.modal as HTMLElement;
    expect(element.classList.contains("dcf-modal-confirm")).toBe(true);
    expect(element.classList.contains("dcf-modal-alert")).toBe(true);
    expect(element.classList.contains("dcf-close")).toBe(true);
    await waitFor(() =>
      expect(
        document.querySelector(
          "ion-modal.dcf-modal-confirm.dcf-modal-alert section.dcf-modal-body .dcf-modal-confirm-body"
        )
      ).toBeTruthy()
    );
    const body = document.querySelector(
      "ion-modal.dcf-modal-confirm.dcf-modal-alert section.dcf-modal-body .dcf-modal-confirm-body"
    ) as HTMLElement;
    expect(body.textContent).toContain("Alert title");
    expect(body.textContent).toContain("Alert action?");
    expect(body.querySelector(".dcf-icon-badge")).toBeTruthy();
    expect(body.classList.contains("dcf-modal-alert")).toBe(true);
    const buttons = Array.from(
      body.querySelectorAll(".dcf-buttons-grid button")
    ) as HTMLButtonElement[];
    expect(buttons.length).toBe(1);
    await dismiss(adapter!);
  });
});
