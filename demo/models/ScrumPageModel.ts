/**
 * @module app/models/ScrumPageModel
 * @description Route model for the scrum demo: a controls section (reset, search, state
 * checkboxes, last-event badge), a sprint selector section and the backlog and sprint board
 * sections, rendered through the default page's renderer with no page class.
 * @summary Ported from `../for-angular/src/app/models/ScrumPageModel.ts`. State and actions the
 * reference kept in signals live in {@link ScrumHandler}.
 */
import { model, Model, type ModelArg } from "@decaf-ts/decorator-validation";
import {
  uichild,
  uielement,
  uilayout,
  uilayoutprop,
  uion,
  uionclick,
  uionrender,
} from "@decaf-ts/ui-decorators";
import type { ScrumConfig, ScrumSprint } from "../../src/scrum";
import { ScrumHandler } from "../handlers/ScrumHandler";

/** @description Demo task row the config accessors read. */
interface IDemoTask {
  id: string;
  title: string;
  status: string;
  sprintId: string | null;
  assignee: string;
}

const COLUMNS = [
  { id: "todo", title: "To do", wipLimit: 4 },
  { id: "doing", title: "In progress" },
  { id: "review", title: "Review" },
  { id: "done", title: "Done" },
];

const SPRINTS: ScrumSprint[] = [
  { id: "sprint-1", title: "Sprint 1 — Now" },
  { id: "sprint-2", title: "Sprint 2 — Next" },
  { id: "sprint-3", title: "Sprint 3 — Later" },
];

const INITIAL_TASKS: IDemoTask[] = [
  {
    id: "task-1",
    title: "Refine backlog ordering rules",
    status: "todo",
    sprintId: null,
    assignee: "Ada",
  },
  {
    id: "task-2",
    title: "Document sprint scoping contract",
    status: "todo",
    sprintId: null,
    assignee: "Grace",
  },
  {
    id: "task-3",
    title: "Triage sprint assignment feedback",
    status: "todo",
    sprintId: null,
    assignee: "Linus",
  },
  {
    id: "task-4",
    title: "Align filter predicates with search",
    status: "todo",
    sprintId: null,
    assignee: "Ada",
  },
  {
    id: "task-5",
    title: "Compose sprint board from Kanban",
    status: "done",
    sprintId: "sprint-1",
    assignee: "Ada",
  },
  {
    id: "task-6",
    title: "Reuse Kanban drag/drop mechanics",
    status: "doing",
    sprintId: "sprint-1",
    assignee: "Grace",
  },
  {
    id: "task-7",
    title: "Sprint selector keyboard flow",
    status: "review",
    sprintId: "sprint-1",
    assignee: "Linus",
  },
  {
    id: "task-8",
    title: "Typed sprint assignment events",
    status: "todo",
    sprintId: "sprint-1",
    assignee: "Ada",
  },
  {
    id: "task-9",
    title: "Velocity follow-on spike",
    status: "todo",
    sprintId: "sprint-2",
    assignee: "Grace",
  },
  {
    id: "task-10",
    title: "Backlog grooming session",
    status: "doing",
    sprintId: "sprint-2",
    assignee: "Linus",
  },
];

const SCRUM_CONFIG: ScrumConfig<IDemoTask> = {
  id: (task) => task.id,
  title: (task) => task.title,
  status: (task) => task.status,
  sprint: (task) => task.sprintId,
  columns: COLUMNS,
};

/**
 * Controls section of the scrum route: reset, search, the state checkboxes and the badge.
 * The checkbox fields are declared `boolean` because the checkbox writes a boolean value into its
 * form control. The searchbar `placeholder` stays unbound so the component resolves its
 * translated fallback. The badge's `className` input lands on the inner badge wrapper, not on the
 * section column, so the row-end alignment is applied by the controls section's `className`
 * variant targeting any column that contains a badge.
 */
@uilayout("ngx-decaf-section", true)
@model()
export class ScrumControlsModel extends Model {
  constructor(args: ModelArg<ScrumPageModel> = {}) {
    super(args);
  }

  @uielement("ngx-decaf-button", {
    label: "scrumPage.reset",
    size: "small",
    fill: "outline",
  })
  @uionclick(() => ScrumHandler)
  @uilayoutprop("auto")
  resetButton!: string;

  @uielement("ngx-decaf-searchbar", {
    debounce: 200,
  })
  @uion({ render: () => ScrumHandler, searchEvent: () => ScrumHandler })
  @uilayoutprop("auto")
  search!: string;

  @uielement("ngx-decaf-checkbox", {
    name: "scrum-readonly",
    label: "scrumPage.readOnly",
  })
  @uion({ render: () => ScrumHandler, changeEvent: () => ScrumHandler })
  @uilayoutprop("auto")
  readOnly!: boolean;

  @uielement("ngx-decaf-checkbox", {
    name: "scrum-loading",
    label: "scrumPage.loading",
  })
  @uion({ render: () => ScrumHandler, changeEvent: () => ScrumHandler })
  @uilayoutprop("auto")
  loading!: boolean;

  @uielement("ngx-decaf-checkbox", {
    name: "scrum-error",
    label: "scrumPage.error",
  })
  @uion({ render: () => ScrumHandler, changeEvent: () => ScrumHandler })
  @uilayoutprop("auto")
  error!: boolean;

  @uielement("ngx-decaf-badge", {
    color: "light",
    size: "small",
    content: "No scrum event yet.",
  })
  @uionrender(() => ScrumHandler)
  @uilayoutprop("auto")
  lastEvent!: string;
}

/** Sprint selector section of the scrum route. */
@uilayout("ngx-decaf-section", true)
@model()
export class ScrumSprintModel extends Model {
  constructor(args: ModelArg<ScrumPageModel> = {}) {
    super(args);
  }

  @uielement("ngx-decaf-sprint-selector", {
    sprints: SPRINTS,
    selectedSprintId: "sprint-1",
    label: "scrumPage.sprint",
    placeholder: "scrumPage.selectSprint",
  })
  @uion({ render: () => ScrumHandler, sprintSelectedEvent: () => ScrumHandler })
  @uilayoutprop("expand")
  selector!: string;
}

/** Backlog section of the scrum route: heading and the backlog component. */
@uilayout("ngx-decaf-section", true)
@model()
export class ScrumBacklogModel extends Model {
  constructor(args: ModelArg<ScrumPageModel> = {}) {
    super(args);
  }

  @uielement("ngx-decaf-card-title", {
    ariaLevel: "2",
    content: "scrumPage.backlog",
    translatable: true,
  })
  @uilayoutprop("auto")
  title!: string;

  @uielement("ngx-decaf-scrum-backlog", {
    items: INITIAL_TASKS,
    config: SCRUM_CONFIG,
    sprints: SPRINTS,
    selectedId: null,
    readonly: false,
    loading: false,
    error: null,
    filter: null,
    label: "scrumPage.backlogTasks",
    columnTitle: "scrumPage.backlog",
  })
  @uion({
    render: () => ScrumHandler,
    backlogReorderedEvent: () => ScrumHandler,
    backlogReorderRejectedEvent: () => ScrumHandler,
    sprintAssignmentRequestedEvent: () => ScrumHandler,
    sprintAssignmentRejectedEvent: () => ScrumHandler,
    taskSelectedEvent: () => ScrumHandler,
    taskEditRequestedEvent: () => ScrumHandler,
    selectionClearedEvent: () => ScrumHandler,
    retryRequestedEvent: () => ScrumHandler,
  })
  @uilayoutprop("full")
  backlog!: string;
}

/** Sprint board section of the scrum route: heading and the board component. */
@uilayout("ngx-decaf-section", true)
@model()
export class ScrumBoardModel extends Model {
  constructor(args: ModelArg<ScrumPageModel> = {}) {
    super(args);
  }

  @uielement("ngx-decaf-card-title", {
    ariaLevel: "2",
    content: "scrumPage.sprintBoard",
    translatable: true,
  })
  @uilayoutprop("auto")
  title!: string;

  @uielement("ngx-decaf-scrum-sprint-board", {
    items: INITIAL_TASKS,
    config: SCRUM_CONFIG,
    sprintId: "sprint-1",
    selectedId: null,
    readonly: false,
    loading: false,
    error: null,
    filter: null,
    label: "scrumPage.sprintBoardTasks",
  })
  @uion({
    render: () => ScrumHandler,
    taskMovedEvent: () => ScrumHandler,
    taskReorderedEvent: () => ScrumHandler,
    taskSelectedEvent: () => ScrumHandler,
    taskEditRequestedEvent: () => ScrumHandler,
    selectionClearedEvent: () => ScrumHandler,
    taskMoveRejectedEvent: () => ScrumHandler,
    retryRequestedEvent: () => ScrumHandler,
  })
  @uilayoutprop("full")
  board!: string;
}

/**
 * Root model for the scrum route. A `@uichild` replaces its linked model's class props
 * wholesale: the section props live here. The reference model route has no conditional rendering,
 * so the sprint board always renders with the selector's sprint (reported divergence in the
 * reference).
 */
@uilayout("ngx-decaf-section", true)
@model()
export class ScrumPageModel extends Model {
  constructor(args: ModelArg<ScrumPageModel> = {}) {
    super(args);
  }

  @uichild(ScrumControlsModel.name, "ngx-decaf-section", {
    flexMode: true,
    framed: true,
    className:
      "w-full md:[&_ngx-decaf-col:has(ngx-decaf-badge)]:ms-auto! md:[&_div.dcf-grid>div:last-child]:ms-auto!",
  })
  @uilayoutprop(1)
  controls?: ScrumControlsModel;

  @uichild(ScrumSprintModel.name, "ngx-decaf-section", {
    flexMode: true,
    framed: true,
    className: "w-full",
  })
  @uilayoutprop("full")
  sprintSelection?: ScrumSprintModel;

  @uichild(ScrumBacklogModel.name, "ngx-decaf-section", {
    flexMode: true,
    framed: true,
    className: "w-full",
  })
  @uilayoutprop("full")
  backlogSection?: ScrumBacklogModel;

  @uichild(ScrumBoardModel.name, "ngx-decaf-section", {
    flexMode: true,
    framed: true,
    className: "w-full",
  })
  @uilayoutprop("full")
  boardSection?: ScrumBoardModel;
}
