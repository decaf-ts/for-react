import fs from "node:fs";
import path from "node:path";
import { getWorkspaceTarget, loadWorkspaceModule } from "../workspace-target";

const ROOT = path.join(__dirname, "../..");

type Api = typeof import("../../src/lib/public-apis");

const target = getWorkspaceTarget();

describe(`public api surface (${target})`, () => {
  let api: Api;

  beforeAll(async () => {
    api = (await loadWorkspaceModule()) as unknown as Api;
  });

  it("exports the complete component surface", () => {
    const components = [
      "DecafAlert",
      "DecafBadge",
      "DecafAddProperties",
      "DecafButton",
      "DecafCard",
      "DecafCardDescription",
      "DecafCardMeta",
      "DecafCardSubtitle",
      "DecafCardTitle",
      "DecafCol",
      "DecafContainer",
      "DecafCheckbox",
      "DecafCrudField",
      "DecafCrudForm",
      "DecafCrudWizard",
      "DecafDatePicker",
      "DecafEmptyState",
      "DecafFileInput",
      "DecafFolderInput",
      "DecafFieldError",
      "DecafFieldset",
      "DecafFileUpload",
      "DecafInputField",
      "DecafLabel",
      "DecafMultiInput",
      "DecafMultiSelect",
      "DecafPasswordField",
      "DecafPin",
      "DecafRadio",
      "DecafRenderer",
      "DecafRange",
      "DecafSection",
      "DecafSelect",
      "DecafTextArea",
      "DecafTimePicker",
      "DecafModal",
      "DecafModalConfirm",
      "DecafOffcanvas",
      "DecafToast",
      "DecafDropdown",
      "DecafDropdownItem",
      "DecafFlex",
      "DecafGrid",
      "DecafIcon",
      "DecafImage",
      "DecafImageGrid",
      "DecafLink",
      "DecafLoading",
      "DecafLayout",
      "DecafLogo",
      "DecafProgress",
      "DecafResponsiveImage",
      "DecafSpinner",
      "DecafTab",
      "DecafText",
      "DecafTooltip",
      "DecafVisibleWhen",
      "DecafThreeColumnImageGrid",
      "DecafTwoColumnImageGrid",
      "RgxDashboard",
      "RgxModelBuilder",
      "DecafPagination",
      "DecafSearchbar",
      "DecafFilter",
      "DecafListItem",
      "DecafList",
      "DecafTable",
      "DecafEditableTable",
      "DecafPage",
      "DecafHeader",
      "DecafShell",
      "DecafMenu",
      "DecafIMenu",
      "DecafLangToggleButton",
      "DecafThemeToggleButton",
      "DecafNotFound",
      "ShellModel",
      "ShellMenu",
      "ShellHeader",
      "ShellLogo",
      "SHELL_CONTENT_ID",
      "MENU_FALLBACK_ICON",
      "registerDefaultComponents",
    ];
    components.forEach((name) => {
      expect((api as unknown as Record<string, unknown>)[name]).toBeDefined();
    });
    [
      "presentModalPin",
      "labelTheme",
      "rendererTheme",
      "errorMessageTheme",
      "inputFieldTheme",
      "passwordFieldTheme",
      "textAreaTheme",
      "rangeTheme",
      "pinTheme",
      "checkboxTheme",
      "radioTheme",
      "formFieldTheme",
      "selectTheme",
      "multiSelectTheme",
      "multiInputTheme",
      "datePickerTheme",
      "timePickerTheme",
      "fileInputTheme",
      "folderInputTheme",
      "crudFieldTheme",
      "crudFormTheme",
      "sectionTheme",
      "crudWizardTheme",
      "fieldsetTheme",
      "addPropertiesTheme",
      "fileUploadTheme",
      "SELECT_SEARCH_THRESHOLD",
      "FOLDER_INPUT_ICON_SIZE",
      "paginationTheme",
      "searchbarTheme",
      "filterTheme",
      "listItemTheme",
      "listTheme",
      "tableTheme",
      "editableTableTheme",
      "pageTheme",
      "headerTheme",
      "shellTheme",
      "menuTheme",
      "langToggleTheme",
      "themeToggleTheme",
      "notFoundTheme",
      "IMENU_HOVER_OPEN_DELAY",
      "IMENU_HOVER_CLOSE_DELAY",
    ].forEach((name) => {
      expect((api as unknown as Record<string, unknown>)[name]).toBeDefined();
    });
    ["RgxInput", "RgxLabel", "RgxFieldError", "RgxFilter", "RgxList", "RgxListItem", "RgxPagination", "RgxSearchbar", "RgxTable", "DecafMenuList", "useTable", "resolveModelProps"].forEach((name) => {
      expect((api as unknown as Record<string, unknown>)[name]).toBeUndefined();
    });
    [
      "RgxComponentRenderer",
      "RgxCrudField",
      "RgxCrudForm",
      "RgxFieldset",
      "RgxFileUpload",
      "RgxModelRenderer",
      "RgxSteppedForm",
      "RgxCard",
      "RgxContainer",
      "RgxEmptyState",
      "RgxLayout",
      "RgxModal",
      "RgxModalConfirm",
      "presentRgxModal",
      "PresentedModal",
      "resolveTooltip",
      "RgxTooltipOptions",
      "ResolvedTooltip",
    ].forEach((name) => {
      expect((api as unknown as Record<string, unknown>)[name]).toBeUndefined();
    });
  });

  it("removes the legacy engine directives RgxEventEmitter DynamicModule and legacy register from the root surface", () => {
    const available = api as unknown as Record<string, unknown>;
    for (const removed of [
      "RgxComponentDirective",
      "RgxParentComponentDirective",
      "RgxRenderableComponentDirective",
      "RgxFormFieldDirective",
      "RgxFormDirective",
      "RgxPageDirective",
      "RgxModelPageDirective",
      "RgxEventEmitter",
      "DynamicModule",
      "provideDynamicComponents",
      "DefaultFormReactiveOptions",
    ]) {
      expect([removed, available[removed]]).toEqual([removed, undefined]);
    }
    const registry = api.RgxComponentRegistry as unknown as Record<
      string,
      unknown
    >;
    expect(registry["register"]).toBeUndefined();
    expect(typeof api.RgxRenderingEngine.registerComponent).toBe("function");
  });

  it("exports every component theme constant from the root surface", () => {
    const directory = path.join(ROOT, "src/lib/components");
    const themeFiles: string[] = [];
    const walk = (current: string): void => {
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name === "theme.ts") themeFiles.push(full);
      }
    };
    walk(directory);
    expect(themeFiles).toHaveLength(68);
    const available = api as unknown as Record<string, unknown>;
    let constants = 0;
    for (const file of themeFiles.sort()) {
      const source = fs.readFileSync(file, "utf8");
      const names = [...source.matchAll(/export\s+const\s+(\w+)\s*[:=]/g)].map(
        (match) => match[1]
      );
      expect([path.relative(ROOT, file), names.length > 0]).toEqual([
        path.relative(ROOT, file),
        true,
      ]);
      for (const name of names) {
        constants += 1;
        expect([path.relative(ROOT, file), name, available[name] !== undefined]).toEqual([
          path.relative(ROOT, file),
          name,
          true,
        ]);
      }
    }
    expect(constants).toBeGreaterThanOrEqual(64);
  });

  it("exports engine, services, pipes, and utils", () => {
    const surface = [
      "RgxRenderingEngine",
      "RgxFormService",
      "RgxComponentRegistry",
      "ValidatorFactory",
      "SessionRamAdapter",
      "RgxMediaService",
      "RgxTranslateService",
      "RgxRouterService",
      "RgxServicesProvider",
      "RgxI18nProvider",
      "useTranslate",
      "useRgxSvg",
      "useRgxGrid",
      "useRgxRenderable",
      "useRgxPage",
      "useRgxOverlayPanel",
      "toReactRoutes",
      "renderReactRoutes",
      "absolutePath",
      "uiroutes",
      "uipage",
      "uiguard",
      "uicanactivate",
      "uicanactivatechild",
      "uicanmatch",
      "uicandeactivate",
      "uiRoutesOf",
      "uiRoutePropertiesOf",
      "uiRouteDecorationOf",
      "uiPageOf",
      "uiPagesOf",
      "uiGuardOf",
      "uiCanActivateOf",
      "uiCanActivateChildOf",
      "uiCanMatchOf",
      "uiCanDeactivateOf",
      "RgxGuard",
      "RouteKeys",
      "RouteActivationHandlerKeys",
      "DEFAULT_INHERIT_KEYS",
      "useRgxTranslateService",
      "useRgxRouterService",
      "I18nLoader",
      "I18nFakeLoader",
      "safeHtml",
      "translate",
      "truncate",
      "presentModal",
      "presentModalConfirm",
      "presentModalAlert",
      "mountOverlay",
      "RgxSpinner",
      "RgxToast",
      "getRgxSpinner",
      "getRgxToast",
      "structured",
      "DecafFakerRepository",
      "provideDbAdapter",
      "getModelRepository",
      "provideDecafDbAdapter",
      "provideDecafDarkMode",
    ];
    const available = {
      ...api,
      structured: api.modelBuilderStructuredDefinitionOf,
    };
    surface.forEach((name) => {
      expect(
        (available as unknown as Record<string, unknown>)[name]
      ).toBeDefined();
    });
  });

  it("exports the seven components and themes registers all seven tags and drops the legacy names", () => {
    api.registerDefaultComponents();
    const available = api as unknown as Record<string, unknown>;
    const surface = [
      "DecafPagination",
      "DecafSearchbar",
      "DecafFilter",
      "DecafListItem",
      "DecafList",
      "DecafTable",
      "DecafEditableTable",
      "paginationTheme",
      "searchbarTheme",
      "filterTheme",
      "listItemTheme",
      "listTheme",
      "tableTheme",
      "editableTableTheme",
    ];
    surface.forEach((name) => {
      expect([name, available[name] !== undefined]).toEqual([name, true]);
    });
    const registry = api.RgxComponentRegistry as unknown as {
      get(tag: string): unknown;
    };
    for (const [tag, name] of [
      ["ngx-decaf-pagination", "DecafPagination"],
      ["ngx-decaf-searchbar", "DecafSearchbar"],
      ["ngx-decaf-filter", "DecafFilter"],
      ["ngx-decaf-list-item", "DecafListItem"],
      ["ngx-decaf-list", "DecafList"],
      ["ngx-decaf-table", "DecafTable"],
      ["ngx-decaf-editable-table", "DecafEditableTable"],
    ]) {
      expect([tag, registry.get(tag)]).toEqual([tag, available[name]]);
    }
    for (const removed of [
      "RgxList",
      "RgxListItem",
      "RgxTable",
      "RgxPagination",
      "RgxSearchbar",
      "RgxFilter",
    ]) {
      expect([removed, available[removed]]).toEqual([removed, undefined]);
    }
  });

  it("removes the legacy list table filter searchbar pagination and list-item and migrates callers and guards", () => {
    const exists = (relativePath: string): boolean =>
      fs.existsSync(path.join(ROOT, relativePath));
    const read = (relativePath: string): string =>
      fs.readFileSync(path.join(ROOT, relativePath), "utf8");
    for (const removed of [
      "src/lib/components/list/RgxList.tsx",
      "src/lib/components/list-item/RgxListItem.tsx",
      "src/lib/components/table/RgxTable.tsx",
      "src/lib/components/pagination/RgxPagination.tsx",
      "src/lib/components/pagination/pagination.component.css",
      "src/lib/components/searchbar/RgxSearchbar.tsx",
      "src/lib/components/searchbar/searchbar.component.css",
      "src/lib/components/filter/RgxFilter.tsx",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
    const page = read("demo/pages/ModelPage.tsx");
    expect(page).toContain("DecafList");
    expect(page).not.toContain("RgxList");
    expect(read("demo/models/ListOnlyModel.ts")).toContain(
      "ngx-decaf-list-item"
    );
    const legacyImports = [
      "src/lib/components/index.ts",
      "src/lib/components/register-defaults.ts",
      "tests/unit/components.spec.tsx",
      "tests/integration/fa1-empty-state-xss.spec.tsx",
      "tests/unit/components/theme-contract.spec.tsx",
    ];
    for (const file of legacyImports) {
      const source = read(file);
      for (const legacy of [
        "RgxList",
        "RgxListItem",
        "RgxTable",
        "RgxPagination",
        "RgxSearchbar",
        "RgxFilter",
      ]) {
        expect([file, legacy, source.includes(legacy)]).toEqual([
          file,
          legacy,
          false,
        ]);
      }
    }
    const layoutContract = read("tests/unit/components/layout-contract.spec.tsx");
    expect(layoutContract).toContain("src/lib/components/table/DecafTable.tsx");
    expect(layoutContract).not.toContain("src/lib/components/table/RgxTable.tsx");
  });

  it("does not export the removed Rgx icon and SVG directive", () => {
    const removed = ["RgxIcon", "RgxSvgDirective"];
    removed.forEach((name) => {
      expect((api as unknown as Record<string, unknown>)[name]).toBeUndefined();
    });
  });

  it("exports the for-angular helper parity functions", () => {
    [
      "getMenuIcon",
      "dateFromString",
      "isValidBase64",
      "stripHTML",
      "asLength",
      "getByPath",
      "isNumber",
      "itemMapper",
      "dataMapper",
      "cleanSpaces",
      "getLocaleContext",
      "getLocaleContextByKey",
    ].forEach((name) => {
      expect((api as unknown as Record<string, unknown>)[name]).toBeDefined();
    });
  });
});

describe(`engine parity (${target})`, () => {
  let api: Api;

  beforeAll(async () => {
    api = (await loadWorkspaceModule()) as unknown as Api;
  });

  it("exposes the session ram adapter flavour", () => {
    const adapter = new api.SessionRamAdapter({
      user: "test",
      dbName: "test-db",
    });
    expect(adapter).toBeInstanceOf(api.SessionRamAdapter);
    expect(api.SESSION_RAM_FLAVOUR).toBe("session");
  });

  it("returns no repository when the model is not registered", () => {
    expect(api.getModelAndRepository("UnregisteredModel")).toBeUndefined();
  });

  it("resolves the window-backed adapter flavour", () => {
    (window as unknown as Record<string, unknown>)["DB_ADAPTER_PROVIDER"] =
      "session";
    expect(api.getDbAdapterFlavour()).toBe("session");
  });

});
