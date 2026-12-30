/**
 * @module tests/unit/hooks/useRgxPage.spec
 * @description Proves the `useRgxPage` hook contract: list and CRUD globals with blocked
 * operations, operation resolution for form-only models and unknown operations, view model
 * source resolution with loader caching and stale discard, locale title keys with stale
 * translation discard, and page navigation with the record lifecycle.
 */
import React from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { pk } from "@decaf-ts/core";
import { OperationKeys } from "@decaf-ts/db-decorators";
import type { Constructor } from "@decaf-ts/decoration";
import {
  Model,
  model,
  required,
  type ModelArg,
} from "@decaf-ts/decorator-validation";
import { uilistmodel, uimodel } from "@decaf-ts/ui-decorators";
import { getModelAndRepository } from "../../../src/lib/engine/helpers";
import { provideDecafDbAdapter } from "../../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../../src/lib/engine/SessionRamAdapter";
import type { DecafRepository, ModelLoader } from "../../../src/lib/engine/types";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMenuService } from "../../../src/lib/services/RgxMenuService";
import { RgxRouterService } from "../../../src/lib/services/RgxRouterService";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { CrudOperationRoles } from "../../../src/lib/utils/constants";
import {
  useRgxPage,
  type IRgxPageOptions,
} from "../../../src/lib/hooks/useRgxPage";

const originalCache = I18nLoader.cache;

@model()
@uimodel("ngx-decaf-crud-form")
@uilistmodel("ngx-decaf-list-item")
class PageHookCategory extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  name!: string;

  constructor(args: ModelArg<PageHookCategory> = {}) {
    super(args);
  }
}

@model()
@uimodel("ngx-decaf-crud-form")
class PageHookFormOnly extends Model {
  constructor(args: ModelArg<PageHookFormOnly> = {}) {
    super(args);
  }
}

@model()
class PageHookOther extends Model {
  constructor(args: ModelArg<PageHookOther> = {}) {
    super(args);
  }
}

interface ITestServices {
  translate: RgxTranslateService;
  router: RgxRouterService;
  menu: RgxMenuService;
}

function createServices(): ITestServices {
  return {
    translate: new RgxTranslateService("en", "en"),
    router: new RgxRouterService(),
    menu: new RgxMenuService(),
  };
}

function wrapperFor(services: ITestServices) {
  return function HookWrapper({
    children,
  }: {
    children: React.ReactNode;
  }): React.ReactElement {
    return (
      <RgxServicesProvider
        translateService={services.translate}
        routerService={services.router}
        menuService={services.menu}
      >
        {children}
      </RgxServicesProvider>
    );
  };
}

describe("useRgxPage", () => {
  let repository: DecafRepository<PageHookCategory>;
  let seeded = false;

  beforeAll(async () => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "",
      dbName: "page-hook-spec",
    });
    repository = getModelAndRepository("PageHookCategory")!
      .repository as DecafRepository<PageHookCategory>;
    if (!seeded) {
      seeded = true;
      await repository.create(
        new PageHookCategory({ id: 7, name: "seven" })
      );
    }
  });

  beforeEach(() => {
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      ...originalCache,
      en: {
        ...(originalCache.en ?? {}),
        ...en,
        "page.spec.title": "Page title",
        "page.spec.update": "Update page",
      },
      pt: { ...(originalCache.pt ?? {}), ...pt },
    };
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("derives list globals and crud globals from the active view and blocks operations", async () => {
    const services = createServices();
    const allowed = CrudOperationRoles.filter(
      (operation) => operation !== OperationKeys.DELETE
    );
    const base: IRgxPageOptions = {
      modelName: PageHookCategory.name,
      route: "/test-page",
      blockOperations: [OperationKeys.DELETE],
    };
    const { result, rerender, unmount } = renderHook(
      (props: IRgxPageOptions) => useRgxPage(props),
      { initialProps: base, wrapper: wrapperFor(services) }
    );

    expect(result.current.isList).toBe(true);
    expect(result.current.resolvedOperation).toBe("");
    expect(result.current.view).toEqual(result.current.list);
    expect(result.current.list.globals).toEqual({
      model: PageHookCategory.name,
      operations: allowed,
      type: "infinite",
      createButton: true,
      route: "/test-page",
    });
    expect(result.current.crud.globals).toEqual({
      operation: "",
      operations: allowed,
      modelId: "",
      allowClear: false,
    });

    rerender({
      ...base,
      views: {
        list: {
          tag: "list-tag",
          props: { createButton: false, searchbarPlaceholder: "Find" },
        },
        crud: { tag: "crud-tag", props: { allowClear: true } },
      },
    });
    expect(result.current.list.tag).toBe("list-tag");
    expect(result.current.list.globals).toEqual({
      model: PageHookCategory.name,
      operations: allowed,
      type: "infinite",
      createButton: false,
      route: "/test-page",
      searchbarPlaceholder: "Find",
    });
    expect(result.current.crud.tag).toBe("crud-tag");
    expect(result.current.crud.globals).toEqual({
      operation: "",
      operations: allowed,
      modelId: "",
      allowClear: true,
    });

    await act(async () => {
      await result.current.resolveState(OperationKeys.READ, "7");
    });
    expect(result.current.isList).toBe(false);
    expect(result.current.resolvedOperation).toBe(OperationKeys.READ);
    expect(result.current.view).toEqual(result.current.crud);
    expect(result.current.crud.globals).toEqual({
      operation: OperationKeys.READ,
      operations: allowed,
      modelId: "7",
      allowClear: true,
    });

    await act(async () => {
      await result.current.resolveState(OperationKeys.DELETE, "7");
    });
    expect(result.current.isList).toBe(false);
    expect(result.current.resolvedOperation).toBe(OperationKeys.DELETE);
    expect(result.current.crud.globals.operations).toEqual(allowed);
    unmount();
  });

  it("resolves form-only models to create and unknown operations to the list view", async () => {
    const services = createServices();
    const { result, rerender, unmount } = renderHook(
      (props: IRgxPageOptions) => useRgxPage(props),
      {
        initialProps: {
          modelName: PageHookFormOnly.name,
          route: "/form",
          locale: "page.spec",
        },
        wrapper: wrapperFor(services),
      }
    );

    expect(result.current.currentOperation).toBe("");
    expect(result.current.resolvedOperation).toBe(OperationKeys.CREATE);
    expect(result.current.isList).toBe(false);
    expect(result.current.view.globals).toEqual({
      operation: OperationKeys.CREATE,
      operations: CrudOperationRoles,
      modelId: "",
      allowClear: false,
    });
    expect(result.current.view.globals).not.toHaveProperty("type");
    expect(result.current.view.globals).not.toHaveProperty("createButton");

    rerender({
      modelName: PageHookCategory.name,
      route: "/form",
      locale: "page.spec",
    });
    expect(result.current.resolvedOperation).toBe("");
    expect(result.current.isList).toBe(true);
    expect(result.current.view).toEqual(result.current.list);

    await act(async () => {
      await result.current.resolveState("unknown", "7");
    });
    expect(result.current.isList).toBe(true);
    expect(result.current.currentOperation).toBe("");
    expect(result.current.modelId).toBe("");
    unmount();
  });

  it("resolves each view model source once and discards a stale loader completion", async () => {
    const services = createServices();
    let resolveLoader!: (model: Constructor<unknown>) => void;
    const loaderCalls = jest.fn();
    const loader: ModelLoader = () => {
      loaderCalls();
      return new Promise<Constructor<unknown>>((resolve) => {
        resolveLoader = resolve;
      });
    };
    const base: IRgxPageOptions = {
      modelName: PageHookCategory.name,
      views: { list: { model: loader } },
    };
    const { result, rerender, unmount } = renderHook(
      (props: IRgxPageOptions) => useRgxPage(props),
      { initialProps: base, wrapper: wrapperFor(services) }
    );

    expect(loaderCalls).toHaveBeenCalledTimes(1);
    rerender({ ...base, views: { list: { model: loader } } });
    expect(loaderCalls).toHaveBeenCalledTimes(1);
    expect(result.current.list.model).toBeUndefined();

    rerender({ ...base, views: { list: { model: PageHookOther } } });
    expect(result.current.list.model).toBe(PageHookOther.name);
    expect(result.current.list.globals.model).toBe(PageHookOther.name);
    rerender({ ...base, views: { list: { model: new PageHookOther({}) } } });
    expect(result.current.list.model).toBe(PageHookOther.name);
    rerender({ ...base, views: { list: { model: PageHookOther.name } } });
    expect(result.current.list.model).toBe(PageHookOther.name);

    rerender({ ...base, views: { list: { model: loader } } });
    expect(loaderCalls).toHaveBeenCalledTimes(1);

    rerender({
      modelName: PageHookCategory.name,
      operation: OperationKeys.CREATE,
      views: { list: { model: loader }, crud: { tag: "crud-tag" } },
    });
    expect(result.current.isList).toBe(false);
    expect(result.current.crud.model).toBe(PageHookCategory.name);

    await act(async () => {
      resolveLoader(PageHookOther);
      await Promise.resolve();
    });
    expect(result.current.crud.model).toBe(PageHookCategory.name);
    expect(result.current.view.model).toBe(PageHookCategory.name);
    expect(result.current.list.model).toBeUndefined();
    expect(loaderCalls).toHaveBeenCalledTimes(1);
    unmount();
  });

  it("resolves the locale title keys and ignores a stale translation result", async () => {
    const services = createServices();
    const setPageTitle = jest.spyOn(services.menu, "setPageTitle");
    const { result, rerender, unmount } = renderHook(
      (props: IRgxPageOptions) => useRgxPage(props),
      {
        initialProps: {
          modelName: PageHookCategory.name,
          locale: "page.spec",
        },
        wrapper: wrapperFor(services),
      }
    );

    expect(result.current.pageTitle).toBe("page.spec.title");
    await waitFor(() => expect(result.current.finalTitle).toBe("Page title"));
    expect(setPageTitle).toHaveBeenLastCalledWith("Page title");

    await act(async () => {
      await result.current.resolveState(OperationKeys.UPDATE, "7");
    });
    expect(result.current.pageTitle).toBe("page.spec.update");
    await waitFor(() => expect(result.current.finalTitle).toBe("Update page"));
    expect(setPageTitle).toHaveBeenLastCalledWith("Update page");

    rerender({
      modelName: PageHookCategory.name,
      locale: "page.spec",
      operation: OperationKeys.UPDATE,
      title: "menu.custom.title",
    });
    expect(result.current.pageTitle).toBe("menu.custom.title");
    await waitFor(() =>
      expect(setPageTitle).toHaveBeenLastCalledWith("")
    );
    unmount();

    const staleServices = createServices();
    const pending: Array<{
      key: string;
      resolve: (value: string) => void;
    }> = [];
    jest
      .spyOn(staleServices.translate, "phrase")
      .mockImplementation(
        (key: string) =>
          new Promise<string>((resolve) => {
            pending.push({ key, resolve });
          })
      );
    const staleSetPageTitle = jest.spyOn(staleServices.menu, "setPageTitle");
    const stale = renderHook((props: IRgxPageOptions) => useRgxPage(props), {
      initialProps: {
        modelName: PageHookCategory.name,
        title: "First title",
        translatable: true,
      },
      wrapper: wrapperFor(staleServices),
    });
    expect(pending.map((entry) => entry.key)).toEqual(["First title"]);
    stale.rerender({
      modelName: PageHookCategory.name,
      title: "Second title",
      translatable: true,
    });
    expect(pending.map((entry) => entry.key)).toEqual([
      "First title",
      "Second title",
    ]);
    await act(async () => {
      pending[1].resolve("Second translated");
      await Promise.resolve();
    });
    expect(stale.result.current.finalTitle).toBe("Second translated");
    expect(staleSetPageTitle).toHaveBeenLastCalledWith("Second translated");
    await act(async () => {
      pending[0].resolve("First translated");
      await Promise.resolve();
    });
    expect(stale.result.current.finalTitle).toBe("Second translated");
    expect(staleSetPageTitle).not.toHaveBeenCalledWith("First translated");
    stale.unmount();
  });

  it("navigates to create and back from the page route and clears the record on list state", async () => {
    const services = createServices();
    const navigate = jest
      .spyOn(services.router, "navigate")
      .mockResolvedValue(true);
    const { result, unmount } = renderHook(
      (props: IRgxPageOptions) => useRgxPage(props),
      {
        initialProps: {
          modelName: PageHookCategory.name,
          route: "/test-page",
        },
        wrapper: wrapperFor(services),
      }
    );

    result.current.navigateToCreate();
    expect(navigate).toHaveBeenLastCalledWith("/test-page/create/");
    result.current.navigateBack();
    expect(navigate).toHaveBeenLastCalledWith("/test-page");
    unmount();

    const fallbackServices = createServices();
    const fallbackNavigate = jest
      .spyOn(fallbackServices.router, "navigate")
      .mockResolvedValue(true);
    window.history.replaceState({}, "", "/test-page/delete/7");
    const fallback = renderHook(
      (props: IRgxPageOptions) => useRgxPage(props),
      {
        initialProps: { modelName: PageHookCategory.name },
        wrapper: wrapperFor(fallbackServices),
      }
    );
    fallback.result.current.navigateBack();
    expect(fallbackNavigate).toHaveBeenLastCalledWith("/test-page");
    fallback.result.current.navigateToCreate();
    expect(fallbackNavigate).toHaveBeenLastCalledWith("/test-page/create/");
    fallback.unmount();
    window.history.replaceState({}, "", "/");

    const recordServices = createServices();
    const record = renderHook(
      (props: IRgxPageOptions) => useRgxPage(props),
      {
        initialProps: {
          modelName: PageHookCategory.name,
          route: "/test-page",
        },
        wrapper: wrapperFor(recordServices),
      }
    );

    await act(async () => {
      await record.result.current.resolveState(OperationKeys.CREATE);
    });
    expect(record.result.current.isList).toBe(false);
    expect(record.result.current.currentOperation).toBe(OperationKeys.CREATE);
    expect(record.result.current.model).toBeInstanceOf(PageHookCategory);
    expect(record.result.current.errorMessage).toBeUndefined();

    await act(async () => {
      await record.result.current.resolveState(OperationKeys.READ, "7");
    });
    expect(record.result.current.modelId).toBe("7");
    expect(record.result.current.model).toBeInstanceOf(PageHookCategory);
    expect((record.result.current.model as PageHookCategory).id).toBe(7);
    expect((record.result.current.model as PageHookCategory).name).toBe(
      "seven"
    );
    expect(record.result.current.errorMessage).toBeUndefined();

    await act(async () => {
      await record.result.current.resolveState(OperationKeys.READ, "999");
    });
    expect(record.result.current.model).toBeUndefined();
    expect(record.result.current.errorMessage).toBe("errors.not_found");

    await act(async () => {
      await record.result.current.resolveState();
    });
    expect(record.result.current.isList).toBe(true);
    expect(record.result.current.currentOperation).toBe("");
    expect(record.result.current.modelId).toBe("");
    expect(record.result.current.model).toBeUndefined();
    expect(record.result.current.errorMessage).toBeUndefined();
    record.unmount();
  });
});
