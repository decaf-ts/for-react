/**
 * @module tests/unit/engine/contract/node-change-dispatch.spec
 * @description Contract for node-scoped change dispatch and sibling lookup.
 * @summary Ported from the for-angular contract: a resolved callback in the emitting node's
 * own `events`/`handlers` registries runs bound to that node and consumes the emission (both
 * `ComponentEventNames.CHANGE` and raw `changeEvent` spellings), the controlling field toggles
 * a sibling's `visibility` in both directions, unhandled changes still bubble to the session
 * sink, and submit outputs are never node-dispatched.
 */
import React, { useCallback, useState, useSyncExternalStore } from "react";
import { fireEvent, render } from "@testing-library/react";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  uielement,
  uihandlers,
  uimodel,
  uion,
} from "@decaf-ts/ui-decorators";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { useRenderTree } from "../../../../src/lib/hooks/useRenderTree";
import { ComponentEventNames } from "../../../../src/lib/engine/constants";
import type { RgxFormControl } from "../../../../src/lib/engine/form-controls";
import type {
  IRgxNodeEvent,
  IRgxRenderResult,
} from "../../../../src/lib/engine/interfaces";

/** @description Recorded node change handler calls. */
const changeCalls: Array<{
  boundToNode: boolean;
  name: string;
  value: unknown;
}> = [];
/** @description Recorded raw-key change handler calls. */
const rawCalls: Array<{ name: string; value: unknown }> = [];
/** @description Count of node submit-key handler calls; must stay empty. */
let nodeSubmitCalls = 0;
/** @description Count of root-owned submit handling. */
let rootSubmitCalls = 0;
/** @description Events bubbled through the session sink. */
let bubbled: IRgxNodeEvent[] = [];

/**
 * @description Toggles the sibling fields through the controlling field node.
 * @summary Bound to the emitting field node by the engine; uses `findComponent` to write the
 * sibling's `visibility`.
 */
class SiblingToggleHandler {
  ChangeEvent(this: unknown, component: any, event: { value?: unknown }): void {
    changeCalls.push({
      boundToNode: this === component,
      name: component.name,
      value: event?.value,
    });
    const hidden = String(event?.value) === "true";
    for (const siblingName of ["street", "city"]) {
      const sibling = component.findComponent(siblingName);
      if (!sibling) continue;
      sibling.setInput("visibility", { hidden });
      const control = sibling.props["formControl"] as
        | RgxFormControl
        | undefined;
      if (control) {
        if (hidden) control.disable();
        else control.enable();
      }
    }
  }
}

/** @description Handler resolved for the raw `changeEvent` output key. */
class RawChangeHandler {
  changeEvent(component: any, event: { value?: unknown }): void {
    rawCalls.push({ name: component.name, value: event?.value });
  }
}

/** @description Submit-key handler placed in the form node registry. */
class NodeSubmitProbe {
  handle(): void {
    nodeSubmitCalls += 1;
  }
}

/** @description Model with a switch controlling two sibling fields. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class SiblingToggleModel extends Model {
  @uielement("ngx-decaf-crud-field", {
    label: "Has address",
    type: "checkbox",
    switcher: true,
  })
  @uion({ [ComponentEventNames.CHANGE]: () => SiblingToggleHandler })
  hasAddress!: boolean;

  @uielement("ngx-decaf-crud-field", { label: "Street", type: "text" })
  street!: string;

  @uielement("ngx-decaf-crud-field", { label: "City", type: "text" })
  city!: string;

  constructor(args: ModelArg<SiblingToggleModel> = {}) {
    super(args);
  }
}

/** @description Model declaring the raw `changeEvent` key. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class RawKeyChangeModel extends Model {
  @uielement("ngx-decaf-crud-field", {
    label: "Flag",
    type: "checkbox",
    switcher: true,
  })
  @uion({ changeEvent: () => RawChangeHandler })
  flag!: boolean;

  @uielement("ngx-decaf-crud-field", { label: "Note", type: "text" })
  note!: string;

  constructor(args: ModelArg<RawKeyChangeModel> = {}) {
    super(args);
  }
}

/** @description Model with no change handler: the change bubbles to the sink. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class BubblingChangeModel extends Model {
  @uielement("ngx-decaf-crud-field", {
    label: "Flag",
    type: "checkbox",
    switcher: true,
  })
  flag!: boolean;

  @uielement("ngx-decaf-crud-field", { label: "Note", type: "text" })
  note!: string;

  constructor(args: ModelArg<BubblingChangeModel> = {}) {
    super(args);
  }
}

/** @description Model whose root handler registry carries a raw `submitEvent` key. */
@uimodel("ngx-decaf-crud-form", {})
@uihandlers({ submitEvent: NodeSubmitProbe })
@model()
class SubmitGuardModel extends Model {
  @uielement("ngx-decaf-crud-field", { label: "Name", type: "text" })
  name!: string;

  constructor(args: ModelArg<SubmitGuardModel> = {}) {
    super(args);
  }
}

/** @description Form fixture rendering children and a root-owned submit control. */
function ContractForm(props: Record<string, any>): React.ReactElement {
  const { node, children, ref } = props;
  return (
    <form data-form="" ref={ref as React.Ref<HTMLFormElement>}>
      {children}
      <button
        type="button"
        data-submit
        onClick={() => {
          rootSubmitCalls += 1;
          node?.emit("submitEvent", {
            name: ComponentEventNames.SUBMIT,
            data: { name: "Ada" },
          });
        }}
      >
        submit
      </button>
    </form>
  );
}

/** @description Field fixture that emits `changeEvent` on real input changes. */
function ContractField(props: Record<string, any>): React.ReactElement {
  const { node, name, type, value, ref } = props;
  const control = props["formControl"] as RgxFormControl | undefined;
  const subscribe = useCallback(
    (listener: () => void) =>
      control ? control.subscribe(listener) : () => undefined,
    [control]
  );
  const getSnapshot = useCallback(
    () => (control ? control.getSnapshot() : undefined),
    [control]
  );
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  const [checked, setChecked] = useState(
    value === true || value === "true"
  );
  return (
    <div
      data-name={name}
      hidden={props.hidden === true ? true : undefined}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      <input
        name={name}
        type={type === "checkbox" ? "checkbox" : "text"}
        disabled={control?.disabled === true}
        checked={type === "checkbox" ? checked : undefined}
        onChange={(event) => {
          if (type === "checkbox") {
            const next = event.target.checked;
            setChecked(next);
            node?.emit("changeEvent", { value: String(next) });
          } else {
            node?.emit("changeEvent", { value: event.target.value });
          }
        }}
      />
    </div>
  );
}

/** @description Host rendering a model and exposing bubbled events. */
function NodeChangeHost({
  source,
  onTree,
}: {
  source: Model;
  onTree: (result: IRgxRenderResult) => void;
}): React.ReactElement | null {
  const result = useRenderTree({
    id: "node-change-contract",
    source: { kind: "model", model: source },
    operation: "create",
    sink: (event) => bubbled.push(event),
  });
  onTree(result);
  return result.root ? <RgxNodeView node={result.root} /> : null;
}

function fieldHost(container: HTMLElement, name: string): HTMLElement {
  const host = container.querySelector(
    `[data-name="${name}"]`
  ) as HTMLElement | null;
  expect(host).toBeTruthy();
  return host as HTMLElement;
}

describe("node change dispatch contract — controlling field toggles sibling visibility", () => {
  beforeAll(() => {
    RgxRenderingEngine.registerComponent("ngx-decaf-crud-form", ContractForm);
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-crud-field",
      ContractField,
      { kind: "field" }
    );
  });

  beforeEach(() => {
    changeCalls.length = 0;
    rawCalls.length = 0;
    nodeSubmitCalls = 0;
    rootSubmitCalls = 0;
    bubbled = [];
  });

  function renderModel(source: Model): {
    container: HTMLElement;
    latest: () => IRgxRenderResult | undefined;
  } {
    let latest: IRgxRenderResult | undefined;
    const { container } = render(
      <NodeChangeHost source={source} onTree={(result) => (latest = result)} />
    );
    return { container, latest: () => latest };
  }

  it("fires the node ChangeEvent callback bound to the field and toggles both siblings in both directions", () => {
    const { container, latest } = renderModel(
      new SiblingToggleModel({
        hasAddress: false,
        street: "Main St",
        city: "Lisbon",
      })
    );
    const controllingBox = container.querySelector(
      'input[type="checkbox"][name="hasAddress"]'
    ) as HTMLInputElement;
    expect(controllingBox).toBeTruthy();

    fireEvent.focus(controllingBox);
    expect(changeCalls).toHaveLength(0);

    fireEvent.click(controllingBox);

    expect(changeCalls).toHaveLength(1);
    expect(changeCalls[0]).toMatchObject({
      boundToNode: true,
      name: "hasAddress",
      value: "true",
    });
    const streetNode = latest()!.root!.findComponent("street")!;
    expect(streetNode.props["visibility"]).toEqual({ hidden: true });
    const streetControl = streetNode.props["formControl"] as RgxFormControl;
    expect(streetControl.disabled).toBe(true);
    const streetHost = fieldHost(container, "street");
    expect(streetHost.hidden).toBe(true);
    expect(streetHost).toHaveAttribute("hidden");
    const disabledInput = streetHost.querySelector(
      "input"
    ) as HTMLInputElement | null;
    expect(disabledInput).toBeTruthy();
    expect(disabledInput!.disabled).toBe(true);

    fireEvent.click(controllingBox);

    expect(changeCalls).toHaveLength(2);
    expect(changeCalls[1]).toMatchObject({
      boundToNode: true,
      name: "hasAddress",
      value: "false",
    });
    expect(streetNode.props["visibility"]).toEqual({ hidden: false });
    expect(streetControl.disabled).toBe(false);
    expect(streetHost.hidden).toBe(false);
    expect(streetHost).not.toHaveAttribute("hidden");
    const enabledInput = streetHost.querySelector(
      "input"
    ) as HTMLInputElement | null;
    expect(enabledInput).toBeTruthy();
    expect(enabledInput!.disabled).toBe(false);
  });

  it("fires a callback declared with the raw 'changeEvent' output key", () => {
    const { container } = renderModel(
      new RawKeyChangeModel({ flag: false, note: "draft" })
    );
    const box = container.querySelector(
      'input[type="checkbox"][name="flag"]'
    ) as HTMLInputElement;
    expect(box).toBeTruthy();
    fireEvent.click(box);
    expect(rawCalls).toEqual([{ name: "flag", value: "true" }]);
  });

  it("bubbles an unhandled change to the session sink unchanged", () => {
    const { container } = renderModel(
      new BubblingChangeModel({ flag: false, note: "draft" })
    );
    const box = container.querySelector(
      'input[type="checkbox"][name="flag"]'
    ) as HTMLInputElement;
    expect(box).toBeTruthy();
    fireEvent.click(box);
    expect(bubbled).toHaveLength(1);
    expect(bubbled[0]).toMatchObject({
      component: "ngx-decaf-crud-field",
      name: "changeEvent",
      event: { value: "true" },
    });
  });

  it("never node-dispatches submit outputs", () => {
    const { container } = renderModel(new SubmitGuardModel({ name: "Ada" }));
    const submit = container.querySelector("[data-submit]") as HTMLButtonElement;
    expect(submit).toBeTruthy();
    fireEvent.click(submit);
    expect(nodeSubmitCalls).toBe(0);
    expect(rootSubmitCalls).toBe(1);
    expect(bubbled).toHaveLength(1);
    expect(bubbled[0]).toMatchObject({
      component: "ngx-decaf-crud-form",
      name: "submitEvent",
    });
  });
});
