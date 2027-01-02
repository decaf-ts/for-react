/**
 * @module app/services/feature-flag-demo.service
 * @description Shared feature-flag demo constants and evaluation/form helpers.
 * @summary Ported from `../for-angular/src/app/services/feature-flag-demo.service.ts` to the React
 * engine surface: `RgxRenderingEngine.getDecorators`, `resolveDefinitionVisibility` and
 * `RgxFormService`.
 */
import { OperationKeys } from "@decaf-ts/db-decorators";
import {
  type IFormComponentProperties,
  type RgxFormGroup,
  RgxFormGroup as RgxFormGroupCtor,
  RgxFormService,
  type RgxRenderingEngine,
  resolveDefinitionVisibility,
  type KeyValue,
} from "../../src/lib";
import { FeatureFlagsFormDemoModel } from "../pages/feature-flags/feature-flags.models";

/** Feature keys exercised by the `/features/feature-flags` demos. */
export const FEATURE_FLAG_DEMO_KEYS = [
  "demo.class",
  "demo.field",
  "demo.render",
  "demo.hideAlias",
  "demo.stack.a",
  "demo.stack.b",
  "demo.compose.a",
  "demo.compose.b",
  "demo.form.flag",
] as const;

/** Union of all demo feature-flag keys. */
export type FeatureFlagDemoKey = (typeof FEATURE_FLAG_DEMO_KEYS)[number];

/** Initial (all-on) state so every gated surface is visible on first paint. */
export const FEATURE_FLAG_DEMO_DEFAULTS: Record<FeatureFlagDemoKey, boolean> = {
  "demo.class": true,
  "demo.field": true,
  "demo.render": true,
  "demo.hideAlias": true,
  "demo.stack.a": true,
  "demo.stack.b": true,
  "demo.compose.a": true,
  "demo.compose.b": true,
  "demo.form.flag": true,
};

/** Toggle descriptor shared by the model route. */
export interface IFeatureFlagToggleMeta {
  /** Feature-flag key driven by the control. */
  key: FeatureFlagDemoKey;
  /** Model property name rendered by the checkbox. */
  propName: string;
  /** Kebab-case slug of the control. */
  slug: string;
  /** Translation key of the visible label. */
  labelKey: string;
}

/** Ordered list of the nine feature-flag controls. */
export const FEATURE_FLAG_TOGGLES: readonly IFeatureFlagToggleMeta[] = [
  { key: "demo.class", propName: "demoClass", slug: "demo-class", labelKey: "featureFlags.flags.demoClass" },
  { key: "demo.field", propName: "demoField", slug: "demo-field", labelKey: "featureFlags.flags.demoField" },
  { key: "demo.render", propName: "demoRender", slug: "demo-render", labelKey: "featureFlags.flags.demoRender" },
  {
    key: "demo.hideAlias",
    propName: "demoHideAlias",
    slug: "demo-hide-alias",
    labelKey: "featureFlags.flags.demoHideAlias",
  },
  { key: "demo.stack.a", propName: "demoStackA", slug: "demo-stack-a", labelKey: "featureFlags.flags.demoStackA" },
  { key: "demo.stack.b", propName: "demoStackB", slug: "demo-stack-b", labelKey: "featureFlags.flags.demoStackB" },
  {
    key: "demo.compose.a",
    propName: "demoComposeA",
    slug: "demo-compose-a",
    labelKey: "featureFlags.flags.demoComposeA",
  },
  {
    key: "demo.compose.b",
    propName: "demoComposeB",
    slug: "demo-compose-b",
    labelKey: "featureFlags.flags.demoComposeB",
  },
  {
    key: "demo.form.flag",
    propName: "demoFormFlag",
    slug: "demo-form-flag",
    labelKey: "featureFlags.flags.demoFormFlag",
  },
];

/** Form snapshot built from `FeatureFlagsFormDemoModel` under the current visibility settings. */
export interface IFeatureFlagFormState {
  /** Form group built from the visible definition children. */
  form: RgxFormGroup;
  /** Registered control names. */
  controls: string[];
  /** Current form value. */
  value: Record<string, unknown>;
  /** Whether the form group is valid. */
  valid: boolean;
}

/** Visible entry paired with whether it renders hidden under `includeHidden`. */
export interface IVisibleChildEntry {
  /** Definition node. */
  child: KeyValue;
  /** Whether the node renders visually hidden under `includeHidden`. */
  hidden: boolean;
}

/**
 * Applies `resolveDefinitionVisibility` to every child definition, omitting skipped entries
 * (`renderDenied` or boolean-hidden without `includeHidden`) and reporting how many were skipped.
 * @param {object} [def] - Field definition whose children are partitioned.
 * @param {object} options - Visibility options.
 * @param {boolean} options.includeHidden - Whether hidden nodes render hidden instead of skipped.
 * @param {string} [options.operation] - Operation context.
 * @return {{ visible: IVisibleChildEntry[]; skippedCount: number }} Visible entries and skip count.
 */
export function partitionVisibleChildren(
  def: { children?: unknown[] } | undefined,
  options: { includeHidden: boolean; operation?: string }
): { visible: IVisibleChildEntry[]; skippedCount: number } {
  const visible: IVisibleChildEntry[] = [];
  let skippedCount = 0;
  for (const raw of (def?.children as KeyValue[] | undefined) ?? []) {
    const visibility = resolveDefinitionVisibility(raw, {
      inheritedIncludeHidden: options.includeHidden,
      operation: options.operation ?? OperationKeys.CREATE,
    });
    if (visibility.shouldSkip) {
      skippedCount += 1;
      continue;
    }
    visible.push({ child: raw, hidden: visibility.shouldRenderHidden });
  }
  return { visible, skippedCount };
}

/**
 * Builds the form group for `FeatureFlagsFormDemoModel` via `RgxFormService.addControlFromProps`
 * so boolean `hidden` and `includeHidden` follow the exact engine/form contract.
 * @param {RgxRenderingEngine} engine - Rendering engine resolving the decorated definition.
 * @param {object} options - Visibility options.
 * @param {boolean} options.baselineDenied - Whether the baseline namespace denies `@hideFor`.
 * @param {boolean} options.includeHidden - Whether boolean-hidden fields join the form.
 * @return {IFeatureFlagFormState} The form snapshot.
 */
export function buildFeatureFlagFormState(
  engine: RgxRenderingEngine,
  options: { baselineDenied: boolean; includeHidden: boolean }
): IFeatureFlagFormState {
  const def = engine.getDecorators(new FeatureFlagsFormDemoModel(), {
    operation: OperationKeys.CREATE,
    namespaces: options.baselineDenied ? ["feature-demo:hide"] : ["feature-demo:render"],
    includeHidden: options.includeHidden,
  });
  const form = new RgxFormGroupCtor({});
  const parentProps = {
    includeHidden: options.includeHidden,
  } as unknown as Partial<IFormComponentProperties>;
  for (const child of (def.children ?? []) as Array<{ props?: IFormComponentProperties }>) {
    if (child.props) {
      RgxFormService.addControlFromProps(form, child.props, parentProps);
    }
  }
  return {
    form,
    controls: Object.keys(form.controls),
    value: { ...form.value } as Record<string, unknown>,
    valid: form.valid,
  };
}

/**
 * Validates and extracts the submitted payload from a demo form group.
 * @param {RgxFormGroup} form - Form group to validate and extract.
 * @return {{ valid: boolean; payload: Record<string, unknown> }} The submit outcome.
 */
export function submitFeatureFlagForm(form: RgxFormGroup): {
  valid: boolean;
  payload: Record<string, unknown>;
} {
  const valid = RgxFormService.validateFields(form);
  return {
    valid,
    payload: RgxFormService.getFormData(form),
  };
}
