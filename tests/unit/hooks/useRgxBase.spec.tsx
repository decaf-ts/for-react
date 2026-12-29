import React from "react";
import { act, render, renderHook, screen } from "@testing-library/react";
import { CrudOperationRoles } from "../../../src/lib/utils/constants";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import { getLocaleContext } from "../../../src/lib/i18n/Loader";
import { RgxServicesProvider } from "../../../src/lib/services/RgxContext";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";
import { RgxMenuService } from "../../../src/lib/services/RgxMenuService";
import {
  RgxRouterService,
} from "../../../src/lib/services/RgxRouterService";
import { RgxTranslateService } from "../../../src/lib/services/RgxTranslateService";
import { RgxStorage } from "../../../src/lib/storage/RgxStorage";
import type { IRgxNode } from "../../../src/lib/engine/interfaces";
import { IRgxBase, IRgxBaseOptions, useRgxBase } from "../../../src/lib/hooks/useRgxBase";

function memoryDriver(entries: Map<string, string>) {
  return {
    get: async (key: string) => entries.get(key) ?? null,
    set: async (key: string, value: string) => {
      entries.set(key, value);
    },
    remove: async (key: string) => {
      entries.delete(key);
    },
    clear: async () => {
      entries.clear();
    },
  };
}

describe("useRgxBase", () => {
  let entries: Map<string, string>;

  beforeEach(async () => {
    entries = new Map();
    I18nLoader.enabled = true;
    I18nLoader.cache = {
      en: { greeting: "Hello {name}" },
      pt: { greeting: "Olá {name}" },
    };
    await RgxStorage.initialize({ driver: memoryDriver(entries) });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns the base shape resolves locale and tracks media menu and translation changes", async () => {
    const media = new RgxMediaService();
    await media.initTheme();
    const menu = new RgxMenuService();
    const translate = new RgxTranslateService("en", "en");
    const router = new RgxRouterService();
    let latest: IRgxBase | undefined;

    const Probe = ({ options }: { options?: IRgxBaseOptions }) => {
      const base = useRgxBase(options);
      latest = base;
      return (
        <span data-testid="probe">
          {base.locale}|{String(base.isDarkMode)}|{base.colorScheme}|
          {base.translateKey("greeting", { name: "Ada" })}|
          {String(base.menu.getSnapshot().visible)}
        </span>
      );
    };

    try {
      const { rerender } = render(
        <RgxServicesProvider
          mediaService={media}
          menuService={menu}
          translateService={translate}
          routerService={router}
        >
          <Probe options={{ name: "RgxList" }} />
        </RgxServicesProvider>
      );

      const expectedLocale = getLocaleContext("RgxList" as unknown as string);
      expect(latest?.locale).toBe(expectedLocale);
      expect(latest?.translate).toBe(translate);
      expect(latest?.router).toBe(router);
      expect(latest?.media).toBe(media);
      expect(latest?.menu).toBe(menu);
      expect(latest?.isDarkMode).toBe(false);
      expect(latest?.colorScheme).toBe("light");
      expect(screen.getByTestId("probe")).toHaveTextContent(
        `${expectedLocale}|false|light|Hello Ada|true`
      );

      await act(async () => {
        await media.setColorScheme("dark");
      });
      expect(screen.getByTestId("probe")).toHaveTextContent(
        `${expectedLocale}|true|dark|Hello Ada|true`
      );

      act(() => {
        translate.use("pt");
      });
      expect(screen.getByTestId("probe")).toHaveTextContent(
        `${expectedLocale}|true|dark|Olá Ada|true`
      );

      act(() => {
        menu.setRouteSnapshot({ data: { showMenu: false } });
      });
      expect(screen.getByTestId("probe")).toHaveTextContent(
        `${expectedLocale}|true|dark|Olá Ada|false`
      );

      rerender(
        <RgxServicesProvider
          mediaService={media}
          menuService={menu}
          translateService={translate}
          routerService={router}
        >
          <Probe
            options={{
              name: "RgxList",
              locale: "custom.locale",
              enableDarkMode: false,
            }}
          />
        </RgxServicesProvider>
      );
      expect(latest?.locale).toBe("custom.locale");
      expect(latest?.isDarkMode).toBe(false);
      expect(latest?.colorScheme).toBe("light");
    } finally {
      media.dispose();
    }
  });

  it("applies the operation permission rule and ignores unknown blocked operations", () => {
    const { result, rerender } = renderHook(
      (options: IRgxBaseOptions) => useRgxBase(options),
      {
        initialProps: {
          operations: CrudOperationRoles,
          operation: "",
        } as IRgxBaseOptions,
      }
    );

    expect(result.current.isAllowed(OperationKeys.DELETE)).toBe(true);
    expect(result.current.withoutBlocked(CrudOperationRoles)).toEqual(
      CrudOperationRoles
    );

    rerender({
      operations: CrudOperationRoles,
      operation: "",
      blockOperations: [OperationKeys.DELETE],
    });
    expect(result.current.withoutBlocked(CrudOperationRoles)).toEqual(
      CrudOperationRoles.filter((operation) => operation !== OperationKeys.DELETE)
    );
    expect(result.current.isAllowed(OperationKeys.DELETE)).toBe(false);
    expect(result.current.isAllowed(OperationKeys.READ)).toBe(true);

    rerender({
      operations: CrudOperationRoles,
      operation: "",
      blockOperations: ["unknown-operation"] as unknown as typeof CrudOperationRoles,
    });
    expect(result.current.withoutBlocked(CrudOperationRoles)).toEqual(
      CrudOperationRoles
    );

    rerender({
      operations: CrudOperationRoles,
      operation: OperationKeys.READ,
    });
    expect(result.current.isAllowed(OperationKeys.READ)).toBe(false);
    expect(result.current.isAllowed("read")).toBe(false);
    expect(result.current.isAllowed(OperationKeys.UPDATE)).toBe(true);

    rerender({
      operations: CrudOperationRoles,
      operation: OperationKeys.CREATE,
    });
    expect(result.current.isAllowed(OperationKeys.CREATE)).toBe(false);
    expect(result.current.isAllowed(OperationKeys.UPDATE)).toBe(false);
  });

  it("delegates findElement and findComponent and builds the changeOperation path", async () => {
    const element = document.createElement("div");
    const foundNode = { id: "child" } as unknown as IRgxNode;
    const node = {
      findElement: jest.fn((target: string | IRgxNode) =>
        target === "target" ? element : undefined
      ),
      findComponent: jest.fn((name: string) =>
        name === "Child" ? foundNode : undefined
      ),
    } as unknown as IRgxNode;
    const navigate = jest.fn(async () => true);
    const router = { navigate } as unknown as RgxRouterService;

    const { result, rerender } = renderHook(
      (options: IRgxBaseOptions) => useRgxBase(options),
      {
        wrapper: ({ children }: { children: React.ReactNode }) => (
          <RgxServicesProvider routerService={router}>
            {children}
          </RgxServicesProvider>
        ),
        initialProps: { node } as IRgxBaseOptions,
      }
    );

    expect(result.current.findElement("target")).toBe(element);
    expect(result.current.findComponent("Child")).toBe(foundNode);
    expect(node.findElement).toHaveBeenCalledWith("target");
    expect(node.findComponent).toHaveBeenCalledWith("Child");

    rerender({ route: "categories", modelId: "42" });
    expect(result.current.findElement("target")).toBeUndefined();
    expect(result.current.findComponent("Child")).toBeUndefined();

    await expect(result.current.changeOperation("update")).resolves.toBe(true);
    expect(navigate).toHaveBeenLastCalledWith("/categories/update/42");
    await result.current.changeOperation("update", "7");
    expect(navigate).toHaveBeenLastCalledWith("/categories/update/7");
    await result.current.changeOperation("create", "9");
    expect(navigate).toHaveBeenLastCalledWith("/categories/create/");
    await result.current.changeOperation("read");
    expect(navigate).toHaveBeenLastCalledWith("/categories/read/42");
  });
});
