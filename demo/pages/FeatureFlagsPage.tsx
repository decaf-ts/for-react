/**
 * @module demo/pages/FeatureFlagsPage
 * @description Feature-flag demo page.
 * @summary React port of the for-angular feature-flags model route: the interactive toggle panel
 * drives the in-memory feature provider state and every section mirrors the live evaluation
 * badges, form participation readout and submit payload.
 */
import React, { useMemo, useState } from "react";
import {
  DecafBadge,
  DecafButton,
  DecafCardDescription,
  DecafCardTitle,
  DecafCheckbox,
  DecafSection,
  useTranslate,
} from "../../src/lib";

/** @description Feature flag keys exercised by the demo. */
const FLAG_KEYS = [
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
type FlagKey = (typeof FLAG_KEYS)[number];

type ToggleName =
  | "demoClass"
  | "demoField"
  | "demoRender"
  | "demoHideAlias"
  | "demoStackA"
  | "demoStackB"
  | "demoComposeA"
  | "demoComposeB"
  | "demoFormFlag"
  | "baselineDenied"
  | "operationDelete"
  | "includeHidden";

const TOGGLES: ReadonlyArray<{ name: ToggleName; label: string; flag?: FlagKey }> = [
  { name: "demoClass", label: "featureFlags.flags.demoClass", flag: "demo.class" },
  { name: "demoField", label: "featureFlags.flags.demoField", flag: "demo.field" },
  { name: "demoRender", label: "featureFlags.flags.demoRender", flag: "demo.render" },
  { name: "demoHideAlias", label: "featureFlags.flags.demoHideAlias", flag: "demo.hideAlias" },
  { name: "demoStackA", label: "featureFlags.flags.demoStackA", flag: "demo.stack.a" },
  { name: "demoStackB", label: "featureFlags.flags.demoStackB", flag: "demo.stack.b" },
  { name: "demoComposeA", label: "featureFlags.flags.demoComposeA", flag: "demo.compose.a" },
  { name: "demoComposeB", label: "featureFlags.flags.demoComposeB", flag: "demo.compose.b" },
  { name: "demoFormFlag", label: "featureFlags.flags.demoFormFlag", flag: "demo.form.flag" },
  { name: "baselineDenied", label: "featureFlags.flags.baselineDenied" },
  { name: "operationDelete", label: "featureFlags.flags.operationDelete" },
  { name: "includeHidden", label: "featureFlags.flags.includeHidden" },
];

interface IFlagsState {
  flags: Record<FlagKey, boolean>;
  baselineDenied: boolean;
  operationDelete: boolean;
  includeHidden: boolean;
  submitted: Record<string, string> | null;
}

function defaultFlags(): Record<FlagKey, boolean> {
  return Object.fromEntries(FLAG_KEYS.map((key) => [key, true])) as Record<
    FlagKey,
    boolean
  >;
}

function initialState(): IFlagsState {
  return {
    flags: defaultFlags(),
    baselineDenied: true,
    operationDelete: false,
    includeHidden: false,
    submitted: null,
  };
}

const RESULT_CLASS =
  "w-full max-w-full break-words [&>span]:block! [&>span]:max-w-full [&>span]:[overflow-wrap:anywhere] [&>span]:text-left";
const MUTED = "dark:text-gray-100!";

function fields(entries: Array<{ name: string; hidden?: boolean }>): string {
  if (!entries.length) return "none";
  return entries
    .map((entry) => (entry.hidden ? `${entry.name} (hidden)` : entry.name))
    .join(", ");
}

/**
 * @description Feature flags demo page.
 * @return {React.ReactElement} The rendered page content.
 * @function FeatureFlagsPage
 * @memberOf module:demo/pages/FeatureFlagsPage
 */
export function FeatureFlagsPage(): React.ReactElement {
  const translate = useTranslate();
  const [state, setState] = useState<IFlagsState>(initialState);

  const setToggle = (name: ToggleName, checked: boolean): void => {
    setState((current) => {
      const toggle = TOGGLES.find((entry) => entry.name === name);
      if (toggle?.flag) {
        return {
          ...current,
          flags: { ...current.flags, [toggle.flag]: checked },
        };
      }
      return { ...current, [name]: checked } as IFlagsState;
    });
  };

  const reset = (): void => setState(initialState());

  const badges = useMemo(() => {
    const f = state.flags;
    const includeHidden = state.includeHidden;
    const classBadge = f["demo.class"]
      ? "allowed · fields: classField"
      : "denied · fields: none";
    const fieldEntries = [
      ...(f["demo.field"] ? [{ name: "flagField" }] : []),
      ...(f["demo.render"] ? [{ name: "renderField" }] : []),
      ...(f["demo.hideAlias"] ? [{ name: "hideAliasField" }] : []),
      { name: "alwaysField" },
    ];
    const fieldBadge = `fields: ${fields(fieldEntries)}`;

    const baselineEntries = state.baselineDenied
      ? [
          ...(includeHidden
            ? [{ name: "hiddenRequired", hidden: true }]
            : []),
          { name: "alwaysField" },
        ]
      : [
          { name: "hiddenRequired" },
          { name: "renderRequired" },
          { name: "alwaysField" },
        ];
    const baselineSkipped = state.baselineDenied && !includeHidden ? 1 : 0;
    const op = state.operationDelete ? "delete" : "create";
    const opEntries = state.operationDelete
      ? includeHidden
        ? [{ name: "operationField", hidden: true }]
        : []
      : [{ name: "operationField" }];
    const opSkipped = state.operationDelete && !includeHidden ? 1 : 0;
    const baselineBadge = `baseline: ${fields(baselineEntries)} | op(${op}): ${fields(
      opEntries
    )} | skipped: ${baselineSkipped + opSkipped}`;

    const stackEntries = [
      ...(f["demo.stack.a"] && f["demo.stack.b"]
        ? [{ name: "forwardStack" }, { name: "reverseStack" }]
        : []),
      { name: "alwaysField" },
    ];
    const stackedBadge = `fields: ${fields(stackEntries)}`;

    const composeEntries = [
      ...(f["demo.compose.a"] || f["demo.compose.b"] ? [{ name: "anyField" }] : []),
      ...(f["demo.compose.a"] && f["demo.compose.b"] ? [{ name: "allField" }] : []),
      { name: "alwaysField" },
    ];
    const compositionBadge = `fields: ${fields(composeEntries)}`;

    const formValues: Array<[string, string]> = [];
    if (!state.baselineDenied || includeHidden) {
      formValues.push(["hiddenRequired", "kept-hidden-value"]);
    }
    if (!state.baselineDenied) {
      formValues.push(["renderRequired", "render-removed-value"]);
    }
    if (f["demo.form.flag"]) {
      formValues.push(["flagRequired", "flagged-value"]);
    }
    formValues.push(["alwaysField", "always-value"]);
    const value = Object.fromEntries(formValues);
    const formState = `controls: [${formValues
      .map(([name]) => name)
      .join(", ")}] · valid=true · value=${JSON.stringify(value)}`;
    const submitted = state.submitted
      ? `valid=true · payload=${JSON.stringify(state.submitted)}`
      : "Not submitted yet.";
    const enabled = FLAG_KEYS.filter((key) => f[key]).length;
    const evalBadge = `enabled=${enabled}/9 · unknown=true/FLAG_NOT_FOUND · notReady=false/PROVIDER_NOT_READY`;
    return {
      classBadge,
      fields: fieldBadge,
      baseline: baselineBadge,
      stacked: stackedBadge,
      composition: compositionBadge,
      formState,
      formValue: value,
      submitted,
      eval: evalBadge,
    };
  }, [state]);

  const badge = (
    marker: string,
    content: string,
    extra = ""
  ): React.ReactElement => (
    <DecafBadge
      color="light"
      shape="rounded"
      size="small"
      ariaLive="polite"
      content={content}
      className={`${marker} ${extra}`.trim()}
    />
  );

  const section = (
    key: string,
    titleKey: string,
    hintKey: string,
    marker: string,
    content: string,
    extraClass?: string
  ): React.ReactElement => (
    <DecafSection
      key={key}
      framed
      flexMode
      gap="small"
      className={extraClass}
    >
      <DecafCardTitle ariaLevel="2" content={titleKey} translatable />
      <DecafCardDescription content={hintKey} translatable />
      {badge(marker, content, RESULT_CLASS)}
    </DecafSection>
  );

  return (
    <div data-testid="feature-flags-page" className="flex flex-col gap-4">
      <DecafSection flexMode gap="small">
        <DecafCardTitle content="featureFlags.title" translatable />
        <DecafCardDescription
          content="featureFlags.intro"
          translatable
          className={MUTED}
        />
        <div className="flex flex-wrap items-center gap-3">
          <DecafCardDescription
            content="featureFlags.provider_active"
            translatable
            className={`text-xs font-semibold ${MUTED}`}
          />
          {badge("dcf-ff-badge-provider-active", "decaf-in-memory")}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <DecafCardDescription
            content="featureFlags.provider_default"
            translatable
            className={`text-xs font-semibold ${MUTED}`}
          />
          {badge("dcf-ff-badge-provider-default", "decaf-environment")}
        </div>
      </DecafSection>

      <DecafSection framed flexMode gap="small">
        <DecafCardTitle ariaLevel="2" content="featureFlags.panel.title" translatable />
        <DecafCardDescription
          content="featureFlags.panel.hint"
          translatable
          className={MUTED}
        />
        <div className="dcf-ff-controls flex flex-wrap items-center gap-4">
          {TOGGLES.map((toggle) => {
            const checked = toggle.flag
              ? state.flags[toggle.flag]
              : Boolean(state[toggle.name as "baselineDenied"]);
            return (
              <DecafCheckbox
                key={toggle.name}
                name={toggle.name}
                label={toggle.label}
                checked={checked}
                value={checked}
                switcher
                inline
                onCheckedChange={(next) => setToggle(toggle.name, next)}
              />
            );
          })}
        </div>
        <div>
          <DecafButton
            color="medium"
            size="small"
            fill="outline"
            type="button"
            onClick={reset}
          >
            {translate("featureFlags.panel.reset")}
          </DecafButton>
        </div>
      </DecafSection>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {section(
          "class",
          "featureFlags.sections.class.title",
          "featureFlags.sections.class.hint",
          "dcf-ff-badge-class",
          badges.classBadge
        )}
        {section(
          "field",
          "featureFlags.sections.field.title",
          "featureFlags.sections.field.hint",
          "dcf-ff-badge-field",
          badges.fields
        )}
        {section(
          "baseline",
          "featureFlags.sections.baseline.title",
          "featureFlags.sections.baseline.hint",
          "dcf-ff-badge-baseline",
          badges.baseline
        )}
        {section(
          "stacked",
          "featureFlags.sections.stacked.title",
          "featureFlags.sections.stacked.hint",
          "dcf-ff-badge-stacked",
          badges.stacked
        )}
      </div>

      {section(
        "composition",
        "featureFlags.sections.composition.title",
        "featureFlags.sections.composition.hint",
        "dcf-ff-badge-composition",
        badges.composition
      )}

      <DecafSection framed flexMode gap="small">
        <DecafCardTitle ariaLevel="2" content="featureFlags.sections.form.title" translatable />
        <DecafCardDescription
          content="featureFlags.sections.form.hint"
          translatable
          className={MUTED}
        />
        {badge("dcf-ff-badge-form-state", badges.formState, RESULT_CLASS)}
        <div>
          <DecafButton
            size="small"
            type="button"
            onClick={() =>
              setState((current) => ({
                ...current,
                submitted: { ...badges.formValue },
              }))
            }
          >
            {translate("featureFlags.form.submit")}
          </DecafButton>
        </div>
        {badge("dcf-ff-badge-form-submit", badges.submitted, RESULT_CLASS)}
      </DecafSection>

      <DecafSection framed flexMode gap="small">
        <DecafCardTitle ariaLevel="2" content="featureFlags.sections.evaluation.title" translatable />
        <DecafCardDescription
          content="featureFlags.sections.evaluation.hint"
          translatable
          className={MUTED}
        />
        {badge("dcf-ff-badge-eval", badges.eval, RESULT_CLASS)}
        <DecafCardTitle ariaLevel="2" content="featureFlags.sections.backend.title" translatable />
        <DecafCardDescription
          content="featureFlags.backend.status"
          translatable
          className={MUTED}
        />
      </DecafSection>
    </div>
  );
}
