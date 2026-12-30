/**
 * @module tests/unit/engine/support/crud-fixtures
 * @description Neutral React fixtures for the R13 CRUD engine contracts.
 * @summary Reuses {@link registerRendererFixtures} for `ngx-decaf-spec-item` and adds the
 * list-like `ngx-decaf-spec-list` and `ngx-decaf-spec-switcher` fixtures. The fixtures never
 * claim a production selector; they only expose the received props through DOM markers and
 * the {@link crudFixtureCalls} log for the contract assertions.
 */
import React from "react";
import type { KeyValue } from "../../../../src/lib/engine/types";
import { RgxRenderingEngine } from "../../../../src/lib/engine/RgxRenderingEngine";
import {
  registerRendererFixtures,
  SPEC_ITEM_TAG,
} from "./renderer-fixtures";

/** @description Fixture tag for the list-like child component. */
export const SPEC_LIST_TAG = "ngx-decaf-spec-list";
/** @description Fixture tag for the switcher child component. */
export const SPEC_SWITCHER_TAG = "ngx-decaf-spec-switcher";
/** @description The three fixture tags registered by {@link registerCrudFixtures}. */
export const CRUD_FIXTURE_TAGS = [
  SPEC_ITEM_TAG,
  SPEC_LIST_TAG,
  SPEC_SWITCHER_TAG,
] as const;

/** @description One fixture render call recorded with its tag and received props. */
export interface ICrudFixtureCall {
  tag: string;
  props: KeyValue;
}

/** @description Recorded calls of the CRUD fixture components, reset per test file. */
export const crudFixtureCalls: ICrudFixtureCall[] = [];

function modelLabel(value: unknown): string {
  if (value === undefined || value === null) return "";
  if (typeof value === "object") {
    const named = value as { name?: unknown };
    if (typeof named.name === "string" && named.name) return named.name;
    const ctor = (value as { constructor?: { name?: string } }).constructor;
    return ctor?.name ?? "";
  }
  return String(value);
}

/**
 * @description List-like fixture rendering its model label, operation and title.
 * @param props - Engine props supplied by the declaring model.
 * @return {React.ReactElement} The list fixture host element.
 */
export function SpecListComponent(
  props: Record<string, any>
): React.ReactElement {
  const { ref, children } = props;
  crudFixtureCalls.push({ tag: SPEC_LIST_TAG, props });
  return (
    <div
      data-testid="spec-list"
      data-model={modelLabel(props["model"])}
      data-operation={props["operation"] ?? ""}
      data-title={props["title"] ?? ""}
      data-readonly={props["readonly"] === true ? "true" : "false"}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {children}
    </div>
  );
}

/**
 * @description Switcher fixture rendering its node children with the active render context.
 * @param props - Engine props carrying the node children, operation and parent form.
 * @return {React.ReactElement} The switcher fixture host element.
 */
export function SpecSwitcherComponent(
  props: Record<string, any>
): React.ReactElement {
  const { ref, children } = props;
  crudFixtureCalls.push({ tag: SPEC_SWITCHER_TAG, props });
  return (
    <div
      data-testid="spec-switcher"
      data-operation={props["operation"] ?? ""}
      data-name={props["name"] ?? ""}
      ref={ref as React.Ref<HTMLDivElement>}
    >
      {children}
    </div>
  );
}

let registered = false;

/**
 * @description Registers the CRUD contract fixtures once per test file.
 * @return {void}
 */
export function registerCrudFixtures(): void {
  if (registered) return;
  registered = true;
  registerRendererFixtures();
  RgxRenderingEngine.registerComponent(SPEC_LIST_TAG, SpecListComponent, {
    kind: "display",
  });
  RgxRenderingEngine.registerComponent(
    SPEC_SWITCHER_TAG,
    SpecSwitcherComponent,
    { kind: "display" }
  );
}
