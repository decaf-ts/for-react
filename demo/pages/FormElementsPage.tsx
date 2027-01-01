/**
 * @module demo/pages/FormElementsPage
 * @description Validation page for every library form element.
 * @summary React port of the for-angular form-elements page: three model-driven forms (wrapped,
 * unwrapped and dynamic late-joined fieldset) rendered inside the shared page card frame.
 */
import React from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { DecafCardTitle, DecafRenderer } from "../../src/lib";
import { FormElementsWrappedForm } from "../forms/FormElementsWrappedForm";
import { FormElementsUnwrappedForm } from "../forms/FormElementsUnwrappedForm";
import { FormElementsDynamicForm } from "../forms/FormElementsDynamicForm";

/**
 * @description Form-elements validation page.
 * @return {React.ReactElement} The rendered page content.
 * @function FormElementsPage
 * @memberOf module:demo/pages/FormElementsPage
 */
export function FormElementsPage(): React.ReactElement {
  const wrappedForm = React.useMemo(() => new FormElementsWrappedForm(), []);
  const unwrappedForm = React.useMemo(() => new FormElementsUnwrappedForm(), []);
  const dynamicForm = React.useMemo(() => new FormElementsDynamicForm(), []);

  return (
    <main data-testid="form-elements-page">
      <DecafCardTitle
        data-testid="form-elements-title"
        content="formElementsPage.title"
        translatable
      />
      <div className="dcf-grid dcf-grid-medium dcf-child-width-1-1 dcf-child-width-1-2@l">
        <section className="min-w-0">
          <DecafCardTitle
            ariaLevel="2"
            content="formElementsPage.wrapped_title"
            translatable
          />
          <DecafRenderer
            model={wrappedForm}
            operation={OperationKeys.CREATE}
          />
        </section>
        <section className="min-w-0">
          <DecafCardTitle
            ariaLevel="2"
            content="formElementsPage.unwrapped_title"
            translatable
          />
          <DecafRenderer
            model={unwrappedForm}
            operation={OperationKeys.CREATE}
          />
        </section>
        <section className="min-w-0">
          <DecafCardTitle
            ariaLevel="2"
            content="formElementsPage.dynamic_title"
            translatable
          />
          <DecafRenderer
            model={dynamicForm}
            operation={OperationKeys.CREATE}
          />
        </section>
      </div>
    </main>
  );
}
