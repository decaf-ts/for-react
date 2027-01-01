/**
 * @module app/handlers/FormElementsSubmitHandler
 * @description Validation-only submit handler for the form-elements page.
 * @summary Owns the submit event of both form-elements demo forms and deliberately skips
 * persistence.
 */
import { RgxEventHandler } from "../../src/lib";

/** @description No-op owner of the demo forms' submit event. */
export class FormElementsSubmitHandler extends RgxEventHandler {
  /** @description Receives the validated submit event without persisting. */
  override async handle(): Promise<void> {
    return Promise.resolve();
  }
}
