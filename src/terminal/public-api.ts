/**
 * @module terminal/public-api
 * @description Public surface of the `@decaf-ts/for-react/terminal` subpath.
 * @summary Exports the nine runtime names - {@link DecafTerminalApproval},
 * {@link DecafTerminalQuestion}, {@link DecafTerminalSurface}, {@link DecafTerminalEmulator},
 * {@link registerTerminalComponents}, {@link terminalApprovalTheme}, {@link terminalQuestionTheme},
 * {@link terminalSurfaceTheme} and {@link terminalEmulatorTheme} - plus the documented terminal
 * payload, prop, handle and theme types.
 */
export { DecafTerminalApproval } from "./components/terminal-approval/DecafTerminalApproval.js";
export type { DecafTerminalApprovalProps } from "./components/terminal-approval/DecafTerminalApproval.js";
export { DecafTerminalQuestion } from "./components/terminal-question/DecafTerminalQuestion.js";
export type { DecafTerminalQuestionProps } from "./components/terminal-question/DecafTerminalQuestion.js";
export { DecafTerminalSurface } from "./components/terminal-surface/DecafTerminalSurface.js";
export type { DecafTerminalSurfaceProps } from "./components/terminal-surface/DecafTerminalSurface.js";
export { DecafTerminalEmulator } from "./components/terminal-emulator/DecafTerminalEmulator.js";
export type {
  DecafTerminalEmulatorHandle,
  DecafTerminalEmulatorProps,
} from "./components/terminal-emulator/DecafTerminalEmulator.js";
export { registerTerminalComponents } from "./register-terminal.js";
export { terminalApprovalTheme } from "./components/terminal-approval/theme.js";
export type {
  ITerminalApprovalTheme,
  TerminalApprovalRow,
} from "./components/terminal-approval/theme.js";
export { terminalQuestionTheme } from "./components/terminal-question/theme.js";
export type { ITerminalQuestionTheme } from "./components/terminal-question/theme.js";
export { terminalSurfaceTheme } from "./components/terminal-surface/theme.js";
export type { ITerminalSurfaceTheme } from "./components/terminal-surface/theme.js";
export { terminalEmulatorTheme } from "./components/terminal-emulator/theme.js";
export type { ITerminalEmulatorTheme } from "./components/terminal-emulator/theme.js";
export type {
  TerminalAnswerSubmission,
  TerminalApprovalAnswerSubmission,
  TerminalApprovalArguments,
  TerminalApprovalChoice,
  TerminalApprovalDecision,
  TerminalApprovalPayload,
  TerminalApprovalTone,
  TerminalCancelRequest,
  TerminalEmulatorDataEvent,
  TerminalEmulatorResizeEvent,
  TerminalEmulatorSnapshot,
  TerminalInteractionKind,
  TerminalInteractionSnapshot,
  TerminalInteractionStatus,
  TerminalQuestionAnswer,
  TerminalQuestionAnswerSubmission,
  TerminalQuestionItem,
  TerminalQuestionOption,
  TerminalQuestionPayload,
  TerminalQuestionResult,
} from "./types.js";
