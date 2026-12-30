/**
 * @module tests/unit/engine/routes.spec
 * @description Specs for `toReactRoutes`, `renderReactRoutes` and route shape.
 * @summary Covers plain route arrays, validation, merged views, decorated
 * field defaults, CRUD expansion, lazy model loaders, reserved/access keys,
 * rendered React Router routes, the lazy default page, guard inheritance and
 * `blockOperations` resolution.
 */
import React, { Suspense } from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import {
  MemoryRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from "react-router-dom";
import { BlockOperations, InternalError, OperationKeys } from "@decaf-ts/db-decorators";
import { Model, model, type ModelArg } from "@decaf-ts/decorator-validation";
import { uilistmodel, uimodel } from "@decaf-ts/ui-decorators";
import { getLogger } from "../../../src/lib/for-react-common";
import {
  absolutePath,
  renderReactRoutes,
  toReactRoutes,
  type IDcfUiRouteConfig,
  type IRgxRouteObject,
} from "../../../src/lib/engine/routes";
import {
  uicanactivate,
  uiguard,
  uipage,
  uiroutes,
} from "../../../src/lib/engine/uidecorators";
import type { RgxGuardFn } from "../../../src/lib/guards/RgxGuard";

/** @description CRUD model with both form and list decorations. */
@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
class ListModel extends Model {
  /** @description Constructor. */
  constructor(args: ModelArg<ListModel> = {}) {
    super(args);
  }
}

/** @description Form-only model: no list decoration and no CRUD children. */
@model()
@uimodel("ngx-decaf-crud-form")
class FormOnlyModel extends Model {
  /** @description Constructor. */
  constructor(args: ModelArg<FormOnlyModel> = {}) {
    super(args);
  }
}

/** @description Model whose `@uimodel` pins the create operation. */
@model()
@uimodel("ngx-decaf-crud-form", { operation: OperationKeys.CREATE })
class FixedOperationModel extends Model {
  /** @description Constructor. */
  constructor(args: ModelArg<FixedOperationModel> = {}) {
    super(args);
  }
}

/** @description Model blocking update and delete through `@BlockOperations`. */
@BlockOperations([OperationKeys.DELETE, OperationKeys.UPDATE])
@model()
class BlockedModel extends Model {
  /** @description Constructor. */
  constructor(args: ModelArg<BlockedModel> = {}) {
    super(args);
  }
}

/** @description Model without block operations and without UI decorations. */
@model()
class OpenModel extends Model {
  /** @description Constructor. */
  constructor(args: ModelArg<OpenModel> = {}) {
    super(args);
  }
}

/** @description Stub page component used where the page itself is not asserted. */
function StubPage(): React.ReactElement {
  return <div data-testid="stub-page" />;
}

/** @description Direct page component rendered by a route component key. */
function DirectPage(): React.ReactElement {
  return <div data-testid="direct-page">direct</div>;
}

/** @description Lazy page component resolved after an async loader. */
function LazyPage(): React.ReactElement {
  return <div data-testid="lazy-page">lazy</div>;
}

/** @description Redirect target page component. */
function RedirectTarget(): React.ReactElement {
  return <div data-testid="redirect-target">target</div>;
}

/** @description Guard callback used by the guard fixtures. */
const pageGuard: RgxGuardFn = () => true;

/** @description Shared route options with a direct stub default page. */
const options = { pageComponent: StubPage };

describe("toReactRoutes", () => {
  it("keeps a plain route array with Decaf keys moved into data", () => {
    const handlers = { beforeRead: () => undefined };
    const [route] = toReactRoutes(
      [
        {
          path: "login",
          menu: { label: "menu.login" },
          showMenu: false,
          handlers,
          operation: OperationKeys.CREATE,
        },
      ],
      options
    );

    expect(route.path).toBe("login");
    expect(route.menu).toEqual({ label: "menu.login" });
    expect(route.data).toEqual({
      route: "/login",
      operation: "create",
      handlers,
      showMenu: false,
    });
    expect(route.handlers).toBeUndefined();
    expect(route.showMenu).toBeUndefined();
    expect(route.element).toBeDefined();

    const [withData] = toReactRoutes(
      [
        {
          path: "Categories",
          model: "CategoryModel",
          data: { modelName: "caller-wins", custom: "kept" },
        },
      ],
      options
    );
    expect(withData.data).toEqual(
      expect.objectContaining({ modelName: "CategoryModel", custom: "kept" })
    );
    expect(absolutePath("Categories")).toBe("/Categories");
    expect(absolutePath("/Categories")).toBe("/Categories");
  });

  it("rejects a wildcard that is not last and duplicate non-empty paths at one level", () => {
    expect(() => toReactRoutes([{ path: "**" }, { path: "a" }])).toThrow(
      InternalError
    );
    expect(() => toReactRoutes([{ path: "**" }, { path: "a" }])).toThrow(/\*\*/);
    expect(() =>
      toReactRoutes([
        { path: "a", children: [{ path: "**" }, { path: "nested" }] },
      ])
    ).toThrow(InternalError);
    expect(() =>
      toReactRoutes([{ path: "a" }, { path: "b" }, { path: "a" }])
    ).toThrow(InternalError);
    expect(() =>
      toReactRoutes([{ path: "a" }, { path: "b" }, { path: "a" }])
    ).toThrow(/duplicate/);
    expect(
      toReactRoutes([{ path: "" }, { path: "" }, { path: "a" }]).map(
        (route) => route.path
      )
    ).toEqual(["", "", "a"]);
  });

  it("rejects a model instance on a route configuration", () => {
    expect(() =>
      toReactRoutes([
        { path: "a", model: new OpenModel() as unknown as string },
      ])
    ).toThrow(InternalError);
    expect(() =>
      toReactRoutes([
        { path: "a", model: new OpenModel() as unknown as string },
      ])
    ).toThrow(/instance/);
  });

  it("merges views list and crud shorthands into one data views key with nested props merged", () => {
    const [route] = toReactRoutes(
      [
        {
          path: "a",
          model: "M",
          views: {
            list: { tag: "view-list", props: { createButton: true, limit: 5 } },
            crud: { tag: "view-form" },
          },
          list: { tag: "short-list", props: { createButton: false } },
          crud: { tag: "short-form" },
        },
      ],
      options
    );
    expect(route.data?.["views"]).toEqual({
      list: {
        tag: "short-list",
        props: { createButton: false, limit: 5 },
      },
      crud: { tag: "short-form" },
    });
    expect(route).not.toHaveProperty("list");
    expect(route).not.toHaveProperty("crud");
    for (const removed of [
      "renderers",
      "component",
      "listProps",
      "formProps",
    ]) {
      expect(route.data).not.toHaveProperty(removed);
      expect(route).not.toHaveProperty(removed);
    }

    const [viewsOnly] = toReactRoutes(
      [
        {
          path: "b",
          model: "M",
          views: { list: { tag: "view-list" }, crud: { tag: "view-form" } },
        },
      ],
      options
    );
    expect(viewsOnly.data?.["views"]).toEqual({
      list: { tag: "view-list" },
      crud: { tag: "view-form" },
    });
    const [shorthandOnly] = toReactRoutes(
      [
        {
          path: "c",
          model: "M",
          list: { tag: "short-list" },
          crud: { tag: "short-form" },
        },
      ],
      options
    );
    expect(shorthandOnly.data?.["views"]).toEqual({
      list: { tag: "short-list" },
      crud: { tag: "short-form" },
    });
  });

  it("defaults decorated field paths to the property name unless a matcher is declared", () => {
    const matcher = () => null;
    @uiroutes()
    class PathRoutes {
      @uipage({})
      byProperty!: unknown;

      @uipage({ path: "" })
      empty!: unknown;

      @uipage({ matcher })
      matched!: unknown;
    }

    const routes = toReactRoutes(PathRoutes, options);
    expect(routes[0].path).toBe("byProperty");
    expect(routes[1].path).toBe("");
    expect(routes[2].path).toBeUndefined();
    expect(routes[2]).not.toHaveProperty("matcher");
    expect(routes[2].data?.["route"]).toBe("/");
  });

  it("expands a list-only model into index and operation children and keeps fixed-operation and form-only models single", () => {
    const [listRoute] = toReactRoutes(
      [{ path: "Things", model: ListModel }],
      options
    );
    expect(listRoute.children).toHaveLength(3);
    expect(listRoute.children?.[0].index).toBe(true);
    expect(listRoute.children?.[0].path).toBeUndefined();
    expect(listRoute.children?.map((child) => child.path)).toEqual([
      undefined,
      ":operation",
      ":operation/:modelId",
    ]);
    expect(listRoute.element).toBeUndefined();
    expect(listRoute.loadComponent).toBeUndefined();
    expect(listRoute.data).toEqual({
      route: "/Things",
      modelName: "ListModel",
    });
    for (const child of listRoute.children ?? []) {
      expect(child.element).toBeDefined();
      expect(child.data).toEqual(listRoute.data);
    }

    const [fixed] = toReactRoutes(
      [{ path: "login", model: FixedOperationModel }],
      options
    );
    expect(fixed.children).toBeUndefined();
    expect(fixed.element).toBeDefined();
    expect(fixed.data).toEqual({
      route: "/login",
      modelName: "FixedOperationModel",
      operation: OperationKeys.CREATE,
    });

    const [formOnly] = toReactRoutes(
      [{ path: "login-form", model: FormOnlyModel }],
      options
    );
    expect(formOnly.children).toBeUndefined();
    expect(formOnly.element).toBeDefined();
    expect(formOnly.data?.["modelName"]).toBe("FormOnlyModel");

    const [noCrud] = toReactRoutes(
      [{ path: "single", model: ListModel, isCrud: false }],
      options
    );
    expect(noCrud.children).toBeUndefined();
    expect(noCrud.element).toBeDefined();
  });

  it("resolves lazy model loaders with a modelName resolver and expands conservative CRUD children", async () => {
    let loaderCalls = 0;
    const loader = () => {
      loaderCalls++;
      return Promise.resolve(ListModel);
    };
    const [lazy] = toReactRoutes(
      [
        {
          path: "lazy",
          model: loader,
          resolve: { existing: () => "kept" },
        } as unknown as IDcfUiRouteConfig,
      ],
      options
    );
    expect(lazy.data).not.toHaveProperty("modelLoader");
    expect(lazy.data).not.toHaveProperty("modelName");
    expect(lazy.resolve?.["existing"]).toBeDefined();
    const resolveModelName = lazy.resolve?.["modelName"] as
      | (() => Promise<string>)
      | undefined;
    expect(typeof resolveModelName).toBe("function");
    expect(await resolveModelName?.()).toBe("ListModel");
    expect(loaderCalls).toBe(1);
    expect(lazy.children?.map((child) => child.path)).toEqual([
      undefined,
      ":operation",
      ":operation/:modelId",
    ]);
    expect(lazy.children?.[0].index).toBe(true);
    for (const child of lazy.children ?? []) {
      expect(typeof child.resolve?.["modelName"]).toBe("function");
    }

    const [eager] = toReactRoutes(
      [{ path: "eager", model: ListModel }],
      options
    );
    expect(eager.data?.["modelName"]).toBe("ListModel");
    expect(eager.resolve).toBeUndefined();
  });

  it("passes route reserved keys access keys and menu through to the generated route object", () => {
    const guard: RgxGuardFn = () => true;
    const loader = () => Promise.resolve(StubPage);
    @uiroutes()
    class FullRoutes {
      @uipage({
        path: "full",
        redirectTo: "other",
        pathMatch: "prefix",
        canActivate: [guard],
        canDeactivate: [() => true],
        canLoad: [() => true],
        resolve: { resolved: () => 1 },
        providers: [],
        title: "Full",
        loadComponent: loader,
        data: { custom: 1 },
        menu: { label: "menu.full", icon: "ti-full" },
        model: "FullModel",
        views: { list: { tag: "ngx-decaf-list" } },
        operation: OperationKeys.CREATE,
        handlers: { beforeCreate: () => undefined },
        showMenu: false,
      })
      full!: unknown;
    }

    const route = toReactRoutes(FullRoutes, options)[0];
    expect(route.path).toBe("full");
    expect(route.redirectTo).toBe("other");
    expect(route.pathMatch).toBe("prefix");
    expect(route.canActivate).toEqual([guard]);
    expect(route.canDeactivate).toEqual([expect.any(Function)]);
    expect(route.canLoad).toEqual([expect.any(Function)]);
    expect(route.resolve).toEqual(
      expect.objectContaining({ resolved: expect.any(Function) })
    );
    expect(route.providers).toEqual([]);
    expect(route.title).toBe("Full");
    expect(route.loadComponent).toBe(loader);
    expect(route.menu).toEqual({ label: "menu.full", icon: "ti-full" });
    expect(route.data).toEqual(
      expect.objectContaining({
        custom: 1,
        modelName: "FullModel",
        operation: OperationKeys.CREATE,
        handlers: expect.any(Object),
        showMenu: false,
      })
    );

    const blocked = [OperationKeys.DELETE];
    const [access] = toReactRoutes(
      [
        {
          path: "items",
          model: OpenModel.name,
          blockOperations: blocked,
          requires: "items.view",
          roles: ["reader"],
          namespaces: ["unit"],
        },
      ],
      options
    );
    expect(access.blockOperations).toEqual(blocked);
    expect(access.data?.["blockOperations"]).toEqual(blocked);
    expect(access.children).toHaveLength(3);
    for (const target of [access, ...(access.children ?? [])]) {
      expect(target.blockOperations).toEqual(blocked);
      expect(target.requires).toBe("items.view");
      expect(target.roles).toEqual(["reader"]);
      expect(target.namespaces).toEqual(["unit"]);
    }
  });

  it("renders React Router Route elements with lazy and direct components and navigate redirects", async () => {
    let lazyLoaderCalls = 0;
    const lazyLoader = () => {
      lazyLoaderCalls++;
      return Promise.resolve(LazyPage);
    };
    const routes = toReactRoutes(
      [
        { path: "direct", component: DirectPage },
        { path: "lazy", loadComponent: lazyLoader },
        { path: "old", redirectTo: "/redirect-target" },
        { path: "redirect-target", component: RedirectTarget },
      ] as IDcfUiRouteConfig[],
      options
    );
    const elements = renderReactRoutes(routes);
    expect(elements).toHaveLength(4);
    expect(elements[0].type).toBe(Route);
    expect(routes[2].element?.type).toBe(Navigate);
    expect(routes[2].element?.props).toEqual(
      expect.objectContaining({ replace: true, to: "/redirect-target" })
    );

    function Nav(): React.ReactElement {
      const navigate = useNavigate();
      return (
        <>
          <button onClick={() => navigate("/lazy")}>go-lazy</button>
          <button onClick={() => navigate("/old")}>go-old</button>
        </>
      );
    }

    render(
      <MemoryRouter initialEntries={["/direct"]}>
        <Nav />
        <Suspense fallback={<div data-testid="loading">loading</div>}>
          <Routes>{renderReactRoutes(routes)}</Routes>
        </Suspense>
      </MemoryRouter>
    );
    expect(await screen.findByTestId("direct-page")).toBeInTheDocument();
    fireEvent.click(screen.getByText("go-lazy"));
    expect(await screen.findByTestId("lazy-page")).toBeInTheDocument();
    expect(lazyLoaderCalls).toBe(1);
    fireEvent.click(screen.getByText("go-old"));
    expect(await screen.findByTestId("redirect-target")).toBeInTheDocument();
  });

  it("uses a lazy default page for routable leaves and none for redirects or group parents", () => {
    function OverridePage(): React.ReactElement {
      return <div data-testid="override-page" />;
    }
    const routes = toReactRoutes([
      { path: "leaf" },
      { path: "", redirectTo: "leaf", pathMatch: "full" },
      { path: "group", children: [{ path: "child" }] },
    ]);
    const leaf = routes[0];
    expect(leaf.element).toBeDefined();
    expect(
      (leaf.element?.type as { $$typeof?: symbol } | undefined)?.$$typeof
    ).toBe(Symbol.for("react.lazy"));
    expect(routes[1].element?.type).toBe(Navigate);
    expect(routes[1].element?.props).toEqual(
      expect.objectContaining({ replace: true, to: "leaf" })
    );
    expect(routes[2].element).toBeUndefined();
    expect(routes[2].children?.[0].element).toBeDefined();

    const overridden = toReactRoutes([{ path: "leaf" }], {
      pageComponent: OverridePage,
    });
    expect(overridden[0].element?.type).toBe(OverridePage);
  });

  it("throws on reserved uiguard props and applies uiguard props over uipage keys", () => {
    for (const key of [
      "canActivate",
      "canActivateChild",
      "canMatch",
      "canDeactivate",
    ]) {
      @uiroutes()
      class InvalidRoutes {
        @uipage({ path: "invalid" })
        @uiguard({ [key]: [] })
        invalid!: unknown;
      }
      expect(() => toReactRoutes(InvalidRoutes, options)).toThrow(InternalError);
      expect(() => toReactRoutes(InvalidRoutes, options)).toThrow(key);
    }
    @uiroutes()
    class InvalidInheritRoutes {
      @uipage({ path: "invalid" })
      @uiguard({ inheritKeys: ["roles"] })
      invalid!: unknown;
    }
    expect(() => toReactRoutes(InvalidInheritRoutes, options)).toThrow(
      InternalError
    );
    expect(() => toReactRoutes(InvalidInheritRoutes, options)).toThrow(
      "inheritKeys"
    );

    const blocked = [OperationKeys.DELETE];
    @uiroutes()
    class BothRoutes {
      @uipage({
        path: "a",
        blockOperations: blocked,
        requires: "page",
        roles: ["page"],
      })
      @uiguard({
        blockOperations: [OperationKeys.CREATE],
        requires: "guard",
        roles: [],
      })
      a!: unknown;

      @uipage({ path: "b", blockOperations: blocked })
      @uiguard({ blockOperations: [] })
      b!: unknown;

      @uipage({ path: "c", blockOperations: blocked })
      @uiguard({ blockOperations: undefined })
      c!: unknown;
    }
    const [a, b, c] = toReactRoutes(BothRoutes, options);
    expect(a.blockOperations).toEqual([OperationKeys.CREATE]);
    expect(a.data?.["blockOperations"]).toEqual([OperationKeys.CREATE]);
    expect(a.requires).toBe("guard");
    expect(a.roles).toEqual([]);
    expect(b.data?.["blockOperations"]).toEqual([]);
    expect(c.data?.["blockOperations"]).toEqual(blocked);

    @uiroutes()
    class SlotOverrideRoutes {
      @uipage({ path: "override", canActivate: [pageGuard] })
      @uicanactivate(pageGuard)
      override!: unknown;
    }
    const [override] = toReactRoutes(SlotOverrideRoutes, options);
    expect(override.guards?.canActivate).toBe(pageGuard);
    expect(override.canActivate).toEqual([pageGuard]);
  });

  it("inherits omitted true arrays accumulate false resets and access keys join the list", () => {
    @uiroutes()
    class TrueInner {
      @uipage({ path: "plain" })
      plain!: unknown;

      @uipage({ path: "items", model: OpenModel.name })
      items!: unknown;
    }
    @uiroutes()
    class TrueOuter {
      @uipage({
        path: "admin",
        children: TrueInner,
        component: StubPage,
        loadComponent: () => Promise.resolve(StubPage),
        loadChildren: () => Promise.resolve([]),
        outlet: "primary",
        resolve: { item: () => "x" },
        menu: { label: "admin" },
        page: { title: "Admin" },
        redirectTo: "leaf",
        pathMatch: "full",
        providers: [],
        canActivate: [pageGuard],
        canActivateChild: [pageGuard],
        canMatch: [pageGuard],
        canDeactivate: [pageGuard],
      })
      @uiguard(
        { roles: ["reader"], namespaces: ["reports"], tenant: "west", appKey: "kept" },
        true
      )
      admin!: unknown;
    }

    const [admin] = toReactRoutes(TrueOuter, options);
    const [plain, items] = admin.children ?? [];
    for (const child of [plain, items, ...(items?.children ?? [])]) {
      expect(child).toBeDefined();
      expect(child.roles).toEqual(["reader"]);
      expect(child.namespaces).toEqual(["reports"]);
      expect(child.tenant).toBe("west");
      expect(child.appKey).toBe("kept");
    }
    const excluded = [
      "loadComponent",
      "component",
      "loadChildren",
      "outlet",
      "resolve",
      "menu",
      "redirectTo",
      "pathMatch",
      "providers",
      "canActivate",
      "canActivateChild",
      "canMatch",
      "canDeactivate",
    ];
    for (const key of excluded) {
      expect(plain).not.toHaveProperty(key);
    }
    expect(plain.data).toEqual({ route: "/admin/plain" });
    expect(items?.children?.map((child) => child.path)).toEqual([
      undefined,
      ":operation",
      ":operation/:modelId",
    ]);

    @uiroutes()
    class C12Deep {
      @uipage({ path: "leaf" })
      leaf!: unknown;
    }
    @uiroutes()
    class C12Branch {
      @uipage({ path: "nested", children: C12Deep })
      nested!: unknown;
    }
    @uiroutes()
    class C12Root {
      @uipage({ path: "extended", children: C12Branch })
      @uiguard({ roles: ["admin"], namespaces: ["epi"] }, ["roles", "namespaces"])
      extended!: unknown;

      @uipage({ path: "sibling", children: [{ path: "sibling-leaf" }] })
      @uiguard({ roles: ["viewer"], namespaces: ["other"] })
      sibling!: unknown;
    }
    const [extended, sibling] = toReactRoutes(C12Root, options);
    const branch = extended.children?.[0];
    const deepLeaf = branch?.children?.[0];
    for (const route of [branch, deepLeaf]) {
      expect(route).toBeDefined();
      expect(route?.roles).toEqual(["admin"]);
      expect(route?.namespaces).toEqual(["epi"]);
    }
    expect(sibling.children?.[0].roles).toEqual(["viewer"]);
    expect(sibling.children?.[0].namespaces).toEqual(["other"]);

    @uiroutes()
    class C13Deep {
      @uipage({ path: "stopped" })
      stopped!: unknown;

      @uipage({ path: "enabled", children: [{ path: "selected-leaf" }] })
      @uiguard({ selected: "yes" }, ["selected"])
      enabled!: unknown;
    }
    @uiroutes()
    class C13Middle {
      @uipage({ path: "reset", children: C13Deep })
      @uiguard({}, false)
      reset!: unknown;
    }
    @uiroutes()
    class C13Root {
      @uipage({ path: "admin", children: C13Middle })
      @uiguard(
        { roles: ["reader"], namespaces: ["reports"], tenant: "west" },
        true
      )
      admin!: unknown;
    }
    const [c13Admin] = toReactRoutes(C13Root, options);
    const reset = c13Admin.children?.[0];
    const [stopped, enabled] = reset?.children ?? [];
    const selectedLeaf = enabled?.children?.[0];
    for (const route of [reset, stopped, enabled, selectedLeaf]) {
      expect(route).toBeDefined();
      expect(route).not.toHaveProperty("roles");
      expect(route).not.toHaveProperty("namespaces");
      expect(route).not.toHaveProperty("tenant");
    }
    expect(selectedLeaf?.selected).toBe("yes");

    const blocked = [OperationKeys.DELETE];
    const [access] = toReactRoutes(
      [
        {
          path: "admin",
          blockOperations: blocked,
          requires: "admin.view",
          roles: ["reader"],
          namespaces: ["unit"],
          children: [{ path: "leaf" }],
        },
      ],
      options
    );
    const [leaf] = access.children ?? [];
    expect(leaf.blockOperations).toEqual(blocked);
    expect(leaf.requires).toBe("admin.view");
    expect(leaf.roles).toEqual(["reader"]);
    expect(leaf.namespaces).toEqual(["unit"]);
    expect(leaf.data?.["blockOperations"]).toEqual(blocked);
  });

  it("resolves blockOperations own model blocked parent and warns for an unregistered model", () => {
    @uiroutes()
    class C15Inner {
      @uipage({ path: "own", model: BlockedModel.name })
      @uiguard({ blockOperations: [OperationKeys.CREATE] })
      own!: unknown;

      @uipage({ path: "empty", model: BlockedModel.name })
      @uiguard({ blockOperations: [] })
      empty!: unknown;

      @uipage({ path: "model", model: BlockedModel.name })
      model!: unknown;

      @uipage({ path: "parent", model: OpenModel.name })
      parent!: unknown;
    }
    @uiroutes()
    class C15Outer {
      @uipage({ path: "admin", children: C15Inner })
      @uiguard({ blockOperations: [OperationKeys.UPDATE] })
      admin!: unknown;

      @uipage({ path: "free", model: OpenModel.name })
      free!: unknown;
    }
    const [admin, free] = toReactRoutes(C15Outer, options);
    const children = admin.children ?? [];
    const outcomes: [string[], IRgxRouteObject | undefined, IRgxRouteObject | undefined][] = [
      [[OperationKeys.CREATE], children[0], children[0]?.children?.[0]],
      [[], children[1], children[1]?.children?.[0]],
      [
        [OperationKeys.UPDATE, OperationKeys.DELETE],
        children[2],
        children[2]?.children?.[0],
      ],
      [[OperationKeys.UPDATE], children[3], children[3]?.children?.[0]],
    ];
    for (const [expected, route, leaf] of outcomes) {
      expect(route?.blockOperations).toEqual(expected);
      expect(leaf?.blockOperations).toEqual(expected);
      expect(route?.data?.["blockOperations"]).toEqual(expected);
    }
    expect(free).not.toHaveProperty("blockOperations");

    const proto = Object.getPrototypeOf(getLogger(StubPage)) as {
      warn: (...args: unknown[]) => void;
    };
    const warn = jest.spyOn(proto, "warn").mockImplementation(() => undefined);
    try {
      const [unregistered] = toReactRoutes(
        [{ path: "unregistered", model: "RoutesNeverRegisteredModel" }],
        options
      );
      expect(unregistered).not.toHaveProperty("blockOperations");
      expect(unregistered.data).not.toHaveProperty("blockOperations");
      expect(unregistered.children).toHaveLength(3);
      expect(warn).toHaveBeenCalledWith(
        expect.stringContaining("RoutesNeverRegisteredModel")
      );
    } finally {
      warn.mockRestore();
    }
  });

});
