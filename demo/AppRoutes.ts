/**
 * @module demo/AppRoutes
 * @description Demo application route declarations.
 * @summary Declares the for-react demo route table on the R15 route engine: a
 * `@uiroutes()` class whose `@uipage` fields route `''` to `/login`, serve the
 * dashboard at `/dashboard`, declare every entry showcase page, the login page
 * with its hidden chrome flags, the `/home` redirect to `/dashboard` and the
 * `DecafNotFound` wildcard. Page components load lazily through `loadComponent`;
 * menu labels and icons drive the shell menu catalog.
 */
import type { IDcfUiRouteConfig } from "../src/lib";
import { DecafNotFound, uipage, uiroutes } from "../src/lib";

/**
 * @description Route table of the for-react demo application.
 * @summary One `@uipage` field per demo route: the root `''` redirect to
 * `/login`, the dashboard at `/dashboard`, the entry pages, the login page, the
 * `/home` redirect to `/dashboard` and the `**` wildcard rendering
 * `DecafNotFound` (matching `../for-angular/src/app/AppRoutes.ts:42-68`).
 * @class AppRoutes
 * @memberOf module:demo/AppRoutes
 * @example
 * ```ts
 * const routes = toReactRoutes(AppRoutes);
 * ```
 */
@uiroutes()
export class AppRoutes {
  /** @description Root redirect to the login page. */
  @uipage({ path: "", redirectTo: "/login", pathMatch: "full" })
  root!: IDcfUiRouteConfig;

  /** @description Dashboard route rendered at `/dashboard`. */
  @uipage({
    path: "dashboard",
    loadComponent: () =>
      import("./pages/DashboardPage").then((m) => m.DashboardPage),
    menu: { label: "menu.dashboard", icon: "ti-layout-dashboard" },
    title: "menu.dashboard",
  })
  dashboard!: IDcfUiRouteConfig;

  /** @description CRUD form demo route. */
  @uipage({
    path: "crud",
    loadComponent: () => import("./pages/CrudPage").then((m) => m.CrudPage),
    menu: { label: "menu.crud", icon: "ti-device-floppy" },
    title: "menu.crud",
  })
  crud!: IDcfUiRouteConfig;

  /** @description Fieldset form demo route. */
  @uipage({
    path: "fieldset",
    loadComponent: () =>
      import("./pages/FieldsetPage").then((m) => m.FieldsetPage),
    menu: { label: "menu.fieldset", icon: "ti-forms" },
    title: "menu.fieldset",
  })
  fieldset!: IDcfUiRouteConfig;

  /** @description Stepped form demo route. */
  @uipage({
    path: "steps-form",
    model: () => import("./forms/SteppedForm").then((m) => m.SteppedForm),
    isCrud: false,
    menu: { label: "menu.steps_form", icon: "ti-list-numbers" },
    title: "stepped-form.title",
  })
  stepsForm!: IDcfUiRouteConfig;

  /** @description Model page demo route. */
  @uipage({
    path: "model",
    loadComponent: () => import("./pages/ModelPage").then((m) => m.ModelPage),
    menu: { label: "menu.model", icon: "ti-folder" },
    title: "menu.model",
  })
  model!: IDcfUiRouteConfig;

  /** @description Model list demo route. */
  @uipage({
    path: "list-model",
    loadComponent: () =>
      import("./pages/ListModelPage").then((m) => m.ListModelPage),
    menu: { label: "menu.list_model", icon: "ti-list" },
    title: "menu.list_model",
  })
  listModel!: IDcfUiRouteConfig;

  /** @description Model builder demo route. */
  @uipage({
    path: "model-builder",
    loadComponent: () =>
      import("./pages/ModelBuilderPage").then((m) => m.ModelBuilderPage),
    menu: { label: "menu.model_builder", icon: "ti-scan-cube" },
    title: "menu.model_builder",
  })
  modelBuilder!: IDcfUiRouteConfig;

  /** @description Dashboard builder demo route. */
  @uipage({
    path: "dashboard-builder",
    model: () =>
      import("./models/BuilderDashboardModel").then((m) => m.BuilderDashboardModel),
    isCrud: false,
    page: { card: "blank", fullscreen: true },
    menu: { label: "dashboard-builder.title", icon: "ti-layout-grid" },
    title: "dashboard-builder.title",
  })
  dashboardBuilder!: IDcfUiRouteConfig;

  /** @description Component showcase route. */
  @uipage({
    path: "components",
    loadComponent: () =>
      import("./pages/ComponentsPage").then((m) => m.ComponentsPage),
    menu: { label: "menu.components", icon: "ti-components" },
    title: "menu.components",
  })
  components!: IDcfUiRouteConfig;

  /** @description Code editor demo route. */
  @uipage({
    path: "code-editor",
    model: () => import("./models/CodeEditorPageModel").then((m) => m.CodeEditorPageModel),
    isCrud: false,
    menu: { label: "menu.code_editor", icon: "ti-code" },
    title: "menu.features.codeEditor",
  })
  codeEditor!: IDcfUiRouteConfig;

  /** @description Barcode demo route. */
  @uipage({
    path: "barcode",
    model: () => import("./models/BarcodePageModel").then((m) => m.BarcodePageModel),
    isCrud: false,
    menu: { label: "menu.features.barcode", icon: "ti-file-barcode" },
    title: "menu.features.barcode",
  })
  barcode!: IDcfUiRouteConfig;

  /** @description Math input demo route. */
  @uipage({
    path: "math",
    model: () => import("./models/MathPageModel").then((m) => m.MathPageModel),
    isCrud: false,
    menu: { label: "menu.math", icon: "ti-math" },
    title: "menu.features.math",
  })
  math!: IDcfUiRouteConfig;

  /** @description Cron demo route. The model renders its own title card, matching for-angular. */
  @uipage({
    path: "cron",
    model: () => import("./models/CronSelectorPageModel").then((m) => m.CronSelectorPageModel),
    isCrud: false,
    menu: { label: "menu.features.cronSelector", icon: "ti-clock-cog" },
    title: "",
  })
  cron!: IDcfUiRouteConfig;

  /** @description Gantt demo route. */
  @uipage({
    path: "gantt",
    model: () => import("./models/GanttPageModel").then((m) => m.GanttPageModel),
    isCrud: false,
    menu: { label: "menu.features.gantt", icon: "ti-chart-arrows" },
    title: "menu.features.gantt",
  })
  gantt!: IDcfUiRouteConfig;

  /** @description Calendar demo route. */
  @uipage({
    path: "calendar",
    model: () => import("./models/CalendarPageModel").then((m) => m.CalendarPageModel),
    isCrud: false,
    menu: { label: "menu.calendar", icon: "ti-calendar" },
    title: "menu.calendar",
  })
  calendar!: IDcfUiRouteConfig;

  /** @description Kanban demo route. */
  @uipage({
    path: "kanban",
    model: () => import("./models/KanbanPageModel").then((m) => m.KanbanPageModel),
    isCrud: false,
    menu: { label: "menu.kanban", icon: "ti-layout-kanban" },
    title: "menu.kanban",
  })
  kanban!: IDcfUiRouteConfig;

  /** @description Scrum demo route. */
  @uipage({
    path: "scrum",
    model: () => import("./models/ScrumPageModel").then((m) => m.ScrumPageModel),
    isCrud: false,
    menu: { label: "menu.scrum", icon: "ti-layout-list" },
    title: "menu.scrum",
  })
  scrum!: IDcfUiRouteConfig;

  /** @description Storyboard tutorial demo route. */
  @uipage({
    path: "storyboard",
    model: () => import("./models/StoryboardPageModel").then((m) => m.StoryboardPageModel),
    isCrud: false,
    page: { card: "blank" },
    menu: { label: "menu.storyboard", icon: "ti-presentation" },
    title: "menu.storyboard",
  })
  storyboard!: IDcfUiRouteConfig;

  /** @description Charts demo route. */
  @uipage({
    path: "charts",
    model: () => import("./models/ChartsPageModel").then((m) => m.ChartsPageModel),
    isCrud: false,
    menu: { label: "menu.features.charts", icon: "ti-chart-bar" },
    title: "menu.features.charts",
  })
  charts!: IDcfUiRouteConfig;

  /** @description ASCII art demo route. */
  @uipage({
    path: "features/ascii",
    loadComponent: () => import("./pages/AsciiPage").then((m) => m.AsciiPage),
    menu: { label: "menu.features.ascii", icon: "ti-terminal-2" },
    title: "menu.features.ascii",
  })
  ascii!: IDcfUiRouteConfig;

  /** @description Login route hiding the shell menu and header. */
  @uipage({
    path: "login",
    loadComponent: () =>
      import("./pages/LoginPage").then((m) => m.LoginPage),
    showMenu: false,
    showHeader: false,
    menu: { label: "menu.login", icon: "ti-login" },
    title: "menu.login",
  })
  login!: IDcfUiRouteConfig;

  /** @description Legacy `/home` path redirecting to the dashboard. */
  @uipage({ path: "home", redirectTo: "/dashboard", title: "menu.dashboard" })
  home!: IDcfUiRouteConfig;

  /** @description Wildcard route rendering the shared not-found page. */
  @uipage({ path: "**", component: DecafNotFound, title: "menu.not_found" })
  notFound!: IDcfUiRouteConfig;
}
