/**
 * @module tests/unit/hooks/useRgxForm.spec
 * @description Form hook: operation rules, group resolution, submit payload and reset navigation.
 */
import React from "react";
import { act, renderHook } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../../src/lib/engine/form-controls";
import { RgxFormService } from "../../../src/lib/engine/RgxFormService";
import type { ICrudFormEvent, IRgxNode } from "../../../src/lib/engine/interfaces";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import {
  resolveSubmitEventName,
  useRgxForm,
  type IRgxFormOptions,
} from "../../../src/lib/hooks/useRgxForm";

function requiredValidator(control: { value: unknown }) {
  return control.value ? null : { required: true };
}

describe("useRgxForm", () => {
  it("reports form operation and resolves the active form group index", () => {
    const group = new RgxFormGroup({ name: new RgxFormControl("x") });
    const { result, rerender } = renderHook(
      (options: IRgxFormOptions) => useRgxForm(options),
      { initialProps: { formGroup: group, operation: OperationKeys.CREATE } }
    );
    expect(result.current.isFormOperation).toBe(true);
    expect(result.current.formGroup).toBe(group);
    expect(result.current.getFormArrayIndex(0)).toBe(group);
    expect(result.current.activeFormGroup).toBe(group);
    expect(result.current.activeFormGroupIndex).toBe(0);

    rerender({ formGroup: group, operation: OperationKeys.UPDATE });
    expect(result.current.isFormOperation).toBe(true);

    for (const operation of [OperationKeys.READ, OperationKeys.DELETE]) {
      rerender({ formGroup: group, operation });
      expect(result.current.isFormOperation).toBe(false);
      expect(result.current.formGroup).toBeUndefined();
    }

    const first = new RgxFormGroup({ name: new RgxFormControl("a") });
    const second = new RgxFormGroup({ name: new RgxFormControl("b") });
    const array = new RgxFormArray([first, second]);
    const arrayHook = renderHook(() =>
      useRgxForm({
        formGroup: array,
        operation: OperationKeys.UPDATE,
        activeFormGroupIndex: 1,
      })
    );
    expect(arrayHook.result.current.activeFormGroup).toBe(second);
    expect(arrayHook.result.current.getFormArrayIndex(0)).toBe(first);

    const disabled = new RgxFormGroup({ name: new RgxFormControl("x") });
    disabled.disable();
    const multipleHook = renderHook(() =>
      useRgxForm({ formGroup: disabled, multiple: true })
    );
    expect(multipleHook.result.current.getFormArrayIndex(0)).toBeUndefined();
    expect(disabled.disabled).toBe(true);
  });

  it("resolves only the own form group at childOf and rejects missing or wrong shape paths", () => {
    const rows = new RgxFormArray([
      new RgxFormGroup({ value: new RgxFormControl("") }),
    ]);
    const single = new RgxFormGroup({ value: new RgxFormControl("") });
    const nested = new RgxFormGroup({ rows, single });
    const root = new RgxFormGroup({
      epi: nested,
      other: new RgxFormGroup({}),
    });
    const { result } = renderHook(() => useRgxForm({ formGroup: root }));

    expect(result.current.resolveOwnFormGroup(root, "epi.rows", true)).toBe(
      rows
    );
    expect(result.current.resolveOwnFormGroup(root, "epi.single", false)).toBe(
      single
    );
    expect(
      result.current.resolveOwnFormGroup(root, "epi.single", true)
    ).toBeUndefined();
    expect(
      result.current.resolveOwnFormGroup(root, "epi.missing", true)
    ).toBeUndefined();
    expect(result.current.resolveOwnFormGroup(root, undefined, false)).toBeUndefined();
    expect(result.current.resolveOwnFormGroup(rows, "any", true)).toBe(rows);
  });

  it("validates on submit and blocks invalid forms returning false", async () => {
    const control = new RgxFormControl("", {
      validators: [requiredValidator],
    });
    const form = new RgxFormGroup({ name: control });
    const emit = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const onSubmit = jest.fn();
    const enableSpy = jest.spyOn(RgxFormService, "enableAllGroupControls");
    const { result } = renderHook(() =>
      useRgxForm({ formGroup: form, node, onSubmit })
    );

    let outcome: boolean | void;
    await act(async () => {
      outcome = await result.current.submit();
    });
    expect(outcome).toBe(false);
    expect(control.touched).toBe(true);
    expect(control.dirty).toBe(true);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(emit).not.toHaveBeenCalled();
    expect(enableSpy).toHaveBeenCalledWith(form);

    act(() => control.setValue("Ada"));
    await act(async () => {
      outcome = await result.current.submit();
    });
    expect(outcome).not.toBe(false);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(emit).toHaveBeenCalledTimes(1);
    enableSpy.mockRestore();
  });

  it("emits the submit event once with data role handler and modelId when not create", async () => {
    const form = new RgxFormGroup({
      name: new RgxFormControl("  Ada Lovelace "),
    });
    const emit = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const handler = jest.fn();
    const handlers = { SubmitEvent: handler };
    const onSubmit = jest.fn();
    const { result, rerender } = renderHook(
      (options: IRgxFormOptions) => useRgxForm(options),
      {
        initialProps: {
          formGroup: form,
          node,
          handlers,
          onSubmit,
          operation: OperationKeys.CREATE,
          componentName: "FormOne",
        } as IRgxFormOptions,
      }
    );

    await act(async () => {
      await result.current.submit();
    });
    expect(emit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const payload = emit.mock.calls[0][1] as ICrudFormEvent;
    expect(payload).toMatchObject({
      data: { name: "Ada Lovelace" },
      component: "FormOne",
      name: "SubmitEvent",
      role: OperationKeys.CREATE,
      handler,
      handlers,
    });
    expect(payload).not.toHaveProperty("modelId");
    expect(onSubmit.mock.calls[0][0]).toBe(payload);

    emit.mockClear();
    onSubmit.mockClear();
    rerender({
      formGroup: form,
      node,
      handlers,
      onSubmit,
      operation: OperationKeys.UPDATE,
      modelId: 42,
      componentName: "FormOne",
    });
    await act(async () => {
      await result.current.submit();
    });
    expect(emit).toHaveBeenCalledTimes(1);
    const updatePayload = emit.mock.calls[0][1] as ICrudFormEvent;
    expect(updatePayload).toMatchObject({
      role: OperationKeys.UPDATE,
      modelId: 42,
      handler,
      handlers,
    });
  });

  it("resolves the submit event name and ignores known non-submit handler keys", async () => {
    const handler = jest.fn();
    expect(resolveSubmitEventName(undefined, undefined, { beforeCreate: handler })).toBe(
      "SubmitEvent"
    );
    expect(
      resolveSubmitEventName(undefined, undefined, { afterCreate: handler })
    ).toBe("SubmitEvent");
    expect(resolveSubmitEventName(undefined, undefined, { render: handler })).toBe(
      "SubmitEvent"
    );
    expect(resolveSubmitEventName(undefined, undefined, { ClickEvent: handler })).toBe(
      "SubmitEvent"
    );
    expect(resolveSubmitEventName(undefined, undefined, { persistDraft: handler })).toBe(
      "persistDraft"
    );
    expect(
      resolveSubmitEventName(undefined, "save", { persistDraft: handler })
    ).toBe("save");
    expect(
      resolveSubmitEventName(undefined, undefined, { login: handler, other: handler })
    ).toBe("login");
    expect(
      resolveSubmitEventName("explicit", "save", { persistDraft: handler })
    ).toBe("explicit");
    expect(resolveSubmitEventName(undefined, undefined, undefined)).toBe("SubmitEvent");

    const form = new RgxFormGroup({ name: new RgxFormControl("Ada") });
    const emit = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const onSubmit = jest.fn();
    const { result } = renderHook(() =>
      useRgxForm({
        formGroup: form,
        node,
        onSubmit,
        handlers: { beforeCreate: handler },
      })
    );
    await act(async () => {
      await result.current.submit();
    });
    const payload = emit.mock.calls[0][1] as ICrudFormEvent;
    expect(payload.name).toBe("SubmitEvent");
    expect(payload.handler).toBeUndefined();
  });

  it("resets an editable form and emits cancel for a modal child", () => {
    const router = new RgxRouterService();
    const backSpy = jest.spyOn(router, "backToLastPage").mockImplementation(() => undefined);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RgxServicesProvider routerService={router}>
        {children}
      </RgxServicesProvider>
    );

    const control = new RgxFormControl("value");
    const form = new RgxFormGroup({ name: control });
    control.markAsTouched();
    control.setValue("changed");
    const editable = renderHook(
      () =>
        useRgxForm({
          formGroup: form,
          operation: OperationKeys.UPDATE,
          allowClear: true,
        }),
      { wrapper }
    );
    act(() => {
      editable.result.current.handleReset();
    });
    expect(control.value).toBe("");
    expect(control.pristine).toBe(true);
    expect(control.untouched).toBe(true);
    expect(control.errors).toBeNull();
    expect(backSpy).not.toHaveBeenCalled();

    const emit = jest.fn();
    const node = { emit } as unknown as IRgxNode;
    const cancelHandler = jest.fn();
    const handlers = { cancel: cancelHandler };
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    const modal = renderHook(
      () =>
        useRgxForm({
          formGroup: new RgxFormGroup({}),
          node,
          handlers,
          onSubmit,
          onCancel,
          isModalChild: true,
          componentName: "ModalForm",
        }),
      { wrapper }
    );
    act(() => {
      modal.result.current.handleReset();
    });
    expect(emit).toHaveBeenCalledTimes(1);
    expect(emit.mock.calls[0][0]).toBe("submitEvent");
    expect(emit.mock.calls[0][1]).toMatchObject({
      data: null,
      component: "ModalForm",
      name: "cancel",
      role: OperationKeys.CREATE,
      handler: cancelHandler,
      handlers,
    });
    expect(onCancel).toHaveBeenCalledTimes(1);
    backSpy.mockRestore();
  });

  it("navigates back when reset is not allowed on the form", () => {
    const router = new RgxRouterService();
    const backSpy = jest.spyOn(router, "backToLastPage").mockImplementation(() => undefined);
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <RgxServicesProvider routerService={router}>
        {children}
      </RgxServicesProvider>
    );
    const form = new RgxFormGroup({ name: new RgxFormControl("x") });
    const { result, rerender } = renderHook(
      (options: IRgxFormOptions) => useRgxForm(options),
      {
        wrapper,
        initialProps: {
          formGroup: form,
          operation: OperationKeys.CREATE,
          allowClear: false,
        } as IRgxFormOptions,
      }
    );
    act(() => {
      result.current.handleReset();
    });
    expect(backSpy).toHaveBeenCalledTimes(1);

    rerender({
      formGroup: form,
      operation: OperationKeys.READ,
      allowClear: true,
    });
    act(() => {
      result.current.handleReset();
    });
    expect(backSpy).toHaveBeenCalledTimes(2);
    backSpy.mockRestore();
  });
});
