/**
 * @module tests/unit/guards/RgxGuard.spec
 * @description Specs for `RgxGuard` and the route guard boundary.
 * @summary Covers the default guard methods, function guards, guard class
 * detection and instantiation, activation and ancestor `canActivateChild`
 * evaluation, `canDeactivate` location restore, `canMatch` denial and guard
 * ordering before the lazy model loader resolves.
 */
import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import { RgxGuard, type IRgxGuardContext, type RgxGuardFn } from "../../../src/lib/guards";
import { renderReactRoutes, toReactRoutes } from "../../../src/lib/engine/routes";
import type { IDcfUiRouteConfig } from "../../../src/lib/engine/routes";
import type { RgxServices } from "../../../src/lib/services/RgxContext";

/** @description Minimal guard context used by direct guard calls. */
const directContext: IRgxGuardContext = {
  route: { path: "direct" },
  params: {},
  url: "/direct",
  data: {},
  services: {} as RgxServices,
};

/** @description Page rendered for the guarded routes. */
function ProtectedPage({
  modelName,
}: {
  modelName?: string;
}): React.ReactElement {
  return <div data-testid="protected-page">{modelName ?? "protected"}</div>;
}

/** @description Login page used as the redirect target. */
function LoginPage(): React.ReactElement {
  return <div data-testid="login-page">login</div>;
}

/** @description Reports page rendered after activation guards. */
function ReportsPage(): React.ReactElement {
  return <div data-testid="reports-page">reports</div>;
}

/** @description Alternative location used by the deactivate guard test. */
function OtherPage(): React.ReactElement {
  return <div data-testid="other-page">other</div>;
}

/** @description Page for the denied match route. */
function DeniedPage(): React.ReactElement {
  return <div data-testid="denied-page">denied</div>;
}

/** @description Page showing the resolved lazy model name. */
function LoadedPage({ modelName }: { modelName?: string }): React.ReactElement {
  return <div data-testid="loaded-page">{modelName ?? "missing"}</div>;
}

/** @description Page showing the settled pathname and route param. */
function ParamPage(): React.ReactElement {
  const params = useParams();
  const location = useLocation();
  return (
    <div data-testid="param-page">{`${location.pathname}:${params.id ?? ""}`}</div>
  );
}

/** @description Renders navigation buttons for the guard scenarios. */
function Nav(): React.ReactElement {
  const navigate = useNavigate();
  return (
    <>
      <button onClick={() => navigate("/other")}>go-other</button>
      <button onClick={() => navigate("/loaded")}>go-loaded</button>
    </>
  );
}

/** @description Displays the current router pathname for assertions. */
function PathDisplay(): React.ReactElement {
  const location = useLocation();
  return <div data-testid="path">{location.pathname}</div>;
}

describe("RgxGuard", () => {
  it("allows every slot by default", () => {
    const guard = new RgxGuard();
    expect(guard.canActivate(directContext)).toBe(true);
    expect(guard.canActivateChild(directContext)).toBe(true);
    expect(guard.canMatch(directContext)).toBe(true);
    expect(guard.canDeactivate(directContext)).toBe(true);
  });

  it("runs a function guard and redirects on a returned route string", async () => {
    const contexts: IRgxGuardContext[] = [];
    const guard: RgxGuardFn = (context) => {
      contexts.push(context);
      return "/login";
    };
    const routes = toReactRoutes(
      [
        { path: "protected", component: ProtectedPage, canActivate: [guard] },
        { path: "login", component: LoginPage },
      ] as IDcfUiRouteConfig[]
    );

    render(
      <MemoryRouter initialEntries={["/protected"]}>
        <Routes>{renderReactRoutes(routes)}</Routes>
      </MemoryRouter>
    );

    expect(await screen.findByTestId("login-page")).toBeInTheDocument();
    expect(screen.queryByTestId("protected-page")).toBeNull();
    expect(contexts).toHaveLength(1);
    expect(contexts[0].url).toBe("/protected");
    expect(contexts[0].route.path).toBe("protected");
    expect(contexts[0].data).toEqual({});
    expect(contexts[0].services).toBeDefined();
  });

  it("detects a guard class by its slot method and instantiates it per evaluation", () => {
    const instances: CountingGuard[] = [];
    /** @description Guard class counting every instantiation. */
    class CountingGuard {
      /** @description Records the instance. */
      constructor() {
        instances.push(this);
      }

      /** @description Allows activation. */
      canActivate(): boolean {
        return true;
      }
    }
    const routes = toReactRoutes(
      [
        {
          path: "classy",
          component: ProtectedPage,
          canActivate: [CountingGuard],
        },
      ] as IDcfUiRouteConfig[],
      { pageComponent: ProtectedPage }
    );
    const fn = routes[0].guards?.canActivate;
    expect(typeof fn).toBe("function");
    expect(fn).not.toBe(CountingGuard);
    expect(fn?.(directContext)).toBe(true);
    expect(fn?.(directContext)).toBe(true);
    expect(instances).toHaveLength(2);
    expect(instances[0]).not.toBe(instances[1]);

    const plain: RgxGuardFn = () => true;
    const [plainRoute] = toReactRoutes(
      [
        {
          path: "plain",
          component: ProtectedPage,
          canActivate: [plain],
        },
      ] as IDcfUiRouteConfig[]
    );
    expect(plainRoute.guards?.canActivate).toBe(plain);
  });

  it("evaluates canActivate and ancestor canActivateChild before rendering the route element", async () => {
    const calls: string[] = [];
    let resolveActivate: ((value: boolean) => void) | undefined;
    const activate: RgxGuardFn = () => {
      calls.push("activate");
      return new Promise<boolean>((resolve) => {
        resolveActivate = resolve;
      });
    };
    const childGuard: RgxGuardFn = () => {
      calls.push("child");
      return true;
    };
    const routes = toReactRoutes([
      {
        path: "admin",
        canActivateChild: [childGuard],
        children: [
          { path: "reports", component: ReportsPage, canActivate: [activate] },
        ],
      },
    ] as IDcfUiRouteConfig[]);

    render(
      <MemoryRouter initialEntries={["/admin/reports"]}>
        <Routes>{renderReactRoutes(routes)}</Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(resolveActivate).toBeDefined());
    expect(screen.queryByTestId("reports-page")).toBeNull();
    await act(async () => {
      resolveActivate?.(true);
    });
    expect(await screen.findByTestId("reports-page")).toBeInTheDocument();
    expect(calls).toEqual(["activate", "child"]);
  });

  it("blocks a location change when canDeactivate denies and restores the previous location", async () => {
    const deactivate = jest.fn(() => false);
    const routes = toReactRoutes(
      [
        {
          path: "protected",
          component: ProtectedPage,
          canDeactivate: [deactivate],
        },
        { path: "other", component: OtherPage },
      ] as IDcfUiRouteConfig[]
    );

    render(
      <MemoryRouter initialEntries={["/protected"]}>
        <Nav />
        <PathDisplay />
        <Routes>{renderReactRoutes(routes)}</Routes>
      </MemoryRouter>
    );
    expect(screen.getByTestId("protected-page")).toBeInTheDocument();
    expect(screen.getByTestId("path")).toHaveTextContent("/protected");

    fireEvent.click(screen.getByText("go-other"));
    await waitFor(() => expect(deactivate).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByTestId("protected-page")).toBeInTheDocument()
    );
    expect(screen.getByTestId("path")).toHaveTextContent("/protected");
    expect(screen.queryByTestId("other-page")).toBeNull();
  });

  it("keeps the rendered page mounted while a re-evaluated guard is pending", async () => {
    let calls = 0;
    let resolveSecond: ((value: boolean) => void) | undefined;
    const guard: RgxGuardFn = () => {
      calls += 1;
      if (calls === 1) return true;
      return new Promise<boolean>((resolve) => {
        resolveSecond = resolve;
      });
    };
    const routes = toReactRoutes(
      [{ path: "*", component: ProtectedPage, canActivate: [guard] }] as IDcfUiRouteConfig[],
      { pageComponent: ProtectedPage }
    );

    render(
      <MemoryRouter initialEntries={["/first"]}>
        <Nav />
        <PathDisplay />
        <Routes>{renderReactRoutes(routes)}</Routes>
      </MemoryRouter>
    );
    expect(await screen.findByTestId("protected-page")).toBeInTheDocument();

    fireEvent.click(screen.getByText("go-other"));
    await waitFor(() => expect(resolveSecond).toBeDefined());
    expect(screen.getByTestId("protected-page")).toBeInTheDocument();
    await act(async () => {
      resolveSecond?.(true);
    });
    expect(screen.getByTestId("protected-page")).toBeInTheDocument();
  });

  it("keeps the settled params rendered while a same-route guard is re-evaluated", async () => {
    let calls = 0;
    let resolveSecond: ((value: boolean) => void) | undefined;
    const guard: RgxGuardFn = () => {
      calls += 1;
      if (calls === 1) return true;
      return new Promise<boolean>((resolve) => {
        resolveSecond = resolve;
      });
    };
    /** @description Navigates to a different param of the same route. */
    function ParamNav(): React.ReactElement {
      const navigate = useNavigate();
      return <button onClick={() => navigate("/items/two")}>go-two</button>;
    }
    const routes = toReactRoutes(
      [{ path: "items/:id", component: ParamPage, canActivate: [guard] }] as IDcfUiRouteConfig[],
      { pageComponent: ParamPage }
    );

    render(
      <MemoryRouter initialEntries={["/items/one"]}>
        <ParamNav />
        <Routes>{renderReactRoutes(routes)}</Routes>
      </MemoryRouter>
    );
    expect(await screen.findByTestId("param-page")).toHaveTextContent("/items/one:one");

    fireEvent.click(screen.getByText("go-two"));
    await waitFor(() => expect(resolveSecond).toBeDefined());
    expect(screen.getByTestId("param-page")).toHaveTextContent("/items/one:one");
    await act(async () => {
      resolveSecond?.(true);
    });
    expect(screen.getByTestId("param-page")).toHaveTextContent("/items/two:two");
  });

  it("renders nothing when canMatch denies and runs guards before the model loader resolves", async () => {
    const order: string[] = [];
    const denyGuard: RgxGuardFn = () => {
      order.push("deny");
      return false;
    };
    const allowGuard: RgxGuardFn = () => {
      order.push("allow");
      return true;
    };
    const deniedResolver = jest.fn(() => {
      order.push("denied-loader");
      return Promise.resolve("DeniedModel");
    });
    const allowedResolver = jest.fn(() => {
      order.push("loader");
      return Promise.resolve("LoadedModel");
    });
    const routes = toReactRoutes([
      {
        path: "denied",
        component: DeniedPage,
        canMatch: [denyGuard],
        resolve: { modelName: deniedResolver },
      },
      {
        path: "loaded",
        component: LoadedPage,
        canMatch: [allowGuard],
        resolve: { modelName: allowedResolver },
      },
    ] as IDcfUiRouteConfig[]);

    render(
      <MemoryRouter initialEntries={["/denied"]}>
        <Nav />
        <Routes>{renderReactRoutes(routes)}</Routes>
      </MemoryRouter>
    );

    await waitFor(() => expect(order).toEqual(["deny"]));
    expect(screen.queryByTestId("denied-page")).toBeNull();
    expect(deniedResolver).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText("go-loaded"));
    expect(await screen.findByTestId("loaded-page")).toHaveTextContent(
      "LoadedModel"
    );
    expect(allowedResolver).toHaveBeenCalledTimes(1);
    expect(order).toEqual(["deny", "allow", "loader"]);
  });
});
