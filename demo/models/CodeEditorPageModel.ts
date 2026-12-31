/**
 * @module app/models/CodeEditorPageModel
 * @description Model route version of the code editor demo.
 * @summary Ported from `../for-angular/src/app/models/CodeEditorPageModel.ts`: a controls section
 * (editor mode and reset on one row, the editor, then the example buttons) beside a status
 * section (line and character counts, syntax status and the latest emitted code), rendered
 * through the default page's renderer with no page class; state is driven by
 * {@link CodeEditorHandler}.
 */
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  HTML5InputTypes,
  uichild,
  uielement,
  uilayout,
  uilayoutprop,
  uion,
  uionclick,
  uionrender,
} from "@decaf-ts/ui-decorators";
import { CODE_EDITOR_SNIPPETS, CodeEditorHandler } from "../handlers/CodeEditorHandler";

/** @description Available modes for the editor selector. */
const MODE_OPTIONS = [
  { value: "code", text: "codeEditorPage.mode_code" },
  { value: "formula", text: "codeEditorPage.mode_formula" },
];

/** @description Example the editor starts with. */
const DEFAULT_SNIPPET = CODE_EDITOR_SNIPPETS["snippetTransform"];

/**
 * @description Small uppercase label of the page's section titles.
 * @summary The `!` modifiers win over the title base classes (`text-2xl font-bold ...`).
 */
const LABEL_CLASS =
  "mb-0! text-theme-xs! font-normal! uppercase tracking-widest text-gray-500! dark:text-gray-400!";

/**
 * @description Row rhythm of the page: 8px between the rows of a section, cells aligned to the bottom.
 * @summary React DOM equivalent of the Angular `ngx-decaf-grid` selectors: the section renders
 * `section > section > div.dcf-grid` rows.
 */
const ROW_CLASS =
  "[&_div.dcf-grid+div.dcf-grid]:mt-2! [&_div.dcf-grid]:mb-0! [&_div.dcf-grid]:items-end!";

/**
 * @description Editor box: full width and 20rem tall in code mode, the height the hand-written page
 * gives its editor.
 */
const EDITOR_CLASS = "w-full [&:not(.dcf-code-editor-host--formula)]:h-80";

/**
 * Editor mode, reset and examples around the editor: the left panel of the page.
 */
@uilayout("ngx-decaf-section", true)
@model()
export class CodeEditorControlsModel extends Model {
  constructor(args: ModelArg<CodeEditorControlsModel> = {}) {
    super(args);
    this.mode = "code";
  }

  @uielement("ngx-decaf-select", {
    label: "codeEditorPage.mode_label",
    type: HTML5InputTypes.SELECT,
    options: MODE_OPTIONS,
  })
  @uion({ render: () => CodeEditorHandler, changeEvent: () => CodeEditorHandler })
  @uilayoutprop("auto", 1)
  mode!: string;

  @uielement("ngx-decaf-button", {
    label: "codeEditorPage.reset",
    size: "small",
    fill: "outline",
  })
  @uionclick(() => CodeEditorHandler)
  @uilayoutprop("auto", 1)
  reset!: string;

  @uielement("ngx-decaf-code-editor", {
    mode: "code",
    code: DEFAULT_SNIPPET.code,
    className: EDITOR_CLASS,
  })
  @uion({ render: () => CodeEditorHandler, codeChange: () => CodeEditorHandler })
  @uilayoutprop("full", 2)
  editor!: string;

  @uielement("ngx-decaf-card-title", {
    ariaLevel: "2",
    content: "codeEditorPage.snippets_label",
    translatable: true,
    className: LABEL_CLASS,
  })
  @uilayoutprop("full", 3)
  snippetsLabel!: string;

  @uielement("ngx-decaf-button", {
    label: "codeEditorPage.snippet_transform",
    size: "small",
    fill: "outline",
  })
  @uionclick(() => CodeEditorHandler)
  @uilayoutprop("auto", 4)
  snippetTransform!: string;

  @uielement("ngx-decaf-button", {
    label: "codeEditorPage.snippet_filter",
    size: "small",
    fill: "outline",
  })
  @uionclick(() => CodeEditorHandler)
  @uilayoutprop("auto", 4)
  snippetFilter!: string;

  @uielement("ngx-decaf-button", {
    label: "codeEditorPage.snippet_formula",
    size: "small",
    fill: "outline",
  })
  @uionclick(() => CodeEditorHandler)
  @uilayoutprop("auto", 4)
  snippetFormula!: string;
}

/**
 * Line and character counts, syntax status and the latest emitted code: the right panel of the page.
 */
@uilayout("ngx-decaf-section", true)
@model()
export class CodeEditorStatusModel extends Model {
  constructor(args: ModelArg<CodeEditorStatusModel> = {}) {
    super(args);
  }

  @uielement("ngx-decaf-card-title", {
    ariaLevel: "2",
    content: "codeEditorPage.status_title",
    translatable: true,
    className: LABEL_CLASS,
  })
  @uilayoutprop("full", 1)
  statusTitle!: string;

  @uielement("ngx-decaf-card-title", {
    ariaLevel: "3",
    content: "codeEditorPage.lines_label",
    translatable: true,
    className: LABEL_CLASS,
  })
  @uilayoutprop(1, 2)
  linesLabel!: string;

  @uielement("ngx-decaf-card-title", {
    ariaLevel: "3",
    content: "codeEditorPage.characters_label",
    translatable: true,
    className: LABEL_CLASS,
  })
  @uilayoutprop(1, 2)
  charactersLabel!: string;

  @uielement("ngx-decaf-badge", {
    fill: "clear",
    size: "large",
    color: "dark",
    className: "dcf-code-editor-model-lines text-2xl! font-bold! -ml-2",
  })
  @uionrender(() => CodeEditorHandler)
  @uilayoutprop(1, 3)
  lines!: string;

  @uielement("ngx-decaf-badge", {
    fill: "clear",
    size: "large",
    color: "dark",
    className: "dcf-code-editor-model-characters text-2xl! font-bold! -ml-2",
  })
  @uionrender(() => CodeEditorHandler)
  @uilayoutprop(1, 3)
  characters!: string;

  @uielement("ngx-decaf-badge", {
    fill: "solid",
    color: "primary",
    ariaLive: "polite",
    className: "dcf-code-editor-model-status",
  })
  @uionrender(() => CodeEditorHandler)
  @uilayoutprop("full", 4)
  status!: string;

  @uielement("ngx-decaf-card-title", {
    ariaLevel: "2",
    content: "codeEditorPage.emitted_title",
    translatable: true,
    className: LABEL_CLASS,
  })
  @uilayoutprop("full", 5)
  emittedTitle!: string;

  @uielement("ngx-decaf-badge", {
    fill: "clear",
    color: "light",
    className:
      "dcf-code-editor-model-emitted w-full -ml-2 justify-start! text-left font-mono whitespace-pre-wrap break-words",
  })
  @uionrender(() => CodeEditorHandler)
  @uilayoutprop("full", 6)
  emitted!: string;
}

/**
 * Root model for the model-driven code editor route.
 */
@uilayout("ngx-decaf-section", true, 1, {
  match: false,
  centered: false,
  gap: "small",
})
@model()
export class CodeEditorPageModel extends Model {
  constructor(args: ModelArg<CodeEditorPageModel> = {}) {
    super(args);
  }

  @uichild(CodeEditorControlsModel.name, "ngx-decaf-section", {
    flexMode: true,
    framed: true,
    gap: "small",
    className: ROW_CLASS,
  })
  @uilayoutprop("expand")
  controls?: CodeEditorControlsModel;

  @uichild(CodeEditorStatusModel.name, "ngx-decaf-section", {
    flexMode: true,
    framed: true,
    gap: "small",
    className: `w-full md:w-[330px] ${ROW_CLASS}`,
  })
  @uilayoutprop("auto")
  output?: CodeEditorStatusModel;
}
