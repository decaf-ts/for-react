/**
 * @module tests/unit/engine/contract/uidecorators-package-adoption-contract.spec
 * @description Contract for the adoption of `@decaf-ts/ui-decorators`.
 * @summary Proves the React route decorators and readers delegate to the package (metadata
 * written by one side is read by the other), the re-exported constants are the package
 * references, `ActionRoles` comes from the package and the local callback wrappers keep the
 * non-function guard and the destroyed-session check.
 */
import {
  DEFAULT_INHERIT_KEYS as PACKAGE_DEFAULT_INHERIT_KEYS,
  RouteActivationHandlerKeys as PACKAGE_ACTIVATION_KEYS,
  RouteKeys as PACKAGE_ROUTE_KEYS,
  ActionRoles as PACKAGE_ACTION_ROLES,
  resolveEvent as packageResolveEvent,
  resolveHandler as packageResolveHandler,
  uiguard as packageUiguard,
  uipage as packageUipage,
  uiroutes as packageUiroutes,
  uiCanActivateOf as packageCanActivateOf,
  uiGuardOf as packageGuardOf,
  uiPageOf as packagePageOf,
  uiPagesOf as packagePagesOf,
} from "@decaf-ts/ui-decorators";
import {
  ActionRoles,
  DEFAULT_INHERIT_KEYS,
  RouteActivationHandlerKeys,
  RouteKeys,
  resolveEvent,
  resolveHandler,
  uicanactivate,
  uiguard,
  uiCanActivateOf,
  uiGuardOf,
  uiPageOf,
  uiPagesOf,
  uipage,
  uiroutes,
} from "../../../../src/lib";

/** @description Guard function used by both decorator surfaces. */
const guard = () => true;

/** @description Route table decorated with the package decorators. */
@packageUiroutes({ origin: "package" })
class PackageRoutes {
  /** @description Field decorated through the package. */
  @packageUipage({ path: "from-package", model: "ReportModel" })
  @packageUiguard({ roles: ["reader"] }, false, guard)
  report!: unknown;
}

/** @description Route table decorated with the React wrappers. */
@uiroutes({ origin: "local" })
class LocalRoutes {
  /** @description Field decorated through the React wrapper. */
  @uipage({ path: "from-local", model: "ReportModel" })
  @uiguard({ roles: ["admin"] }, ["roles"], guard)
  @uicanactivate(guard)
  admin!: unknown;
}

describe("ui-decorators package adoption contract", () => {
  it("re-exports the package constants and ActionRoles by reference", () => {
    expect(RouteKeys).toBe(PACKAGE_ROUTE_KEYS);
    expect(RouteActivationHandlerKeys).toBe(PACKAGE_ACTIVATION_KEYS);
    expect(DEFAULT_INHERIT_KEYS).toBe(PACKAGE_DEFAULT_INHERIT_KEYS);
    expect(ActionRoles).toBe(PACKAGE_ACTION_ROLES);
  });

  it("reads metadata across the package and local decorator surfaces", () => {
    expect(packagePagesOf(PackageRoutes).map((entry) => entry.prop)).toEqual([
      "report",
    ]);
    expect(packagePageOf(PackageRoutes, "report")?.path).toBe("from-package");
    expect(packageGuardOf(PackageRoutes, "report")?.inheritKeys).toBe(false);
    expect(packageCanActivateOf(PackageRoutes, "report")).toBe(guard);

    const localEntries = uiPagesOf(LocalRoutes);
    expect(localEntries.map((entry) => entry.prop)).toEqual(["admin"]);
    expect(uiPageOf(LocalRoutes, "admin")?.path).toBe("from-local");
    expect(uiGuardOf(LocalRoutes, "admin")).toEqual({
      props: { roles: ["admin"] },
      inheritKeys: ["roles"],
    });
    expect(uiCanActivateOf(LocalRoutes, "admin")).toBe(guard);
  });

  it("keeps the local guard wrappers equivalent to the package ones", () => {
    expect(typeof uiroutes).toBe("function");
    expect(typeof uipage).toBe("function");
    expect(typeof uiguard).toBe("function");
    expect(typeof uicanactivate).toBe("function");
    expect(resolveHandler("x", () => 1)).toBeInstanceOf(Function);
    expect(packageResolveHandler("x", () => 1)).toBeInstanceOf(Function);
    expect(packageResolveEvent("x", () => () => 1)).toBeInstanceOf(Function);
  });

  it("guards non-function declarations in resolveHandler and resolveEvent", () => {
    expect(resolveHandler("key", "not-a-function" as never)).toBeUndefined();
    expect(resolveEvent("key", "not-a-function" as never)).toBeUndefined();
    expect(resolveHandler("key", { handle: () => 1 } as never)).toBeUndefined();
  });

  it("resolves handler classes through the package and rejects non-function members", () => {
    class Handler {
      /** @description Named member resolved for its key. */
      submit() {
        return "submitted";
      }
      /** @description Fallback member for other keys. */
      handle() {
        return "handled";
      }
      /** @description Non-function member. */
      broken = 42;
    }
    expect(resolveHandler("submit", Handler as never)?.call(undefined)).toBe(
      "submitted"
    );
    expect(resolveHandler("other", Handler as never)?.call(undefined)).toBe(
      "handled"
    );
    expect(resolveHandler("broken", Handler as never)).toBeUndefined();
  });

  it("keeps the destroyed-session check on async event factories", async () => {
    class EventClass {
      /** @description Member invoked for the event key. */
      changed() {
        return "called";
      }
    }
    const callback = resolveEvent(
      "changed",
      (() => Promise.resolve(EventClass)) as never
    );
    expect(callback).toBeInstanceOf(Function);
    await expect(
      callback!.call({ session: { destroyed: false } })
    ).resolves.toBe("called");
    await expect(
      callback!.call({ session: { destroyed: true } })
    ).resolves.toBeUndefined();
  });

  it("invokes the factory once and resolves class and plain event declarations", () => {
    const factory = jest.fn(() => "plain");
    const callback = resolveEvent("click", factory as never);
    expect(factory).toHaveBeenCalledTimes(1);
    expect(callback?.call(undefined)).toBe("plain");

    class EventClass {
      /** @description Member resolved for the key. */
      change() {
        return "changed";
      }
    }
    const classCallback = resolveEvent(
      "change",
      (() => EventClass) as never
    );
    expect(classCallback?.call(undefined)).toBe("changed");
  });
});
