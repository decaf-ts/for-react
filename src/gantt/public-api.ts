/**
 * @module gantt/public-api
 * @description Public surface of the `@decaf-ts/for-react/gantt` subpath.
 * @summary Exports the fourteen runtime names - {@link DecafGantt},
 * {@link registerGanttComponents}, {@link ganttTheme}, the two constants and the nine pure
 * helpers - plus the reference theme/event types and the component prop and handle types.
 * Mapping and locale internals stay private to the entry.
 */
export { DecafGantt } from "./components/gantt/DecafGantt.js";
export type { DecafGanttProps, DecafGanttHandle } from "./components/gantt/DecafGantt.js";
export { registerGanttComponents } from "./register-gantt.js";
export { ganttTheme } from "./components/gantt/theme.js";
export type {
  GanttDateInput,
  GanttViewScale,
  GanttDependencyType,
  GanttDependency,
  GanttDependencyInput,
  GanttConfig,
  GanttFieldMap,
  GanttTaskDateRange,
  GanttDateChangeReason,
  GanttDateChangeMode,
  GanttDateChangeRejectionReason,
  GanttProgressChangeReason,
  GanttProgressChangeRejectionReason,
  GanttTaskSelectionEvent,
  GanttTaskDateChangeEvent,
  GanttTaskDateChangeRejectedEvent,
  GanttTaskProgressChangeEvent,
  GanttTaskProgressChangeRejectedEvent,
  GanttBarTemplateContext,
  GanttGroupTemplateContext,
  GanttTaskDetailTemplateContext,
  GanttModelIssueCode,
  GanttModelIssue,
  IGanttTheme,
} from "./components/gantt/theme.js";
export { GANTT_VIEW_SCALES, GANTT_DEPENDENCY_TYPES } from "./components/gantt/theme.js";
export {
  ganttConfigFromFields,
  normalizeGanttDate,
  ganttDateOnly,
  toGanttDateRange,
  addGanttDays,
  startOfGanttDay,
  sameGanttInstant,
  ganttDependencyType,
  validateGanttModel,
} from "./components/gantt/gantt.utils.js";
