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
import { ComponentEventNames } from "@decaf-ts/ui-decorators";
import type { IDcfUiRouteConfig } from "../src/lib";
import { DecafNotFound, uipage, uiroutes } from "../src/lib";
import { RouteHandlersDemoHandler } from "./handlers/RouteHandlersDemoHandler";

/**
 * @description Route table of the for-react demo application.
 * @summary One `@uipage` field per demo route: the root `''` redirect to
 * `/login`, the dashboard at `/dashboard`, the entry pages, the login page, the
 * `/home` redirect to `/dashboard` and the `**` wildcard rendering
 * `DecafNotFound` (matching `../for-angular/src/app/AppRoutes.ts`).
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
    model: () => import("./layouts/Dashboard").then((m) => m.DashboardLayout),
    isCrud: false,
    page: { card: "blank" },
    menu: { label: "menu.dashboard", icon: "ti-layout-dashboard" },
    title: "menu.dashboard",
  })
  dashboard!: IDcfUiRouteConfig;

  /** @description Fieldset form demo route. */
  @uipage({
    path: "demos/fieldset",
    model: () => import("./models/FieldSetModel").then((m) => m.FieldSetModel),
    menu: { label: "menu.demos.fieldset", icon: "ti-forms" },
    title: "menu.demos.fieldset",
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

  @uipage({
    path: "model/:modelName",
    loadComponent: () => import("./pages/ModelPage").then((m) => m.ModelPage),
  })
  modelPage!: IDcfUiRouteConfig;

  @uipage({
    path: "model/:modelName/:operation",
    loadComponent: () => import("./pages/ModelPage").then((m) => m.ModelPage),
  })
  modelPageOperation!: IDcfUiRouteConfig;

  @uipage({
    path: "model/:modelName/:operation/:modelId",
    loadComponent: () => import("./pages/ModelPage").then((m) => m.ModelPage),
  })
  modelPageModelId!: IDcfUiRouteConfig;

  /** @description Model list demo route. */
  @uipage({
    path: "demos/listOnly",
    model: () => import("./models/ListOnlyModel").then((m) => m.ListOnlyModel),
    menu: { label: "menu.demos.listOnly", icon: "ti-list" },
    title: "menu.demos.listOnly",
  })
  listModel!: IDcfUiRouteConfig;

  /** @description Category CRUD list route, seeded CategoryModel. */
  @uipage({
    path: "demos/categories",
    model: () => import("./models/CategoryModel").then((m) => m.CategoryModel),
    menu: { label: "menu.demos.categories", icon: "ti-category-2" },
    title: "",
  })
  categories!: IDcfUiRouteConfig;

  /** @description Category CRUD page rendered without the create button. */
  @uipage({
    path: "demos/categoriesLazy",
    model: () => import("./models/CategoryModel").then((m) => m.CategoryModel),
    isCrud: true,
    list: { props: { createButton: false } },
    menu: { label: "menu.demos.categoriesLazy", icon: "ti-category" },
    title: "",
  })
  categoriesLazy!: IDcfUiRouteConfig;

  /** @description Employee list with view overrides (table without searchbar, CRUD helper text). */
  @uipage({
    path: "demos/overrides",
    model: () => import("./models/EmployeeModel").then((m) => m.EmployeeModel),
    list: { tag: "ngx-decaf-table", props: { showSearchbar: false } },
    views: { crud: { props: { helperText: "demo.overrides.formHint" } } },
    menu: { label: "menu.demos.overrides", icon: "ti-adjustments" },
    title: "",
  })
  overrides!: IDcfUiRouteConfig;

  /** @description Category list whose forms and persistence use FieldSetModel. */
  @uipage({
    path: "demos/fieldsetCrud",
    model: () => import("./models/CategoryModel").then((m) => m.CategoryModel),
    crud: { model: () => import("./models/FieldSetModel").then((m) => m.FieldSetModel) },
    menu: { label: "menu.demos.fieldsetCrud", icon: "ti-layout-list" },
    title: "",
  })
  fieldsetCrud!: IDcfUiRouteConfig;

  /** @description Form-only model with no operation declared (default CREATE). */
  @uipage({
    path: "demos/noOperation",
    model: () => import("./models/NoOperationDemoModel").then((m) => m.NoOperationDemoModel),
    isCrud: false,
    menu: { label: "menu.demos.noOperation", icon: "ti-file-description" },
    title: "",
  })
  noOperation!: IDcfUiRouteConfig;

  /** @description Handler-driven forms demo page. */
  @uipage({
    path: "demos/handlerForms",
    loadComponent: () => import("./pages/HandlerFormsPage").then((m) => m.HandlerFormsPage),
    menu: { label: "menu.demos.handlerForms", icon: "ti-hand-click" },
    title: "",
  })
  handlerForms!: IDcfUiRouteConfig;

  /** @description Model builder demo route. */
  @uipage({
    path: "builders/model",
    model: () =>
      import("./models/ModelBuilderPageModel").then((m) => m.ModelBuilderPageModel),
    isCrud: false,
    page: {
      size: "blank",
      props: { preview: true },
    },
    menu: { label: "menu.model_builder", icon: "ti-box-model" },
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

  /** @description Graph editor demo route (menu hidden, matching for-angular). */
  @uipage({
    path: "features/graph",
    loadComponent: () => import("./pages/GraphPage").then((m) => m.GraphPage),
    showMenu: false,
    menu: { label: "menu.features.graph", icon: "ti-hierarchy-3" },
    title: "",
  })
  graph!: IDcfUiRouteConfig;

  /** @description Graph editor create route (mirrors the Angular shell: menu and back arrow). */
  @uipage({
    path: "features/graph/create",
    loadComponent: () => import("./pages/GraphPage").then((m) => m.GraphPage),
    operation: "create",
    menu: { label: "menu.features.graph", icon: "ti-hierarchy-3" },
    title: "",
  })
  graphCreate!: IDcfUiRouteConfig;

  /** @description Diagrams preview demo route. */
  @uipage({
    path: "features/diagrams",
    loadComponent: () => import("./pages/DiagramsPage").then((m) => m.DiagramsPage),
    menu: { label: "menu.features.diagrams", icon: "ti-hierarchy-3" },
    title: "",
  })
  diagrams!: IDcfUiRouteConfig;

  /** @description Workflow list demo route. */
  @uipage({
    path: "features/workflows",
    loadComponent: () => import("./pages/WorkflowsPage").then((m) => m.WorkflowsPage),
    menu: { label: "menu.features.workflows", icon: "ti-list-details" },
    title: "",
  })
  workflows!: IDcfUiRouteConfig;

  /** @description Medication schedule CRUD model route. */
  @uipage({
    path: "features/medication-schedule",
    model: () =>
      import("./models/MedicationScheduleModel").then((m) => m.MedicationScheduleModel),
    menu: { label: "menu.features.medicationSchedule", icon: "ti-pill" },
    title: "",
  })
  medicationSchedule!: IDcfUiRouteConfig;

  /** @description User request modal flow demo route. */
  @uipage({
    path: "features/user-request",
    loadComponent: () => import("./pages/UserRequestPage").then((m) => m.UserRequestPage),
    menu: { label: "menu.features.userRequest", icon: "ti-user-question" },
    title: "",
  })
  userRequest!: IDcfUiRouteConfig;

  /** @description Feature flags demo route. */
  @uipage({
    path: "features/feature-flags",
    loadComponent: () =>
      import("./pages/FeatureFlagsPage").then((m) => m.FeatureFlagsPage),
    menu: { label: "menu.features.featureFlags", icon: "ti-flag" },
    title: "",
  })
  featureFlags!: IDcfUiRouteConfig;

  /** @description Form elements validation demo route. */
  @uipage({
    path: "features/form-elements",
    loadComponent: () =>
      import("./pages/FormElementsPage").then((m) => m.FormElementsPage),
    menu: { label: "menu.features.formElements", icon: "ti-list-numbers" },
    title: "",
  })
  formElements!: IDcfUiRouteConfig;

  /** @description ASCII art demo route. */
  @uipage({
    path: "features/ascii",
    loadComponent: () => import("./pages/AsciiPage").then((m) => m.AsciiPage),
    menu: { label: "menu.features.ascii", icon: "ti-terminal-2" },
    title: "menu.features.ascii",
  })
  ascii!: IDcfUiRouteConfig;

  /** @description Product grid layout replica route. */
  @uipage({
    path: "layouts/grid",
    model: () => import("./layouts/ProductGridLayout").then((m) => m.ProductGridLayout),
    isCrud: false,
    menu: { label: "menu.layouts.grid", icon: "ti-layout-grid-add" },
    title: "",
  })
  layoutGrid!: IDcfUiRouteConfig;

  /** @description Product CRUD layout replica route (AIModel list, ProductLayout form). */
  @uipage({
    path: "layouts/flex",
    model: () => import("./models/alfred").then((m) => m.AIModel),
    isCrud: true,
    crud: { model: () => import("./layouts/ProductLayout").then((m) => m.ProductLayout) },
    menu: { label: "menu.layouts.flex", icon: "ti-layout" },
    title: "menu.layout_replica",
  })
  layoutFlex!: IDcfUiRouteConfig;

  /** @description Class-based handler demo list/CRUD route. */
  @uipage({
    path: "handlers/classes",
    model: () => import("./models/HandlersDemoModel").then((m) => m.HandlersDemoModel),
    menu: { label: "menu.handlers.classes", icon: "ti-bug" },
    title: "",
  })
  handlersClasses!: IDcfUiRouteConfig;

  /** @description Property-level render and click handler demo route. */
  @uipage({
    path: "handlers/property",
    model: () =>
      import("./models/PropertyEventsDemoModel").then((m) => m.PropertyEventsDemoModel),
    isCrud: false,
    menu: { label: "menu.handlers.property", icon: "ti-bug" },
    title: "",
  })
  handlersProperty!: IDcfUiRouteConfig;

  /** @description Route handler override demo route. */
  @uipage({
    path: "handlers/route",
    model: () => import("./models/HandlersDemoModel").then((m) => m.HandlersDemoModel),
    handlers: { [ComponentEventNames.Submit]: RouteHandlersDemoHandler },
    menu: { label: "menu.handlers.route", icon: "ti-route" },
    title: "",
  })
  handlersRoute!: IDcfUiRouteConfig;

  /** @description Child handler inheritance demo route. */
  @uipage({
    path: "handlers/children",
    model: () =>
      import("./models/ChildHandlersDemoModel").then((m) => m.ChildHandlersDemoModel),
    isCrud: false,
    menu: { label: "menu.handlers.children", icon: "ti-bug" },
    title: "",
  })
  handlersChildren!: IDcfUiRouteConfig;

  /** @description Switch-driven sibling visibility demo route. */
  @uipage({
    path: "handlers/visibility",
    model: () =>
      import("./models/SiblingVisibilityDemoModel").then((m) => m.SiblingVisibilityDemoModel),
    isCrud: false,
    menu: { label: "menu.handlers.visibility", icon: "ti-eye" },
    title: "",
  })
  handlersVisibility!: IDcfUiRouteConfig;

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
