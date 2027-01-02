/**
 * @module tests/unit/components/modal-form-submit.spec
 * @description Real repository contract for forms hosted inside {@link DecafModal}:
 * `DecafCrudForm` and `DecafCrudWizard` persistence outcomes reach the modal through
 * `onListen`, confirming with the saved record or cancelling on failure and veto, while
 * the wizard's `pageEvent` never dismisses it.
 */
import React from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { pk } from "@decaf-ts/core";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import {
  uielement,
  uihandlers,
  uimodel,
  uipageprop,
  uisteppedmodel,
} from "@decaf-ts/ui-decorators";
import { DecafModal, type DecafModalProps } from "../../../src/lib/components/modal/DecafModal";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import {
  getDbAdapter,
  provideDecafDbAdapter,
} from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { getRgxToast } from "../../../src/lib/utils/RgxToast";

@model()
@uimodel("ngx-decaf-crud-form")
class ModalFormRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<ModalFormRecord> = {}) {
    super(args);
  }
}

@model()
@uimodel("ngx-decaf-crud-form")
@uihandlers({ beforeCreate: () => false })
class ModalVetoFormRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<ModalVetoFormRecord> = {}) {
    super(args);
  }
}

const beforeCreateCalls: string[] = [];

@model()
@uimodel("ngx-decaf-crud-form")
@uihandlers({
  beforeCreate: (model: Model) => {
    beforeCreateCalls.push("beforeCreate");
    return model;
  },
})
class ModalBeforeCreateFormRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<ModalBeforeCreateFormRecord> = {}) {
    super(args);
  }
}

class ModalRenderOnlyProbe {
  render(): void {
    // render hook only; never a submit event name
  }
}

@model()
@uimodel("ngx-decaf-crud-form")
@uihandlers({ render: ModalRenderOnlyProbe })
class ModalRenderOnlyFormRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<ModalRenderOnlyFormRecord> = {}) {
    super(args);
  }
}

/** @description Class submit handler that owns persistence through the model host node. */
class ModalSubmitProbeHandler {
  /**
   * @description Persists the submit through the host `submit` pipeline.
   * @param {Record<string, unknown>} event - Submit event envelope.
   * @param {unknown} [data] - Form data supplied by the dispatch.
   * @return {Promise<void>} Resolves after the transaction pipeline finishes.
   */
  async SubmitEvent(
    this: {
      submit?: (
        event: unknown,
        repository?: unknown,
        redirect?: boolean
      ) => Promise<unknown>;
    },
    event: Record<string, unknown>,
    data?: unknown
  ): Promise<void> {
    await this.submit?.(
      { ...event, data: event["data"] ?? data },
      undefined,
      true
    );
  }
}

@model()
@uimodel("ngx-decaf-crud-form")
@uihandlers({ SubmitEvent: ModalSubmitProbeHandler })
class ModalHandlerFormRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<ModalHandlerFormRecord> = {}) {
    super(args);
  }
}

@uisteppedmodel(
  "ngx-decaf-crud-wizard",
  [
    { title: "Step 1", description: "Name" },
    { title: "Step 2", description: "Email" },
  ],
  true
)
@model()
class ModalWizardRecord extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  @uipageprop(1)
  name!: string;

  @required()
  @uielement("ngx-decaf-crud-field", { label: "Email", type: "text" })
  @uipageprop(2)
  email!: string;

  constructor(args: ModelArg<ModalWizardRecord> = {}) {
    super(args);
  }
}

interface MountedModal extends HTMLElement {
  dismiss: (data?: unknown, role?: string) => Promise<boolean>;
}

let counter = 0;

function uniqueName(prefix: string): string {
  counter += 1;
  return `${prefix} ${counter}`;
}

function fieldInput(name: string): HTMLInputElement {
  const input = document.querySelector(
    `[data-name="${name}"] input`
  ) as HTMLInputElement | null;
  expect(input).toBeTruthy();
  return input as HTMLInputElement;
}

function activeStep(): string | null | undefined {
  return document
    .querySelector("[aria-current='step']")
    ?.textContent?.trim();
}

async function renderAndMount(props: DecafModalProps): Promise<MountedModal> {
  render(
    <RgxServicesProvider>
      <DecafModal isOpen {...props} />
    </RgxServicesProvider>
  );
  const el = document.querySelector("ion-modal") as MountedModal;
  await act(async () => {
    el.dispatchEvent(new CustomEvent("ionMount"));
  });
  await waitFor(() =>
    expect(document.querySelector(".dcf-modal-panel")).toBeTruthy()
  );
  return el;
}

async function persistedRecords<M extends Model>(
  name: string
): Promise<M[]> {
  return (await getModelAndRepository(name)!.repository
    .select()
    .execute()) as M[];
}

describe("DecafModal form submit parity", () => {
  beforeAll(() => {
    registerDefaultComponents();
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "modal-form-submit",
    });
  });

  beforeEach(() => {
    jest.spyOn(getRgxToast(), "success").mockResolvedValue(undefined);
    jest
      .spyOn(getRgxToast(), "error")
      .mockResolvedValue(undefined as never);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    cleanup();
    document.querySelectorAll("ion-modal").forEach((el) => el.remove());
  });

  it("confirms the modal with the persisted record on a crud-form submit", async () => {
    const name = uniqueName("modal form");
    const modal = await renderAndMount({
      uid: "modal-form-success",
      model: new ModalFormRecord({}),
      globals: { operation: "create" },
    });
    const dismiss = jest.fn().mockResolvedValue(true);
    modal.dismiss = dismiss;

    const input = fieldInput("name");
    fireEvent.change(input, { target: { value: name } });
    const form = document.querySelector(
      "form[data-testid='crud-form']"
    ) as HTMLFormElement;
    expect(form).toBeTruthy();
    await act(async () => {
      fireEvent.submit(form);
    });

    await waitFor(() => expect(dismiss).toHaveBeenCalledTimes(1));
    const saved = (
      await persistedRecords<ModalFormRecord>(ModalFormRecord.name)
    ).find((record) => record.name === name);
    expect(saved).toBeTruthy();
    expect(dismiss.mock.calls[0]).toEqual([saved, "confirm"]);
  });

  it("cancels the modal when crud-form persistence fails", async () => {
    const name = uniqueName("modal form failure");
    const adapter = getDbAdapter() as unknown as {
      create: (...args: unknown[]) => Promise<unknown>;
    };
    jest
      .spyOn(adapter, "create")
      .mockRejectedValueOnce(new Error("modal persistence failed"));
    const modal = await renderAndMount({
      uid: "modal-form-failure",
      model: new ModalFormRecord({}),
      globals: { operation: "create" },
    });
    const dismiss = jest.fn().mockResolvedValue(true);
    modal.dismiss = dismiss;

    fireEvent.change(fieldInput("name"), { target: { value: name } });
    const form = document.querySelector(
      "form[data-testid='crud-form']"
    ) as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(form);
    });

    await waitFor(() => expect(dismiss).toHaveBeenCalledTimes(1));
    expect(dismiss.mock.calls[0]).toEqual([undefined, "cancel"]);
    const records = await persistedRecords<ModalFormRecord>(
      ModalFormRecord.name
    );
    expect(records.map((record) => record.name)).not.toContain(name);
  });

  it("persists and runs the hook when beforeCreate is the only declared handler", async () => {
    beforeCreateCalls.length = 0;
    const name = uniqueName("modal beforeCreate");
    const modal = await renderAndMount({
      uid: "modal-before-create",
      model: new ModalBeforeCreateFormRecord({}),
      globals: { operation: "create" },
    });
    const dismiss = jest.fn().mockResolvedValue(true);
    modal.dismiss = dismiss;

    fireEvent.change(fieldInput("name"), { target: { value: name } });
    const form = document.querySelector(
      "form[data-testid='crud-form']"
    ) as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(form);
    });

    await waitFor(() => expect(dismiss).toHaveBeenCalledTimes(1));
    expect(beforeCreateCalls).toContain("beforeCreate");
    const saved = (
      await persistedRecords<ModalBeforeCreateFormRecord>(
        ModalBeforeCreateFormRecord.name
      )
    ).find((record) => record.name === name);
    expect(saved).toBeTruthy();
    expect(dismiss.mock.calls[0]).toEqual([saved, "confirm"]);
  });

  it("persists when render is the only declared handler", async () => {
    const name = uniqueName("modal render only");
    const modal = await renderAndMount({
      uid: "modal-render-only",
      model: new ModalRenderOnlyFormRecord({}),
      globals: { operation: "create" },
    });
    const dismiss = jest.fn().mockResolvedValue(true);
    modal.dismiss = dismiss;

    fireEvent.change(fieldInput("name"), { target: { value: name } });
    const form = document.querySelector(
      "form[data-testid='crud-form']"
    ) as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(form);
    });

    await waitFor(() => expect(dismiss).toHaveBeenCalledTimes(1));
    const saved = (
      await persistedRecords<ModalRenderOnlyFormRecord>(
        ModalRenderOnlyFormRecord.name
      )
    ).find((record) => record.name === name);
    expect(saved).toBeTruthy();
    expect(dismiss.mock.calls[0]).toEqual([saved, "confirm"]);
  });

  it("cancels the modal when a before-hook vetoes crud-form persistence", async () => {
    const name = uniqueName("modal form veto");
    const modal = await renderAndMount({
      uid: "modal-form-veto",
      model: new ModalVetoFormRecord({}),
      globals: { operation: "create" },
    });
    const dismiss = jest.fn().mockResolvedValue(true);
    modal.dismiss = dismiss;

    fireEvent.change(fieldInput("name"), { target: { value: name } });
    const form = document.querySelector(
      "form[data-testid='crud-form']"
    ) as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(form);
    });

    await waitFor(() => expect(dismiss).toHaveBeenCalledTimes(1));
    expect(dismiss.mock.calls[0]).toEqual([undefined, "cancel"]);
    const records = await persistedRecords<ModalVetoFormRecord>(
      ModalVetoFormRecord.name
    );
    expect(records.map((record) => record.name)).not.toContain(name);
  });

  it("confirms the modal when a submit handler class persists through the host node", async () => {
    const name = uniqueName("modal handler form");
    const modal = await renderAndMount({
      uid: "modal-handler-success",
      model: new ModalHandlerFormRecord({}),
      globals: { operation: "create" },
    });
    const dismiss = jest.fn().mockResolvedValue(true);
    modal.dismiss = dismiss;

    fireEvent.change(fieldInput("name"), { target: { value: name } });
    const form = document.querySelector(
      "form[data-testid='crud-form']"
    ) as HTMLFormElement;
    await act(async () => {
      fireEvent.submit(form);
    });

    await waitFor(() => expect(dismiss).toHaveBeenCalledTimes(1));
    const saved = (
      await persistedRecords<ModalHandlerFormRecord>(
        ModalHandlerFormRecord.name
      )
    ).find((record) => record.name === name);
    expect(saved).toBeTruthy();
    expect(dismiss.mock.calls[0]).toEqual([saved, "confirm"]);
  });

  it("keeps the modal open on wizard Next and Back and confirms on the final submit", async () => {
    const name = uniqueName("modal wizard");
    const email = `wizard-${counter}@example.com`;
    const modal = await renderAndMount({
      uid: "modal-wizard-route",
      model: new ModalWizardRecord({}),
      globals: { operation: "create" },
    });
    const dismiss = jest.fn().mockResolvedValue(true);
    modal.dismiss = dismiss;

    expect(activeStep()).toBe("1");
    fireEvent.change(fieldInput("name"), { target: { value: name } });
    fireEvent.click(
      document.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement
    );
    await waitFor(() => expect(activeStep()).toBe("2"));
    expect(dismiss).not.toHaveBeenCalled();

    fireEvent.click(
      document.querySelector(".dcf-crud-wizard-back") as HTMLButtonElement
    );
    await waitFor(() => expect(activeStep()).toBe("1"));
    expect(dismiss).not.toHaveBeenCalled();

    fireEvent.click(
      document.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement
    );
    await waitFor(() => expect(activeStep()).toBe("2"));
    expect(dismiss).not.toHaveBeenCalled();

    fireEvent.change(fieldInput("email"), { target: { value: email } });
    await act(async () => {
      fireEvent.click(
        document.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement
      );
    });

    await waitFor(() => expect(dismiss).toHaveBeenCalledTimes(1));
    const saved = (
      await persistedRecords<ModalWizardRecord>(ModalWizardRecord.name)
    ).find((record) => record.name === name);
    expect(saved).toBeTruthy();
    expect(saved?.email).toBe(email);
    expect(dismiss.mock.calls[0]).toEqual([saved, "confirm"]);
  });

  it("cancels the modal when the wizard final submit fails to persist", async () => {
    const name = uniqueName("modal wizard failure");
    const adapter = getDbAdapter() as unknown as {
      create: (...args: unknown[]) => Promise<unknown>;
    };
    jest
      .spyOn(adapter, "create")
      .mockRejectedValueOnce(new Error("wizard persistence failed"));
    const modal = await renderAndMount({
      uid: "modal-wizard-failure",
      model: new ModalWizardRecord({}),
      globals: { operation: "create" },
    });
    const dismiss = jest.fn().mockResolvedValue(true);
    modal.dismiss = dismiss;

    fireEvent.change(fieldInput("name"), { target: { value: name } });
    fireEvent.click(
      document.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement
    );
    await waitFor(() => expect(activeStep()).toBe("2"));
    fireEvent.change(fieldInput("email"), {
      target: { value: "wizard-failure@example.com" },
    });
    await act(async () => {
      fireEvent.click(
        document.querySelector(".dcf-crud-wizard-next") as HTMLButtonElement
      );
    });

    await waitFor(() => expect(dismiss).toHaveBeenCalledTimes(1));
    expect(dismiss.mock.calls[0]).toEqual([undefined, "cancel"]);
  });
});
