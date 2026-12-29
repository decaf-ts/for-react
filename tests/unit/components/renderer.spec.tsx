/**
 * @module tests/unit/components/renderer.spec
 * @description Contract tests for {@link DecafRenderer}: direct and model sources, dual-source
 * selection, explicit tag overrides, context precedence, projection, event bubbling, session
 * replacement, theme override and nested definitions.
 */
import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import type { ReactFieldDefinition } from "../../../src/lib/engine/types";
import { DecafRenderer } from "../../../src/lib/components/renderer/DecafRenderer";
import { rendererTheme } from "../../../src/lib/components/renderer/theme";
import { expectThemeOverrideRendered } from "../../../src/lib/shared/theme-testing";
import {
  FIXTURE_LEAF_TAG,
  FIXTURE_NODE_TAG,
  FIXTURE_PLAIN_TAG,
  FIXTURE_READ_TAG,
  FixtureModel,
  SPEC_ITEM_TAG,
  registerRendererFixtures,
} from "../engine/support/renderer-fixtures";

function definition(
  tag: string,
  props: Record<string, unknown> = {},
  children?: ReactFieldDefinition[]
): ReactFieldDefinition {
  return { tag, props, ...(children ? { children } : {}) } as never;
}

describe("DecafRenderer", () => {
  beforeAll(() => {
    registerRendererFixtures();
  });

  it("renders a direct component source and projects content inside the rendered component", () => {
    const { container } = render(
      <DecafRenderer
        tag={FIXTURE_LEAF_TAG}
        props={{ title: "direct" }}
        content={<span data-testid="projected">projected-content</span>}
      />
    );
    const leaf = container.querySelector('[data-testid="leaf"]') as HTMLElement;
    const projected = container.querySelector(
      '[data-testid="projected"]'
    ) as HTMLElement;
    expect(leaf).toBeTruthy();
    expect(projected).toBeTruthy();
    expect(leaf.textContent).toContain("direct");
    expect(projected.textContent).toContain("projected-content");
    expect(leaf.contains(projected)).toBe(true);
  });

  it("keeps caller-supplied model props on direct sources even for components declaring a model prop", () => {
    const { container } = render(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        props={{ model: "held-model" }}
      />
    );
    const plain = container.querySelector(
      '[data-testid="plain"]'
    ) as HTMLElement;
    expect(plain).toBeTruthy();
    expect(plain.getAttribute("data-model")).toBe("held-model");
  });

  it("injects the session model into the model-source target component", async () => {
    let captured: unknown;
    const fixtureModel = new FixtureModel({ name: "x" });
    const { container } = render(
      <DecafRenderer
        model={fixtureModel}
        props={{ onModel: (value: unknown) => (captured = value) }}
      />
    );
    await waitFor(() => expect(captured).toBe(fixtureModel));
    const node = container.querySelector('[data-testid="node"]') as HTMLElement;
    expect(node).toBeTruthy();
    expect(node.getAttribute("data-model")).toBe("x");
  });

  it("renders a dual component and model source through the component on empty operation", () => {
    const { container } = render(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        model={new FixtureModel({ name: "x" })}
        props={{ label: "L", value: "V" }}
      />
    );
    const plain = container.querySelector(
      '[data-testid="plain"]'
    ) as HTMLElement;
    expect(plain).toBeTruthy();
    expect(plain.textContent).toContain("L:V");
    expect(plain.getAttribute("data-model")).toBe("");
    expect(container.querySelector('[data-testid="node"]')).toBeNull();
  });

  it("uses an explicit tag with a model operation while retaining model context", async () => {
    let captured: unknown;
    const fixtureModel = new FixtureModel({ name: "x" });
    const { container } = render(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        model={fixtureModel}
        props={{
          label: "L",
          value: "V",
          onModel: (value: unknown) => (captured = value),
        }}
        operation={OperationKeys.READ}
      />
    );
    const plain = container.querySelector(
      '[data-testid="plain"]'
    ) as HTMLElement;
    expect(plain).toBeTruthy();
    expect(container.querySelector('[data-testid="node"]')).toBeNull();
    await waitFor(() => expect(captured).toBe(fixtureModel));
    expect(plain.getAttribute("data-operation")).toBe(OperationKeys.READ);
    expect(plain.getAttribute("data-label")).toBe("L");
    expect(plain.getAttribute("data-value")).toBe("V");
  });

  it("selects the model branch when the dual-source operation travels only in globals", async () => {
    let captured: unknown;
    const fixtureModel = new FixtureModel({ name: "x" });
    const { container } = render(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        model={fixtureModel}
        props={{ onModel: (value: unknown) => (captured = value) }}
        globals={{ operation: OperationKeys.READ }}
      />
    );
    const plain = container.querySelector(
      '[data-testid="plain"]'
    ) as HTMLElement;
    expect(plain).toBeTruthy();
    expect(container.querySelector('[data-testid="node"]')).toBeNull();
    await waitFor(() => expect(captured).toBe(fixtureModel));
    expect(plain.getAttribute("data-operation")).toBe(OperationKeys.READ);
  });

  it("selects the component branch when dual-source globals carry no operation", () => {
    const { container } = render(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        model={new FixtureModel({ name: "x" })}
        globals={{ label: "context-only" }}
      />
    );
    const plain = container.querySelector(
      '[data-testid="plain"]'
    ) as HTMLElement;
    expect(plain).toBeTruthy();
    expect(plain.textContent).toContain("context-only");
    expect(plain.getAttribute("data-model")).toBe("");
    expect(plain.getAttribute("data-operation")).toBe("");
    expect(container.querySelector('[data-testid="node"]')).toBeNull();
  });

  it("lets the explicit operation beat a different globals operation", () => {
    const { container } = render(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        model={new FixtureModel({ name: "x" })}
        globals={{ operation: OperationKeys.UPDATE }}
        operation={OperationKeys.READ}
      />
    );
    const plain = container.querySelector(
      '[data-testid="plain"]'
    ) as HTMLElement;
    expect(plain).toBeTruthy();
    expect(plain.getAttribute("data-operation")).toBe(OperationKeys.READ);
    expect(container.querySelector('[data-testid="node"]')).toBeNull();
  });

  it("delivers props to a lone model root and props beat globals on the same key", () => {
    const { container } = render(
      <DecafRenderer
        model={new FixtureModel({ name: "x" })}
        globals={{ label: "from-globals" }}
        props={{ label: "from-props" }}
      />
    );
    const node = container.querySelector('[data-testid="node"]') as HTMLElement;
    expect(node).toBeTruthy();
    expect(node.getAttribute("data-label")).toBe("from-props");
  });

  it("renders nothing when no model tag definition or content is supplied", () => {
    const { container, rerender } = render(<DecafRenderer />);
    expect(container.firstChild).toBeNull();
    rerender(
      <DecafRenderer content={<span data-testid="content">orphan</span>} />
    );
    expect(container.firstChild).toBeNull();
  });

  it("bubbles a nested output once and preserves the payload event name", async () => {
    const onListen = jest.fn();
    let itemNode: IRgxNode | undefined;
    const children = [
      definition(SPEC_ITEM_TAG, {
        uid: "u1",
        onNode: (node: IRgxNode) => {
          itemNode = node;
        },
      }),
    ];
    const view = render(
      <DecafRenderer
        tag={FIXTURE_NODE_TAG}
        children={children}
        onListen={onListen}
      />
    );
    const item = view.container.querySelector(
      '[data-testid="spec-item"]'
    ) as HTMLElement;
    expect(item).toBeTruthy();
    fireEvent.click(item);
    await waitFor(() => expect(onListen).toHaveBeenCalledTimes(1));
    const event = onListen.mock.calls[0][0] as Record<string, unknown>;
    expect(event["name"]).toBe("item-click");
    expect(event["component"]).toBe("RendererSpecItemComponent");
    expect(event["data"]).toEqual({ uid: "u1" });
    expect(itemNode).toBeDefined();

    view.unmount();
    act(() => {
      itemNode!.emit("itemClick", {
        name: "item-click",
        data: { uid: "u1" },
        component: "RendererSpecItemComponent",
      });
    });
    expect(onListen).toHaveBeenCalledTimes(1);
  });

  it("re-renders when operation props globals and tag change and destroys the prior session", async () => {
    let latestNode: IRgxNode | undefined;
    const capture = (node: IRgxNode | undefined): void => {
      latestNode = node;
    };
    const view = render(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        props={{ label: "A", value: "V", onNode: capture }}
      />
    );
    await waitFor(() => expect(latestNode).toBeDefined());
    const first = latestNode!;
    const firstSession = first.session;
    expect(firstSession.destroyed).toBe(false);
    expect(view.container.textContent).toContain("A:V");

    view.rerender(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        props={{ label: "B", value: "V", onNode: capture }}
      />
    );
    await waitFor(() => expect(latestNode).not.toBe(first));
    const second = latestNode!;
    expect(second.session).not.toBe(firstSession);
    await waitFor(() => expect(firstSession.destroyed).toBe(true));
    expect(
      view.container.querySelectorAll('[data-testid="plain"]').length
    ).toBe(1);
    expect(view.container.textContent).toContain("B:V");
    expect(view.container.textContent).not.toContain("A:V");

    view.rerender(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        operation={OperationKeys.READ}
        props={{ label: "C", value: "V", onNode: capture }}
      />
    );
    await waitFor(() => expect(latestNode).not.toBe(second));
    const third = latestNode!;
    const secondSession = second.session;
    await waitFor(() => expect(secondSession.destroyed).toBe(true));
    expect(third.props["operation"]).toBe(OperationKeys.READ);
    expect(
      view.container.querySelectorAll('[data-testid="plain"]').length
    ).toBe(1);

    view.rerender(
      <DecafRenderer
        tag={FIXTURE_PLAIN_TAG}
        operation={OperationKeys.READ}
        globals={{ label: "G", value: "V", onNode: capture }}
      />
    );
    await waitFor(() => expect(latestNode).not.toBe(third));
    const fourth = latestNode!;
    const thirdSession = third.session;
    await waitFor(() => expect(thirdSession.destroyed).toBe(true));
    expect(
      view.container.querySelectorAll('[data-testid="plain"]').length
    ).toBe(1);
    expect(view.container.textContent).toContain("G:V");

    view.rerender(
      <DecafRenderer
        tag={FIXTURE_READ_TAG}
        globals={{ onNode: capture }}
      />
    );
    await waitFor(() => expect(latestNode).not.toBe(fourth));
    const fourthSession = fourth.session;
    await waitFor(() => expect(fourthSession.destroyed).toBe(true));
    expect(view.container.querySelector('[data-testid="read"]')).toBeTruthy();
    expect(view.container.querySelector('[data-testid="plain"]')).toBeNull();
  });

  it("overrides every theme slot through the theme prop and applies className uid and base", () => {
    const renderer = (theme?: Record<string, string>) => (
      <DecafRenderer
        tag={FIXTURE_LEAF_TAG}
        props={{ title: "theme" }}
        uid="renderer-uid"
        className="custom-class"
        theme={theme as never}
      />
    );
    const view = render(renderer());
    const host = view.container.firstElementChild as HTMLElement;
    expect(host.id).toBe("renderer-uid");
    expect(host.className).toBe("custom-class");

    view.rerender(renderer({ base: "base-class" }));
    expect(
      (view.container.firstElementChild as HTMLElement).className
    ).toBe("base-class custom-class");

    expectThemeOverrideRendered({
      theme: rendererTheme,
      container: view.container,
      rerender: (theme) => {
        view.rerender(
          <DecafRenderer
            tag={FIXTURE_LEAF_TAG}
            props={{ title: "theme" }}
            uid="renderer-uid"
            className="custom-class"
            theme={theme as never}
          />
        );
      },
    });
  });

  it("renders nested definitions recursively with the inherited operation", () => {
    const nested = [
      definition(FIXTURE_NODE_TAG, {}, [
        definition(FIXTURE_LEAF_TAG, { title: "leaf-1" }),
        definition(FIXTURE_NODE_TAG, {}, [
          definition(FIXTURE_LEAF_TAG, { title: "leaf-2" }),
        ]),
      ]),
    ];
    const { container } = render(
      <DecafRenderer
        tag={FIXTURE_NODE_TAG}
        children={nested}
        operation={OperationKeys.READ}
      />
    );
    const leaves = container.querySelectorAll('[data-testid="leaf"]');
    expect(leaves).toHaveLength(2);
    expect(leaves[0].getAttribute("data-operation")).toBe(OperationKeys.READ);
    expect(leaves[1].getAttribute("data-operation")).toBe(OperationKeys.READ);
    expect(container.textContent).toContain("leaf-1");
    expect(container.textContent).toContain("leaf-2");
  });
});
