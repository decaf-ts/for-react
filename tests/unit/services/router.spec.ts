import { ComponentEventNames } from "@decaf-ts/ui-decorators";
import { RouteDirections } from "../../../src/lib/engine/constants";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";

describe("RgxRouterService", () => {
  beforeEach(() => {
    jest.restoreAllMocks();
    window.history.replaceState({}, "", "/");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("parses every query param when called without arguments", () => {
    window.history.replaceState({}, "", "/users?a=1&b=2");
    const service = new RgxRouterService();
    expect(service.parseAllQueryParams()).toEqual([{ a: "1" }, { b: "2" }]);
  });

  it("wraps a single string param into a one-element list", () => {
    window.history.replaceState({}, "", "/?page=3");
    const service = new RgxRouterService();
    expect(service.parseAllQueryParams("page")).toEqual([{ page: "3" }]);
  });

  it("parses an explicit list of params with null for the missing ones", () => {
    window.history.replaceState({}, "", "/?a=1");
    const service = new RgxRouterService();
    expect(service.parseAllQueryParams(["a", "missing"])).toEqual([
      { a: "1" },
      { missing: null },
    ]);
  });

  it("hasQueryParam reflects the current url", () => {
    window.history.replaceState({}, "", "/?page=3");
    const service = new RgxRouterService();
    expect(service.hasQueryParam("page")).toBe(true);
    expect(service.hasQueryParam("absent")).toBe(false);
  });

  it("getQueryParam and getQueryParamValue read a single param", () => {
    window.history.replaceState({}, "", "/?page=3");
    const service = new RgxRouterService();
    expect(service.getQueryParam("page")).toEqual({ page: "3" });
    expect(service.getQueryParamValue("page")).toBe("3");
    expect(service.getQueryParam("absent")).toEqual({ absent: null });
    expect(service.getQueryParamValue("absent")).toBeUndefined();
  });

  it("getLastUrlSegment returns the last path segment", () => {
    window.history.replaceState({}, "", "/categories/detail/42");
    const service = new RgxRouterService();
    expect(service.getLastUrlSegment()).toBe("42");
  });

  it("getCurrentUrl strips the leading slash from the pathname", () => {
    window.history.replaceState({}, "", "/categories/detail/42");
    const service = new RgxRouterService();
    expect(service.getCurrentUrl()).toBe("categories/detail/42");
    window.history.replaceState({}, "", "/");
    expect(service.getCurrentUrl()).toBe("");
  });

  it("getPreviousUrl returns undefined before any navigation and the previous url after it", async () => {
    window.history.replaceState({}, "", "/start");
    const service = new RgxRouterService();
    expect(service.getPreviousUrl()).toBeUndefined();
    const previous = window.location.href;
    await service.navigate("/next");
    expect(service.getPreviousUrl()).toBe(previous);
  });

  it("backToLastPage dispatches the back event and calls history back", () => {
    const service = new RgxRouterService();
    const backSpy = jest
      .spyOn(window.history, "back")
      .mockImplementation(() => undefined);
    const dispatched = jest.fn();
    window.addEventListener(ComponentEventNames.BackButtonClickEvent, dispatched);
    try {
      service.backToLastPage();
      expect(backSpy).toHaveBeenCalledTimes(1);
      expect(dispatched).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(
        ComponentEventNames.BackButtonClickEvent,
        dispatched
      );
    }
  });

  it("backToLastPage does not leave the app on the first history entry", () => {
    const service = new RgxRouterService();
    const backSpy = jest
      .spyOn(window.history, "back")
      .mockImplementation(() => undefined);
    window.history.replaceState({ idx: 0 }, "", "/start");
    try {
      service.backToLastPage();
      expect(backSpy).not.toHaveBeenCalled();
    } finally {
      window.history.replaceState({}, "", "/");
    }
  });

  it("navigate pushes for forward and default and replaces for root", async () => {
    const service = new RgxRouterService();
    const pushSpy = jest
      .spyOn(window.history, "pushState")
      .mockImplementation(() => undefined);
    const replaceSpy = jest
      .spyOn(window.history, "replaceState")
      .mockImplementation(() => undefined);
    const popstate = jest.fn();
    window.addEventListener("popstate", popstate);
    try {
      expect(await service.navigate("/default")).toBe(true);
      expect(pushSpy).toHaveBeenLastCalledWith({}, "", "/default");
      expect(await service.navigate("/forward", RouteDirections.FORWARD)).toBe(
        true
      );
      expect(pushSpy).toHaveBeenLastCalledWith({}, "", "/forward");
      expect(await service.navigate("/root", RouteDirections.ROOT)).toBe(true);
      expect(replaceSpy).toHaveBeenLastCalledWith({}, "", "/root");
      expect(await service.navigate("/state", undefined, { state: { x: 1 } })).toBe(
        true
      );
      expect(pushSpy).toHaveBeenLastCalledWith({ x: 1 }, "", "/state");
      expect(popstate).toHaveBeenCalledTimes(4);
    } finally {
      window.removeEventListener("popstate", popstate);
    }
  });

  it("navigate calls history back for the back direction", async () => {
    const service = new RgxRouterService();
    const backSpy = jest
      .spyOn(window.history, "back")
      .mockImplementation(() => undefined);
    expect(await service.navigate("/previous", RouteDirections.BACK)).toBe(true);
    expect(backSpy).toHaveBeenCalledTimes(1);
  });

  it("navigate resolves false when the history api is unavailable", async () => {
    jest
      .spyOn(window, "history", "get")
      .mockReturnValue(undefined as unknown as History);
    const service = new RgxRouterService();
    expect(await service.navigate("/nowhere")).toBe(false);
  });
});
