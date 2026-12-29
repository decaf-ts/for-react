/**
 * @module tests/unit/engine/contract/read-delete-no-form-group.spec
 * @description Contract: READ and DELETE renders do not create form state.
 */
import React from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import {
  RgxFormArray,
  RgxFormControl,
  RgxFormGroup,
} from "../../../../src/lib/engine/form-controls";
import { RgxRenderSession } from "../../../../src/lib/engine/render-tree";
import type { IRgxRenderResult } from "../../../../src/lib/engine/interfaces";
import type { ReactFieldDefinition } from "../../../../src/lib/engine/types";

let counter = 0;

/** @description Root form fixture rendering its children. */
function ContractForm(props: Record<string, any>): React.ReactElement {
  return (
    <form ref={props.ref as React.Ref<HTMLFormElement>}>
      {props.children}
    </form>
  );
}

/** @description Display child fixture. */
function EmptyStateFixture(props: Record<string, any>): React.ReactElement {
  return (
    <div ref={props.ref as React.Ref<HTMLDivElement>}>
      {props.title ?? ""}
    </div>
  );
}

describe("READ/DELETE form group engine contract", () => {
  const engine = new RgxRenderingEngine();

  beforeAll(() => {
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-crud-form",
      ContractForm
    );
    RgxRenderingEngine.registerComponent(
      "ngx-decaf-empty-state",
      EmptyStateFixture
    );
  });

  function render(
    operation: string,
    props: Record<string, unknown> = {},
    parentForm?: RgxFormGroup
  ): IRgxRenderResult {
    return engine.renderRequest({
      id: `read-delete-${operation}-${counter++}`,
      source: {
        kind: "component",
        component: "ngx-decaf-crud-form",
        props,
        children: [
          {
            tag: "ngx-decaf-empty-state",
            props: {
              title: "Rendered child",
              name: "child",
            },
          } as unknown as ReactFieldDefinition,
        ],
      },
      operation,
      parentForm,
    });
  }

  it.each([OperationKeys.READ, OperationKeys.DELETE])(
    "keeps %s render without a created form group",
    (operation) => {
      const result = render(operation);
      expect(result.session.formGroup).toBeUndefined();
      expect(result.formGroup).toBeUndefined();
      expect(result.root?.props["formGroup"]).toBeUndefined();
      expect(result.root?.children).toHaveLength(1);
      expect(result.root?.children[0].props["operation"]).toBe(operation);
    }
  );

  it.each([OperationKeys.CREATE, OperationKeys.UPDATE])(
    "keeps %s FormGroup behavior",
    (operation) => {
      const result = render(operation);
      expect(result.session.formGroup).toBeInstanceOf(RgxFormGroup);
      expect(result.formGroup).toBe(result.session.formGroup);
      expect(result.root?.props["formGroup"]).toBe(result.formGroup);
    }
  );

  it.each([OperationKeys.CREATE, OperationKeys.UPDATE])(
    "keeps %s FormArray behavior for multiple/pages",
    (operation) => {
      expect(render(operation, { multiple: true }).formGroup).toBeInstanceOf(
        RgxFormArray
      );
      expect(render(operation, { pages: [1] }).formGroup).toBeInstanceOf(
        RgxFormArray
      );
    }
  );

  it.each([OperationKeys.READ, OperationKeys.DELETE])(
    "respects an explicit parentForm for %s",
    (operation) => {
      const parentForm = new RgxFormGroup({
        existing: new RgxFormControl("kept"),
      });
      const result = render(operation, {}, parentForm);
      expect(result.session.formGroup).toBe(parentForm);
      expect(result.formGroup).toBe(parentForm);
      expect(result.root?.props["formGroup"]).toBe(parentForm);
    }
  );

  it.each([OperationKeys.CREATE, OperationKeys.UPDATE])(
    "binds flat and nested children of a leaf parentForm control for %s",
    (operation) => {
      const flatParent = new RgxFormControl("root");
      const flat = engine.renderRequest({
        id: `leaf-flat-${operation}-${counter++}`,
        source: {
          kind: "component",
          component: "ngx-decaf-crud-form",
          props: {},
          children: [
            {
              tag: "ngx-decaf-empty-state",
              props: {
                title: "Child",
                name: "code",
                path: "code",
                type: "text",
              },
            } as unknown as ReactFieldDefinition,
          ],
        },
        operation,
        parentForm: flatParent,
      });
      expect(flat.session.formGroup).toBe(flatParent);
      expect(flat.formGroup).toBe(flatParent);
      expect(flat.root?.props["formGroup"]).toBe(flatParent);
      expect(flat.root?.children[0].props["formControl"]).toBe(flatParent);

      const nestedParent = new RgxFormControl("root");
      const nested = engine.renderRequest({
        id: `leaf-nested-${operation}-${counter++}`,
        source: {
          kind: "component",
          component: "ngx-decaf-crud-form",
          props: {},
          children: [
            {
              tag: "ngx-decaf-empty-state",
              props: {
                title: "Child",
                name: "code",
                path: "user.code",
                childOf: "user",
                type: "text",
              },
            } as unknown as ReactFieldDefinition,
          ],
        },
        operation,
        parentForm: nestedParent,
      });
      expect(nested.session.formGroup).toBe(nestedParent);
      expect(nested.root?.children[0].props["formControl"]).toBe(nestedParent);
      expect(nested.root?.children[0].props["formGroup"]).toBeUndefined();
    }
  );

  it.each([OperationKeys.READ, OperationKeys.DELETE])(
    "does not create a group in renderNode for %s",
    (operation) => {
      const session = new RgxRenderSession(undefined, { operation });
      const node = engine.renderNode(
        {
          tag: "ngx-decaf-crud-form",
          props: { operation },
          children: [
            {
              tag: "ngx-decaf-empty-state",
              props: { title: "Child" },
            },
          ],
        } as unknown as ReactFieldDefinition,
        { session }
      );
      expect(session.formGroup).toBeUndefined();
      expect(node?.children).toHaveLength(1);
    }
  );

  it.each([OperationKeys.CREATE, OperationKeys.UPDATE])(
    "creates a group in renderNode for %s",
    (operation) => {
      const session = new RgxRenderSession(undefined, { operation });
      const node = engine.renderNode(
        {
          tag: "ngx-decaf-crud-form",
          props: { operation },
          children: [
            {
              tag: "ngx-decaf-empty-state",
              props: { title: "Child" },
            },
          ],
        } as unknown as ReactFieldDefinition,
        { session }
      );
      expect(session.formGroup).toBeInstanceOf(RgxFormGroup);
      expect(node?.props["formGroup"]).toBe(session.formGroup);
    }
  );
});
