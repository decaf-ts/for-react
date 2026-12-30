/**
 * @module gantt/components/gantt/gantt-task-detail.handler
 * @description Field-change boundary of the Gantt task detail form.
 * @summary Exposes {@link IGanttTaskDetailHost}, the typed contract the chart offers to its detail
 * form, and {@link GanttTaskDetailHandler}, the single entry point of the detail fields' change
 * events: it commits through the host and keeps a rejection message on the changed field's own
 * form control so the field renders the error slot itself.
 */
import type { RgxFormControl } from '../../../lib/engine/form-controls.js';
import type { IRgxNode, IRgxRenderSession } from '../../../lib/engine/interfaces.js';
import { RgxEventHandler } from '../../../lib/handlers/RgxEventHandler.js';

/**
 * @description Outcome of one detail commit attempted by the chart host.
 * @summary `accepted` tells the handler whether the chart accepted the change; on refusal
 * `message` is the translated rejection text the handler writes into the field's control.
 * @interface IGanttTaskDetailCommitResult
 * @memberOf module:gantt/components/gantt/gantt-task-detail.handler
 */
export interface IGanttTaskDetailCommitResult {
  /** @description Whether the chart accepted and emitted the requested change. */
  readonly accepted: boolean;
  /** @description Translated rejection text, present only when the change was refused. */
  readonly message?: string;
}

/**
 * @description Typed boundary between the detail form handler and the Gantt chart.
 * @summary What the detail form needs from the chart: commit a date or progress change through the
 * chart's controlled operations and return the outcome with its rejection message. The chart
 * provides one adapter per model instance, so multiple charts never share state.
 * @interface IGanttTaskDetailHost
 * @memberOf module:gantt/components/gantt/gantt-task-detail.handler
 */
export interface IGanttTaskDetailHost {
  /**
   * @description Commits a start or end date change for the task being edited.
   * @param {'start' | 'end'} field - Date field that changed.
   * @param {string} value - New `yyyy-MM-dd` date selected in the field.
   * @return {IGanttTaskDetailCommitResult} Whether the chart accepted the change and, on
   * refusal, the translated rejection message.
   */
  commitDetailDate(field: 'start' | 'end', value: string): IGanttTaskDetailCommitResult;
  /**
   * @description Commits a progress change for the task being edited.
   * @param {unknown} value - Raw committed value from the progress input (percentage 0-100).
   * @return {IGanttTaskDetailCommitResult} Whether the chart accepted the change and, on
   * refusal, the translated rejection message.
   */
  commitDetailProgress(value: unknown): IGanttTaskDetailCommitResult;
}

/**
 * @description Detail field change event payload.
 * @summary The `changeEvent` detail emitted by the date picker and the number input carries the
 * raw committed value in `value`.
 * @interface IGanttTaskDetailChangeEvent
 * @memberOf module:gantt/components/gantt/gantt-task-detail.handler
 */
export interface IGanttTaskDetailChangeEvent {
  /** @description Raw value committed by the field. */
  readonly value?: unknown;
}

/**
 * @description Minimal surface of a rendered detail field node read by the handler.
 * @summary Accepts both the rendered engine node (string `name`, `props.formControl`, session
 * object) and the method-style test shape (`name()`, `formControl()`, `session()`).
 * @interface IGanttTaskDetailField
 * @memberOf module:gantt/components/gantt/gantt-task-detail.handler
 */
export interface IGanttTaskDetailField {
  /** @description Property name of the field (`start`, `end` or `progress`). */
  readonly name?: string | (() => string);
  /** @description Form control bound to the field, when the field exposes it. */
  readonly formControl?: RgxFormControl | (() => RgxFormControl | undefined);
  /** @description Node props carrying the bound control on an engine-materialized field. */
  readonly props?: Readonly<Record<string, unknown>>;
  /**
   * @description Owning render session carrying the model and the root form group.
   * @return {Object | undefined} Session snapshot with the rendered model and its form group.
   */
  readonly session?:
    | {
        readonly model?: unknown;
        readonly formGroup?: { get(path: string): RgxFormControl | null };
        readonly root?: { readonly props?: Readonly<Record<string, unknown>> };
      }
    | (() =>
        | {
            readonly model?: unknown;
            readonly formGroup?: { get(path: string): RgxFormControl | null };
            readonly root?: { readonly props?: Readonly<Record<string, unknown>> };
          }
        | undefined);
}

interface ResolvedSession {
  readonly model?: unknown;
  readonly formGroup?: { get(path: string): RgxFormControl | null };
  readonly root?: { readonly props?: Readonly<Record<string, unknown>> };
}

function resolveSession(component: IGanttTaskDetailField): ResolvedSession | undefined {
  const raw = component.session;
  if (typeof raw === 'function') return (raw as () => ResolvedSession | undefined)();
  return raw;
}

function resolveName(component: IGanttTaskDetailField, name: string): string {
  const raw = component.name;
  const value = typeof raw === 'function' ? raw() : raw;
  if (typeof value === 'string' && value) return value;
  const propName = component.props?.['name'];
  if (typeof propName === 'string' && propName) return propName;
  return typeof name === 'string' ? name : '';
}

function resolveControl(
  component: IGanttTaskDetailField,
  field: string,
  session: ResolvedSession | undefined
): RgxFormControl | undefined {
  const raw = component.formControl;
  const exposed = typeof raw === 'function' ? raw() : raw;
  if (exposed) return exposed;
  const propControl = component.props?.['formControl'];
  if (propControl) return propControl as RgxFormControl;
  return session?.formGroup?.get(field) ?? undefined;
}

function resolveHost(component: IGanttTaskDetailField, session: ResolvedSession | undefined) {
  const sessionModel = session?.model as { readonly detailHost?: IGanttTaskDetailHost } | undefined;
  if (sessionModel?.detailHost) return sessionModel.detailHost;
  const rootModel = session?.root?.props?.['model'] as
    | { readonly detailHost?: IGanttTaskDetailHost }
    | undefined;
  if (rootModel?.detailHost) return rootModel.detailHost;
  const nodeModel = component.props?.['model'] as
    | { readonly detailHost?: IGanttTaskDetailHost }
    | undefined;
  return nodeModel?.detailHost;
}

/**
 * @description Handler of the Gantt task detail form fields.
 * @summary Routes each `changeEvent` of the detail fields to the chart host stored on the
 * rendered model and writes a refused commit's translated message onto the changed field's own
 * control. A valid commit clears only that field's error. The no-op `SubmitEvent` consumes an
 * implicit Enter submit so it never reaches the persistence pipeline.
 * @class GanttTaskDetailHandler
 * @extends {RgxEventHandler}
 * @memberOf module:gantt/components/gantt/gantt-task-detail.handler
 */
export class GanttTaskDetailHandler extends RgxEventHandler {
  /**
   * @description Handles a detail field change event bound to the emitting field node.
   * @summary Resolves the chart host from the rendered model, clears the field's own error,
   * commits the value through the host and writes `{ ganttRejection: message }` on refusal
   * (rendered in the field's own error slot); a valid commit leaves the control error-free.
   * The control is marked dirty and touched so the field shows its error state.
   * @param {IGanttTaskDetailField} component - Emitting field node.
   * @param {IGanttTaskDetailChangeEvent} event - Field change payload.
   * @param {string} name - Property name of the emitting field.
   * @return {void}
   */
  ChangeEvent(component: IGanttTaskDetailField, event: IGanttTaskDetailChangeEvent, name: string): void {
    const session = resolveSession(component);
    const host = resolveHost(component, session);
    if (!host) return;
    const field = resolveName(component, name);
    if (field !== 'start' && field !== 'end' && field !== 'progress') return;
    const control = resolveControl(component, field, session);
    if (!control) return;
    control.setErrors(null);
    const value = event?.value;
    const result =
      field === 'progress'
        ? host.commitDetailProgress(value)
        : host.commitDetailDate(field, typeof value === 'string' ? value : String(value ?? ''));
    if (!result.accepted && result.message) {
      control.setErrors({ ganttRejection: result.message });
    }
    control.markAsDirty();
    control.markAsTouched();
  }

  /**
   * @description Consumes the detail form's submit event as a no-op.
   * @summary An implicit Enter submit stays inside the form and never reaches the persistence
   * pipeline; the detail fields commit immediately on change.
   * @return {void}
   */
  SubmitEvent(): void {
    // no-op: detail fields commit on change; an implicit Enter submit must not persist
  }
}

/** Engine node and session types referenced for the type-only contract. */
export type { IRgxNode, IRgxRenderSession };
