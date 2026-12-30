/**
 * @module tests/unit/engine/contract/child-model.spec
 * @description Characterization of what a model rendered through `@uichild` actually receives at runtime.
 * @summary Ported from the for-angular contract with the fixture list and switcher components.
 * `getDecorators` lets a `@uichild` replace the child's class layout props; the child keeps its
 * own model instance instead of the root model and the fieldset resolves its layout from that
 * child model, with the `@uichild` declared props beating the child decoration.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { pk } from "@decaf-ts/core";
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  uichild,
  uielement,
  uilayout,
  uilayoutprop,
  uilistmodel,
  uilistprop,
  UIMediaBreakPoints,
} from "@decaf-ts/ui-decorators";
import { registerDefaultComponents } from "../../../../src/lib/components/register-defaults";
import { resolveModelProps } from "../../../../src/lib/components/crud-form/model-props";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import type { IRgxNode } from "../../../../src/lib/engine/interfaces";
import { useRenderTree } from "../../../../src/lib/hooks/useRenderTree";
import {
  registerCrudFixtures,
  SPEC_LIST_TAG,
} from "../support/crud-fixtures";

/** @description Child that declares FLEX in its own class decoration. */
@uilayout("ngx-decaf-fieldset", true, 1, {
  breakpoint: UIMediaBreakPoints.SMALL,
})
@model()
class ChildDeclaresFlex extends Model {
  /** @description Single leaf field. */
  @uielement("ngx-decaf-empty-state", { title: "x" })
  @uilayoutprop(1)
  x!: string;

  constructor(args: ModelArg<ChildDeclaresFlex> = {}) {
    super(args);
  }
}

/** @description Child that declares GRID (two columns) in its own class decoration. */
@uilayout("ngx-decaf-fieldset", false, 2)
@model()
class ChildDeclaresGrid extends Model {
  /** @description Single leaf field. */
  @uielement("ngx-decaf-empty-state", { title: "y" })
  @uilayoutprop(1, 1)
  y!: string;

  constructor(args: ModelArg<ChildDeclaresGrid> = {}) {
    super(args);
  }
}

/** @description GRID root (3 columns) wrapping the FLEX-declaring child. */
@uilayout("ngx-decaf-layout", false, 3, { borders: true })
@model()
class GridRootWithFlexChild extends Model {
  /** @description Child declared with only `borders`. */
  @uichild(ChildDeclaresFlex.name, "ngx-decaf-fieldset", {
    borders: false,
    required: true,
  })
  @uilayoutprop(2, 1)
  child!: ChildDeclaresFlex;

  constructor(args: ModelArg<GridRootWithFlexChild> = {}) {
    super(args);
  }
}

/** @description FLEX root wrapping the GRID-declaring child. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class FlexRootWithGridChild extends Model {
  /** @description Child declared with only `borders`. */
  @uichild(ChildDeclaresGrid.name, "ngx-decaf-fieldset", {
    borders: false,
    required: true,
  })
  @uilayoutprop(2)
  child!: ChildDeclaresGrid;

  constructor(args: ModelArg<FlexRootWithGridChild> = {}) {
    super(args);
  }
}

/** @description GRID root wrapping the GRID-declaring child whose `@uichild` asks for flex. */
@uilayout("ngx-decaf-layout", false, 3)
@model()
class GridRootWithFlexDeclaredChild extends Model {
  /** @description Child whose declared `@uichild` props must beat its own grid decoration. */
  @uichild(ChildDeclaresGrid.name, "ngx-decaf-fieldset", {
    flexMode: true,
    required: true,
  })
  @uilayoutprop(2)
  child!: ChildDeclaresGrid;

  constructor(args: ModelArg<GridRootWithFlexDeclaredChild> = {}) {
    super(args);
  }
}

/** @description FLEX root wrapping the FLEX-declaring child whose `@uichild` forces grid. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class FlexRootWithGridDeclaredChild extends Model {
  /** @description Child whose declared `@uichild` props must beat its own flex decoration. */
  @uichild(ChildDeclaresFlex.name, "ngx-decaf-fieldset", {
    flexMode: false,
    required: true,
  })
  @uilayoutprop(2)
  child!: ChildDeclaresFlex;

  constructor(args: ModelArg<FlexRootWithGridDeclaredChild> = {}) {
    super(args);
  }
}

/** @description Model a list child is declared over. */
@uilistmodel("ngx-decaf-list-item", {})
@uilayout("ngx-decaf-crud-form", true, 1)
@model()
class ListedDocument extends Model {
  /** @description Primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Mapped to the item title. */
  @uilistprop("title")
  @uielement("ngx-decaf-crud-field", {})
  title!: string;

  constructor(args: ModelArg<ListedDocument> = {}) {
    super(args);
  }
}

/** @description Instance handed through the `@uichild` props. */
const declaredDocumentModel = new ListedDocument();

/** @description Flex root with a LIST child that declares its own `model` and `operation` props. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class RootWithListChild extends Model {
  /** @description List child declared with explicit READ, model and metadata props. */
  @uichild(ListedDocument.name, SPEC_LIST_TAG, {
    operation: OperationKeys.READ,
    readonly: true,
    model: declaredDocumentModel,
    title: "Docs",
  })
  @uilayoutprop(1)
  document!: ListedDocument;

  /** @description Sibling list child without a declared operation. */
  @uichild(ListedDocument.name, SPEC_LIST_TAG)
  @uilayoutprop(2)
  inheritedDocument!: ListedDocument;

  /** @description Sibling list child explicitly fixed to CREATE. */
  @uichild(ListedDocument.name, SPEC_LIST_TAG, {
    operation: OperationKeys.CREATE,
  })
  @uilayoutprop(3)
  createDocument!: ListedDocument;

  constructor(args: ModelArg<RootWithListChild> = {}) {
    super(args);
  }
}

/** @description CREATE root with a fieldset child fixed to READ. */
@uilayout("ngx-decaf-layout", true, 1)
@model()
class RootWithReadFieldsetChild extends Model {
  /** @description The fieldset must keep this explicitly declared READ operation. */
  @uichild(ChildDeclaresFlex.name, "ngx-decaf-fieldset", {
    operation: OperationKeys.READ,
    required: true,
  })
  @uilayoutprop(1)
  child!: ChildDeclaresFlex;

  constructor(args: ModelArg<RootWithReadFieldsetChild> = {}) {
    super(args);
  }
}

/** @description Minimal host binding a model and an operation to the render tree. */
function ChildModelHost({
  source,
  operation = OperationKeys.CREATE,
  onRoot,
}: {
  source: Model;
  operation?: string;
  onRoot?: (root: IRgxNode | undefined) => void;
}): React.ReactElement | null {
  const { root } = useRenderTree({
    id: `child-model-${source.constructor.name}`,
    source: { kind: "model", model: source },
    operation,
  });
  onRoot?.(root);
  return root ? <RgxNodeView node={root} /> : null;
}

/** @description Renders a model and waits for the async tree. */
async function renderSource(
  source: Model,
  operation: string = OperationKeys.CREATE,
  ready?: (container: HTMLElement) => void
): Promise<{
  container: HTMLElement;
  root: () => IRgxNode | undefined;
  unmount: () => void;
}> {
  let captured: IRgxNode | undefined;
  const view = render(
    <ChildModelHost
      source={source}
      operation={operation}
      onRoot={(root) => {
        captured = root;
      }}
    />
  );
  await waitFor(() => {
    expect(captured?.children.length ?? 0).toBeGreaterThan(0);
    ready?.(view.container as HTMLElement);
  });
  return {
    container: view.container as HTMLElement,
    root: () => captured,
    unmount: view.unmount,
  };
}

function fieldsetOf(container: HTMLElement, id: string): HTMLElement | null {
  return container.querySelector(`#${id}`);
}

describe("child model contract — @uichild and the session model at runtime", () => {
  beforeAll(() => {
    registerDefaultComponents();
    registerCrudFixtures();
  });

  it("a child with its own model keeps that model instead of the ROOT model", async () => {
    const root = new GridRootWithFlexChild();
    const { root: captured } = await renderSource(root);
    const fieldset = captured()?.children[0];
    expect(fieldset?.props["model"]).toBeInstanceOf(ChildDeclaresFlex);
    expect(fieldset?.props["model"]).not.toBe(root);
  });

  it("grid root + flex-declaring child: the fieldset modelProps use the child model", async () => {
    const { container, root } = await renderSource(
      new GridRootWithFlexChild(),
      OperationKeys.CREATE,
      (el) => expect(fieldsetOf(el, "childdeclaresflex-fieldset")).toBeTruthy()
    );
    const props = resolveModelProps(root()?.children[0].props as never);
    expect(props["flexMode"]).toBe(true);
    expect(props["cols"]).toBe(1);
    expect(props["breakpoint"]).toBe("small");
    const fieldset = fieldsetOf(container, "childdeclaresflex-fieldset")!;
    expect(fieldset.querySelector(".dcf-flex-mode")).toBeTruthy();
    expect(
      fieldset.querySelector('[class~="dcf-width-1-1@s"]')
    ).toBeTruthy();
  });

  it("grid root + flex-declaring child: the layout INSIDE the fieldset is flex", async () => {
    const { container } = await renderSource(
      new GridRootWithFlexChild(),
      OperationKeys.CREATE,
      (el) => expect(fieldsetOf(el, "childdeclaresflex-fieldset")).toBeTruthy()
    );
    const fieldset = fieldsetOf(container, "childdeclaresflex-fieldset")!;
    expect(fieldset.querySelector(".dcf-flex-mode")).toBeTruthy();
  });

  it("flex root + grid-declaring child: the layout INSIDE the fieldset is grid from the child model", async () => {
    const { container } = await renderSource(
      new FlexRootWithGridChild(),
      OperationKeys.CREATE,
      (el) => expect(fieldsetOf(el, "childdeclaresgrid-fieldset")).toBeTruthy()
    );
    const fieldset = fieldsetOf(container, "childdeclaresgrid-fieldset")!;
    expect(fieldset.querySelector(".dcf-flex-mode")).toBeNull();
  });

  it("a flexMode declared on the @uichild makes the layout INSIDE the fieldset flex over the child grid", async () => {
    const { container } = await renderSource(
      new GridRootWithFlexDeclaredChild(),
      OperationKeys.CREATE,
      (el) => expect(fieldsetOf(el, "childdeclaresgrid-fieldset")).toBeTruthy()
    );
    const fieldset = fieldsetOf(container, "childdeclaresgrid-fieldset")!;
    expect(fieldset.querySelector(".dcf-flex-mode")).toBeTruthy();
  });

  it("a flexMode: false declared on the @uichild keeps the layout INSIDE the fieldset in grid over the child flex", async () => {
    const { container } = await renderSource(
      new FlexRootWithGridDeclaredChild(),
      OperationKeys.CREATE,
      (el) => expect(fieldsetOf(el, "childdeclaresflex-fieldset")).toBeTruthy()
    );
    const fieldset = fieldsetOf(container, "childdeclaresflex-fieldset")!;
    expect(fieldset.querySelector(".dcf-flex-mode")).toBeNull();
  });

  it("@uichild declared props DO reach the child component as inputs", async () => {
    const { root } = await renderSource(new GridRootWithFlexChild());
    const fieldset = root()?.children[0];
    expect(fieldset?.props["borders"]).toBe(false);
    expect(fieldset?.props["required"]).toBe(true);
  });

  it("a fieldset child explicitly declared READ receives READ under a CREATE root", async () => {
    const { root } = await renderSource(
      new RootWithReadFieldsetChild(),
      OperationKeys.CREATE
    );
    expect(root()?.props["operation"]).toBe(OperationKeys.CREATE);
    const fieldset = root()?.children[0];
    expect(fieldset?.props["operation"]).toBe(OperationKeys.READ);
  });

  it("a list child keeps its declared model and operation while sibling children inherit the root operation", async () => {
    const { container } = await renderSource(
      new RootWithListChild(),
      OperationKeys.UPDATE,
      (el) =>
        expect(el.querySelectorAll('[data-testid="spec-list"]')).toHaveLength(3)
    );
    const lists = Array.from(
      container.querySelectorAll<HTMLElement>('[data-testid="spec-list"]')
    );
    expect(lists).toHaveLength(3);
    expect(lists[0].dataset.model).toBe("ListedDocument");
    expect(lists[0].dataset.operation).toBe(OperationKeys.READ);
    expect(lists[0].dataset.title).toBe("Docs");
    expect(lists[0].dataset.readonly).toBe("true");
    expect(lists[1].dataset.operation).toBe(OperationKeys.UPDATE);
    expect(lists[2].dataset.operation).toBe(OperationKeys.CREATE);
  });
});
