/**
 * @module tests/unit/engine/contract/multiple-fieldset-nesting.spec
 * @description Contract for nested multiple fieldset rendering.
 * @summary Ported from the for-angular contract with the fixture list and switcher components:
 * nested multiple fieldsets keep their FormArrays, operations and enabled state isolated
 * across add operations.
 */
import React from "react";
import { act, fireEvent, render, waitFor } from "@testing-library/react";
import { pk } from "@decaf-ts/core";
import { list, model, Model } from "@decaf-ts/decorator-validation";
import { uichild, uielement, uimodel } from "@decaf-ts/ui-decorators";
import { registerDefaultComponents } from "../../../../src/lib/components/register-defaults";
import {
  RgxFormArray,
  RgxFormGroup,
} from "../../../../src/lib/engine/form-controls";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import {
  useRgxRenderable,
  type IRgxRenderable,
} from "../../../../src/lib/hooks/useRgxRenderable";
import {
  registerCrudFixtures,
  SPEC_LIST_TAG,
  SPEC_SWITCHER_TAG,
} from "../support/crud-fixtures";

/** @description Product field group. */
@uimodel("", {})
@model()
class ProductFieldsFixture extends Model {
  /** @description Product code. */
  @uielement("ngx-decaf-crud-field")
  code!: string;

  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

/** @description Strength entry. */
@uimodel("", {})
@model()
class StrengthFixture extends Model {
  /** @description Strength amount. */
  @uielement("ngx-decaf-crud-field")
  amount!: string;

  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

/** @description Market entry. */
@uimodel("", {})
@model()
class MarketFixture extends Model {
  /** @description Market name. */
  @uielement("ngx-decaf-crud-field")
  market!: string;

  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

/** @description Document item. */
@uimodel("", {})
@model()
class DocumentFixture extends Model {
  /** @description Document primary key. */
  @pk({ type: Number })
  id!: number;

  /** @description Document title. */
  @uielement("ngx-decaf-crud-field")
  title!: string;

  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

/** @description Epi group with a single document and two multiple fieldset collections. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class EpiFixture extends Model {
  /** @description Document child list. */
  @uichild(DocumentFixture.name, SPEC_LIST_TAG, {
    name: "document",
    multiple: false,
  })
  document!: DocumentFixture;

  /** @description Strength entries. */
  @list(StrengthFixture, "Array")
  @uichild(
    StrengthFixture.name,
    "ngx-decaf-fieldset",
    { name: "strengths", multiple: true },
    true
  )
  strengths!: StrengthFixture;

  /** @description Market entries. */
  @list(MarketFixture, "Array")
  @uichild(
    MarketFixture.name,
    "ngx-decaf-fieldset",
    { name: "markets", multiple: true },
    true
  )
  markets!: MarketFixture;

  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

/** @description Root form with a product fieldset and a switcher hosting the epi group. */
@uimodel("ngx-decaf-crud-form", {})
@model()
class RootFixture extends Model {
  /** @description Product fieldset. */
  @uichild(ProductFieldsFixture.name, "ngx-decaf-fieldset", {
    name: "product",
    multiple: false,
  })
  product!: ProductFieldsFixture;

  /** @description Epi switcher child. */
  @uichild(EpiFixture.name, SPEC_SWITCHER_TAG, { name: "epi" })
  epi!: EpiFixture;

  constructor(args: Record<string, unknown> = {}) {
    super(args);
  }
}

/** @description Host rendering the root model through the renderable hook. */
function HostFixture({
  source,
  onHook,
}: {
  source: Model;
  onHook: (hook: IRgxRenderable) => void;
}): React.ReactElement | null {
  const hook = useRgxRenderable({
    id: "multiple-fieldset-nesting",
    model: source,
    operation: "update",
    notification: false,
  });
  onHook(hook);
  return hook.root ? <RgxNodeView node={hook.root} /> : null;
}

describe("nested multiple fieldset rendering contract", () => {
  beforeAll(() => {
    registerDefaultComponents();
    registerCrudFixtures();
  });

  it("keeps multiple collections as arrays and isolates their enabled state", async () => {
    let latest: IRgxRenderable | undefined;
    const view = render(
      <HostFixture
        source={new RootFixture()}
        onHook={(hook) => {
          latest = hook;
        }}
      />
    );
    const fieldsetById = (id: string): HTMLElement | null =>
      (view.container as HTMLElement).querySelector(`#${id}`);

    await waitFor(() => {
      const root = latest?.root?.session.formGroup as
        | RgxFormGroup
        | undefined;
      expect(root?.get("epi.strengths")).toBeInstanceOf(RgxFormArray);
      expect(fieldsetById("strengthfixture-fieldset")).toBeTruthy();
      expect(fieldsetById("marketfixture-fieldset")).toBeTruthy();
      expect(fieldsetById("productfieldsfixture-fieldset")).toBeTruthy();
    });

    const root = latest!.root!.session.formGroup as RgxFormGroup;
    const productGroup = root.get("product") as RgxFormGroup;
    const productCode = root.get("product.code");
    const strengths = root.get("epi.strengths") as RgxFormArray;
    const markets = root.get("epi.markets") as RgxFormArray;
    const strength = fieldsetById("strengthfixture-fieldset")!;
    const market = fieldsetById("marketfixture-fieldset")!;
    const product = fieldsetById("productfieldsfixture-fieldset")!;

    expect(strength.classList).toContain("update");
    expect(market.classList).toContain("update");
    expect(product.classList).toContain("update");
    expect(strengths).toBeInstanceOf(RgxFormArray);
    expect(markets).toBeInstanceOf(RgxFormArray);
    expect(root.get("epi.document")).toBeInstanceOf(RgxFormGroup);
    expect(root.enabled).toBe(true);
    expect(productGroup.enabled).toBe(true);
    expect(productCode?.enabled).toBe(true);

    const marketsWasDisabled = markets.disabled;
    const documentWasEnabled = root.get("epi.document")?.enabled;
    const strengthAdd = strength.querySelector(
      "button.dcf-button-add"
    ) as HTMLButtonElement;
    expect(strengthAdd).toBeTruthy();
    await act(async () => {
      fireEvent.click(strengthAdd);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(productGroup.enabled).toBe(true);
    expect(productCode?.enabled).toBe(true);
    expect(markets.disabled).toBe(marketsWasDisabled);
    expect(root.get("epi.document")?.enabled).toBe(documentWasEnabled);
    expect(strengths.at(0).enabled).toBe(true);

    const strengthsFirstRowWasEnabled = strengths.at(0).enabled;
    const marketAdd = market.querySelector(
      "button.dcf-button-add"
    ) as HTMLButtonElement;
    expect(marketAdd).toBeTruthy();
    await act(async () => {
      fireEvent.click(marketAdd);
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(productGroup.enabled).toBe(true);
    expect(productCode?.enabled).toBe(true);
    expect(strengths.at(0).enabled).toBe(strengthsFirstRowWasEnabled);
    expect(root.get("epi.document")?.enabled).toBe(documentWasEnabled);
  });
});
