import { getWorkspaceTarget, loadWorkspaceModule } from "../workspace-target";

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
      "DecafButton",
      "DecafCard",
      "DecafCardDescription",
      "DecafCardMeta",
      "DecafCardSubtitle",
      "DecafCardTitle",
      "DecafCol",
      "DecafContainer",
      "DecafCheckbox",
      "DecafDatePicker",
      "DecafEmptyState",
      "DecafFileInput",
      "DecafFolderInput",
      "DecafFieldError",
      "DecafInputField",
      "DecafLabel",
      "DecafMultiInput",
      "DecafMultiSelect",
      "DecafPasswordField",
      "DecafPin",
      "DecafRadio",
      "DecafRenderer",
      "DecafRange",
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
      "RgxComponentRenderer",
      "RgxCrudField",
      "RgxCrudForm",
      "RgxDashboard",
      "RgxFieldset",
      "RgxFileUpload",
      "RgxFilter",
      "RgxList",
      "RgxListItem",
      "RgxModelBuilder",
      "RgxModelRenderer",
      "RgxPagination",
      "RgxSearchbar",
      "RgxSteppedForm",
      "RgxTable",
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
      "SELECT_SEARCH_THRESHOLD",
      "FOLDER_INPUT_ICON_SIZE",
    ].forEach((name) => {
      expect((api as unknown as Record<string, unknown>)[name]).toBeDefined();
    });
    ["RgxInput", "RgxLabel", "RgxFieldError"].forEach((name) => {
      expect((api as unknown as Record<string, unknown>)[name]).toBeUndefined();
    });
    [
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

  it("exports engine, services, pipes, and utils", () => {
    const surface = [
      "RgxRenderingEngine",
      "RgxFormService",
      "RgxComponentRegistry",
      "RgxComponentDirective",
      "RgxFormDirective",
      "RgxParentComponentDirective",
      "RgxRenderableComponentDirective",
      "RgxFormFieldDirective",
      "RgxPageDirective",
      "RgxModelPageDirective",
      "ValidatorFactory",
      "RgxEventEmitter",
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
      "useRgxOverlayPanel",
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
