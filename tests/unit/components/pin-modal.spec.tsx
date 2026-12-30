/**
 * @module tests/unit/components/pin-modal.spec
 * @description Proves the `presentModalPin` helper and the pin modal bridge: tag registration,
 * modal props and globals, the server-safe `undefined`, the default presented adapter, the
 * `awaitDismiss` confirmed code and cancel outcomes, and the modal event handling of
 * `codeCompleteEvent` versus `codeChangeEvent`.
 */
import React from "react";
import { act, cleanup, render, waitFor } from "@testing-library/react";
import type { IDecafModal } from "@decaf-ts/ui-decorators";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import * as modalHelpers from "../../../src/lib/components/modal/modal.helpers";
import * as overlayHost from "../../../src/lib/utils/overlay-host";
import {
  DecafModal,
  type DecafModalHandle,
  type DecafModalProps,
} from "../../../src/lib/components/modal/DecafModal";
import { DecafPin } from "../../../src/lib/components/form-elements/pin/DecafPin";
import { presentModalPin } from "../../../src/lib/components/form-elements/pin/pin-modal";

function fakeAdapter(): IDecafModal {
  return {
    isOpen: true,
    tag: "ngx-decaf-pin",
    globals: {},
  } as unknown as IDecafModal;
}

function renderModalWithHandle() {
  const handleRef = React.createRef<DecafModalHandle>();
  const result = render(
    <RgxServicesProvider>
      <DecafModal handleRef={handleRef} uid="pin-modal-event" />
    </RgxServicesProvider>
  );
  return { ...result, handleRef };
}

describe("presentModalPin", () => {
  afterEach(async () => {
    jest.restoreAllMocks();
    cleanup();
    await new Promise<void>((resolve) => setTimeout(resolve, 200));
    document
      .querySelectorAll("ion-modal")
      .forEach((element) => element.remove());
  });

  it("registers the pin tag and presents ngx-decaf-pin with the modal pin classes and globals", async () => {
    RgxComponentRegistry.clear();
    const adapter = fakeAdapter();
    const spy = jest
      .spyOn(modalHelpers, "presentModal")
      .mockResolvedValue(adapter);
    const props = {
      length: 6,
      mustConfirmCode: true,
      reasonText: "component.pin.intro",
      reasonPosition: "below" as const,
      isCodeHidden: false,
      onlyNumbers: true,
      showIcon: true,
      fill: "solid" as const,
    };
    const modal = await presentModalPin(props);
    expect(modal).toBe(adapter);
    expect(RgxComponentRegistry.get("ngx-decaf-pin")).toBe(DecafPin);
    expect(RgxComponentRegistry.entry("ngx-decaf-pin").kind).toBe("field");
    expect(spy).toHaveBeenCalledTimes(1);
    const [modalProps, options] = spy.mock.calls[0] as [
      DecafModalProps,
      Record<string, unknown>,
    ];
    expect(modalProps.tag).toBe("ngx-decaf-pin");
    expect(modalProps.headerTransparent).toBe(true);
    expect(modalProps.className).toBe("dcf-modal-pin");
    expect(modalProps.globals).toMatchObject({ ...props, alert: false });
    expect(modalProps.globals?.["role"]).toBe("confirm");
    expect(options).toEqual({});
  });

  it("returns undefined without a document", async () => {
    const mountSpy = jest
      .spyOn(overlayHost, "mountOverlay")
      .mockReturnValue(undefined);
    await expect(presentModalPin({ length: 4 })).resolves.toBeUndefined();
    expect(mountSpy).toHaveBeenCalled();
    mountSpy.mockRestore();
  });

  it("returns the presented adapter by default without awaiting dismissal", async () => {
    RgxComponentRegistry.clear();
    let adapter: IDecafModal | undefined;
    await act(async () => {
      adapter = await presentModalPin({ length: 4, mustConfirmCode: true });
    });
    expect(adapter).toBeDefined();
    expect(adapter!.isOpen).toBe(true);
    expect(adapter!.tag).toBe("ngx-decaf-pin");
    expect(adapter!.globals?.["role"]).toBe("confirm");
    expect(adapter!.globals?.["alert"]).toBe(false);
    expect(adapter!.globals?.["length"]).toBe(4);
    await act(async () => {
      await adapter!.handleWillDismiss({ detail: { data: "done" } });
    });
    await waitFor(() => expect(document.querySelector("ion-modal")).toBeNull());
  });

  it("resolves the confirmed code when awaitDismiss is true", async () => {
    RgxComponentRegistry.clear();
    let captured: DecafModalProps | undefined;
    jest
      .spyOn(modalHelpers, "presentModal")
      .mockImplementation(async (props?: DecafModalProps) => {
        captured = props;
        return fakeAdapter();
      });
    const pending = presentModalPin({ length: 4, mustConfirmCode: true }, true);
    expect(captured).toBeDefined();
    captured!.onWillDismiss?.({ role: "confirm", data: "4321" });
    await expect(pending).resolves.toBe("4321");
  });

  it("resolves undefined when awaitDismiss is true and the modal is cancelled", async () => {
    RgxComponentRegistry.clear();
    let captured: DecafModalProps | undefined;
    jest
      .spyOn(modalHelpers, "presentModal")
      .mockImplementation(async (props?: DecafModalProps) => {
        captured = props;
        return fakeAdapter();
      });
    const pending = presentModalPin({ length: 4, mustConfirmCode: true }, true);
    expect(captured).toBeDefined();
    captured!.onWillDismiss?.({ role: "cancel", data: undefined });
    await expect(pending).resolves.toBeUndefined();
  });

  it("confirms the modal with the code when codeCompleteEvent carries data", async () => {
    const { handleRef } = renderModalWithHandle();
    const confirmSpy = jest.fn().mockResolvedValue(undefined);
    const cancelSpy = jest.fn().mockResolvedValue(undefined);
    handleRef.current!.confirm = confirmSpy;
    handleRef.current!.cancel = cancelSpy;
    await act(async () => {
      await handleRef.current!.handleEvent({
        component: "DecafPin",
        name: "codeCompleteEvent",
        code: "1234",
        data: "1234",
      });
    });
    expect(confirmSpy).toHaveBeenCalledTimes(1);
    expect(confirmSpy.mock.calls[0][0]).toMatchObject({ data: "1234" });
    expect(cancelSpy).not.toHaveBeenCalled();
  });

  it("ignores a data-less codeChangeEvent in the modal", async () => {
    const { handleRef } = renderModalWithHandle();
    const confirmSpy = jest.fn().mockResolvedValue(undefined);
    const cancelSpy = jest.fn().mockResolvedValue(undefined);
    handleRef.current!.confirm = confirmSpy;
    handleRef.current!.cancel = cancelSpy;
    await act(async () => {
      await handleRef.current!.handleEvent({
        component: "DecafPin",
        name: "codeChangeEvent",
        code: "1",
      });
    });
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(cancelSpy).not.toHaveBeenCalled();
  });
});
