import React, { useRef } from "react";
import {
  DecafCrudField,
  DecafCrudForm,
  RgxFormControl,
  RgxFormGroup,
  type Option,
} from "../../src/lib";
import { useTranslate } from "../../src/lib";

export interface DemoFormField {
  name: string;
  label: string;
  type?: string;
  placeholder?: string;
  required?: boolean;
  readonly?: boolean;
  options?: Option[];
}

export interface DemoFormProps {
  id: string;
  fields: DemoFormField[];
  initialValues?: Record<string, unknown>;
  submitLabel?: string;
  onSubmit?: (data: Record<string, unknown>) => void;
  onCancel?: () => void;
}

function createFormGroup(
  fields: DemoFormField[],
  initialValues: Record<string, unknown> = {}
): RgxFormGroup {
  const controls: Record<string, RgxFormControl> = {};
  fields.forEach((field) => {
    const requiredValidator = field.required
      ? (candidate: { value?: unknown }) => {
          const value = candidate.value;
          return value === undefined || value === null || value === ""
            ? { required: true }
            : null;
        }
      : undefined;
    controls[field.name] = new RgxFormControl(initialValues[field.name], {
      validators: requiredValidator,
    });
  });
  return new RgxFormGroup(controls);
}

export function DemoForm({
  id,
  fields,
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
}: DemoFormProps) {
  void onCancel;
  const translate = useTranslate();
  const groupRef = useRef<{ id: string; group: RgxFormGroup } | null>(null);
  if (!groupRef.current || groupRef.current.id !== id) {
    groupRef.current = { id, group: createFormGroup(fields, initialValues) };
  }
  const group = groupRef.current.group;

  return (
    <DecafCrudForm
      formGroup={group}
      action={submitLabel ? translate(submitLabel) : undefined}
      onSubmit={(event) =>
        onSubmit?.(event.data as Record<string, unknown>)
      }
    >
      {fields.map((field) => (
        <DecafCrudField
          key={field.name}
          name={field.name}
          path={field.name}
          label={translate(field.label)}
          placeholder={
            field.placeholder ? translate(field.placeholder) : undefined
          }
          type={field.type || "text"}
          required={field.required}
          readonly={field.readonly}
          options={field.options}
          formGroup={group}
        />
      ))}
    </DecafCrudForm>
  );
}
