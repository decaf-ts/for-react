/**
 * @module demo/pages/HandlerFormsPage
 * @description Live-scenario demo page for the crud-form handler surfaces.
 * @summary React port of the for-angular handler-forms page: controls simulate handler writes
 * to the disabled registry and field-options registry while four forms demonstrate the
 * secondary action, delete defaults and button overrides.
 */
import React, { useRef, useState } from "react";
import type { CrudFormFieldOptions } from "../../src/lib";
import {
  DecafBadge,
  DecafButton,
  DecafCardTitle,
  DecafCrudField,
  DecafCrudForm,
  RgxFormControl,
  RgxFormGroup,
  useTranslate,
  type DecafCrudFormHandle,
} from "../../src/lib";

/** @description Field-options value accepted by the region select. */
type RegionOptions = CrudFormFieldOptions;

interface IFormGroupBundle {
  group: RgxFormGroup;
  name: RgxFormControl;
  region: RgxFormControl;
}

/** @description Creates a stable form group with the demo's two controls. */
function makeGroup(): IFormGroupBundle {
  const name = new RgxFormControl("");
  const region = new RgxFormControl("");
  return { group: new RgxFormGroup({ name, region }), name, region };
}

const STATIC_REGIONS = [
  { text: "North", value: "north" },
  { text: "South", value: "south" },
];

/**
 * @description Handler-driven forms demo page.
 * @return {React.ReactElement} The rendered page content.
 * @function HandlerFormsPage
 * @memberOf module:demo/pages/HandlerFormsPage
 */
export function HandlerFormsPage(): React.ReactElement {
  const translate = useTranslate();
  const secondaryRef = useRef<DecafCrudFormHandle>(null);
  const secondary = useRef<IFormGroupBundle | null>(null);
  const deleteDefaults = useRef<IFormGroupBundle | null>(null);
  const overrides = useRef<IFormGroupBundle | null>(null);
  const deleteOverrides = useRef<IFormGroupBundle | null>(null);
  if (!secondary.current) secondary.current = makeGroup();
  if (!deleteDefaults.current) deleteDefaults.current = makeGroup();
  if (!overrides.current) overrides.current = makeGroup();
  if (!deleteOverrides.current) deleteOverrides.current = makeGroup();

  const [lastEvent, setLastEvent] = useState("—");
  const [regionOptions, setRegionOptions] = useState<RegionOptions>(
    STATIC_REGIONS
  );
  const resolverCalls = useRef(0);

  const fields = (
    bundle: IFormGroupBundle,
    options: RegionOptions,
    operation: "create" | "delete" = "create"
  ) => (
    <div className="flex flex-col gap-6">
      <DecafCrudField
        name="name"
        path="name"
        label="Name"
        type="text"
        operation={operation}
        formGroup={bundle.group}
        formControl={bundle.name}
        translatable={false}
      />
      <DecafCrudField
        name="region"
        path="region"
        label="Region"
        type="select"
        operation={operation}
        formGroup={bundle.group}
        formControl={bundle.region}
        options={options}
        translatable={false}
      />
    </div>
  );

  const handleDisable = (): void => {
    secondaryRef.current?.setDisabled("submit", true);
    secondaryRef.current?.setDisabled("secondary", true);
  };
  const handleRelease = (): void => {
    secondaryRef.current?.resetDisabled();
  };
  const handleLoadOptions = (): void => {
    setRegionOptions([
      { text: "Loaded East", value: "east" },
      { text: "Loaded West", value: "west" },
    ]);
  };
  const handleWriteResolver = (): void => {
    const next = async (): Promise<Array<{ text: string; value: string }>> => [
      { text: `Resolved ${++resolverCalls.current}`, value: "resolved" },
    ];
    setRegionOptions(() => next);
  };
  const handleSubmitEvent = (event: { name?: string }): void => {
    setLastEvent(String(event?.name ?? "SubmitEvent"));
  };

  const secondaryBundle = secondary.current;
  const deleteBundle = deleteDefaults.current;
  const overridesBundle = overrides.current;
  const deleteOverridesBundle = deleteOverrides.current;

  return (
    <div data-testid="handler-forms-page">
      <h1
        data-testid="handler-forms-title"
        className="mb-6 text-xl font-semibold text-gray-900 dark:text-white"
      >
        {translate("demo.handlerForms.title")}
      </h1>
      <p className="mt-2 mb-6 text-sm text-gray-500 dark:text-gray-400">
        {translate("demo.handlerForms.hint")}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <DecafButton fill="outline" type="button" onClick={handleDisable}>
          {translate("demo.handlerForms.disable")}
        </DecafButton>
        <DecafButton fill="outline" type="button" onClick={handleRelease}>
          {translate("demo.handlerForms.release")}
        </DecafButton>
        <DecafButton fill="outline" type="button" onClick={handleLoadOptions}>
          {translate("demo.handlerForms.loadOptions")}
        </DecafButton>
        <DecafButton fill="outline" type="button" onClick={handleWriteResolver}>
          {translate("demo.handlerForms.writeResolver")}
        </DecafButton>
      </div>
      <div className="mt-6 flex items-center gap-2">
        <span className="text-sm text-gray-500 dark:text-gray-400">
          {translate("demo.handlerForms.lastEvent")}
        </span>
        <DecafBadge data-testid="last-event-badge" content={lastEvent} />
      </div>

      <div className="mt-8 space-y-10">
        <section>
          <DecafCardTitle
            content="demo.handlerForms.secondaryTitle"
            translatable
            ariaLevel="2"
          />
          <DecafCrudForm
            ref={secondaryRef}
            formGroup={secondaryBundle.group}
            locale="demo.handlerForms"
            buttons={{
              submit: { label: "save" },
              secondary: {
                text: "demo.handlerForms.saveDraft",
                event: "saveDraft",
                color: "secondary",
                icon: "ti-device-floppy",
              },
            }}
            onSubmit={handleSubmitEvent}
            onSubmitInvalid={() => setLastEvent("submitInvalid")}
          >
            {fields(secondaryBundle, regionOptions)}
          </DecafCrudForm>
        </section>

        <section>
          <DecafCardTitle
            content="demo.handlerForms.deleteDefaultsTitle"
            translatable
            ariaLevel="2"
          />
          <DecafCrudForm
            formGroup={deleteBundle.group}
            operation="delete"
            modelId="demo-1"
            onSubmit={handleSubmitEvent}
          >
            {fields(deleteBundle, STATIC_REGIONS, "delete")}
          </DecafCrudForm>
        </section>

        <section>
          <DecafCardTitle
            content="demo.handlerForms.overridesTitle"
            translatable
            ariaLevel="2"
          />
          <DecafCrudForm
            formGroup={overridesBundle.group}
            buttons={{
              submit: { label: "submit", color: "warning", fill: "outline" },
              clear: { fill: "light" },
            }}
            onSubmit={handleSubmitEvent}
          >
            {fields(overridesBundle, STATIC_REGIONS)}
          </DecafCrudForm>
        </section>

        <section>
          <DecafCardTitle
            content="demo.handlerForms.deleteOverridesTitle"
            translatable
            ariaLevel="2"
          />
          <DecafCrudForm
            formGroup={deleteOverridesBundle.group}
            operation="delete"
            modelId="demo-1"
            buttons={{
              submit: {},
              delete: { color: "warning", icon: "ti-trash-off", iconSlot: "end" },
            }}
            onSubmit={handleSubmitEvent}
          >
            {fields(deleteOverridesBundle, STATIC_REGIONS, "delete")}
          </DecafCrudForm>
        </section>
      </div>
    </div>
  );
}
