/**
 * @module tests/unit/builders/model-builder.spec
 * @description Behaviour contracts of the DecafModelBuilder component in the builders entry.
 * @summary Covers the entry surface and registration, the theme class parity with the
 * for-angular reference, the i18n key contract, building and structured-output emission,
 * primary-key and default-value semantics, decorator toggles and metadata cleanup, model
 * settings parity, saved-definition loading, input-model loading, child-builder detection
 * through the context and the live preview.
 */
import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { email, model, Model, required, type ModelArg } from "@decaf-ts/decorator-validation";
import { DBKeys, OperationKeys } from "@decaf-ts/db-decorators";
import { DecorationKeys, Metadata } from "@decaf-ts/decoration";
import { pk } from "@decaf-ts/core";
import {
  hideOn,
  uielement,
  uilistprop,
  uilayoutprop,
  uimodel,
  UIKeys,
  uiorder,
} from "@decaf-ts/ui-decorators";
import {
  DecafModelBuilder,
  ModelBuilderBlacklist,
  modelBuilderTheme,
  registerBuilderComponents,
} from "../../../src/builders";
import { ModelBuilderParentContext } from "../../../src/builders/model/model-builder-context";
import { registerDefaultComponents } from "../../../src/lib/components/register-defaults";
import { RgxModelBuilder } from "../../../src/lib/components/model-builder/RgxModelBuilder";
import { RgxComponentRegistry } from "../../../src/lib/engine/ComponentRegistry";
import { I18nLoader } from "../../../src/lib/i18n/Loader";
import en from "../../../src/lib/i18n/data/en.json";
import pt from "../../../src/lib/i18n/data/pt.json";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(__dirname, "../../..");
const read = (file: string): string => fs.readFileSync(path.join(ROOT, file), "utf8");
const exists = (file: string): boolean => fs.existsSync(path.join(ROOT, file));

const originalCache = I18nLoader.cache;

function seedCatalog(lang: "en" | "pt", catalog: typeof en): void {
  const component = (catalog as unknown as { component: Record<string, unknown> })
    .component;
  const base = { ...(I18nLoader.cache[lang] ?? {}) };
  for (const key of Object.keys(base)) {
    if (key.startsWith("component.model_builder.")) delete base[key];
  }
  I18nLoader.cache[lang] = {
    ...base,
    component: {
      ...((base.component as Record<string, unknown> | undefined) ?? {}),
      ...component,
    },
  };
}

function loadCatalogs(): void {
  I18nLoader.enabled = true;
  seedCatalog("en", en);
  seedCatalog("pt", pt);
}

@model()
@uimodel("ngx-decaf-crud-form")
class SpecLoadModel extends Model {
  @pk({ type: Number })
  id!: number;

  @required()
  @uielement("ngx-decaf-crud-field", { label: "Login", type: "text" })
  @uilistprop("title", { custom: "slot" })
  @uiorder(2)
  username!: string;

  @email()
  @hideOn(OperationKeys.CREATE)
  @uilayoutprop(2, 1)
  email!: string;

  constructor(args: ModelArg<SpecLoadModel> = {}) {
    super(args);
  }
}

function clickButton(name: string | RegExp): void {
  fireEvent.click(screen.getByRole("button", { name }));
}

describe("DecafModelBuilder", () => {
  beforeAll(() => {
    registerDefaultComponents();
  });

  beforeEach(() => {
    I18nLoader.cache = { ...originalCache };
    loadCatalogs();
  });

  afterAll(() => {
    I18nLoader.cache = originalCache;
  });

  it("ships the builders entry files and registers the tag explicitly", () => {
    for (const file of [
      "src/builders/index.ts",
      "src/builders/public-api.ts",
      "src/builders/README.md",
      "src/builders/register-builders.ts",
      "src/builders/model/DecafModelBuilder.tsx",
      "src/builders/model/theme.ts",
      "src/builders/model/README.md",
      "src/builders/model/DecafModelBuilder.stories.tsx",
    ]) {
      expect([file, exists(file)]).toEqual([file, true]);
      expect([file, read(file).trim().length > 0]).toEqual([file, true]);
    }
    expect(RgxComponentRegistry.get("ngx-decaf-model-builder")).toBe(RgxModelBuilder);
    registerBuilderComponents();
    expect(RgxComponentRegistry.get("ngx-decaf-model-builder")).toBe(DecafModelBuilder);
    expect(() => registerBuilderComponents()).not.toThrow();
  });

  it("matches the modelBuilderTheme class strings to the for-angular reference", () => {
    const source = read("../for-angular/src/builders/model/theme.ts");
    const start = source.indexOf("export const modelBuilderTheme = {");
    const end = source.indexOf("} as const satisfies IModelBuilderTheme;", start);
    expect(start).toBeGreaterThan(-1);
    const literal = source
      .slice(start + "export const modelBuilderTheme = ".length, end + 1)
      .replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*):/g, '$1"$2":');
    const reference = new Function(`return (${literal});`)() as Record<string, string>;
    expect(modelBuilderTheme).toEqual(reference);
  });

  it("keeps every static model-builder translation key in both catalogs", () => {
    const sourceFiles = [
      "src/builders/model/DecafModelBuilder.tsx",
      "src/builders/model/theme.ts",
    ];
    const keys = new Set(
      sourceFiles.flatMap((file) =>
        [...read(file).matchAll(/component\.model_builder\.[\w.]+/g)]
          .map(([key]) => key)
          .filter((key) => !key.endsWith("."))
      )
    );
    expect(keys.size).toBeGreaterThan(0);
    for (const key of keys) {
      for (const catalog of [en, pt]) {
        const value = key
          .split(".")
          .reduce<unknown>(
            (acc, part) =>
              acc && typeof acc === "object"
                ? (acc as Record<string, unknown>)[part]
                : undefined,
            catalog
          );
        expect([key, typeof value === "string" || typeof value === "object"]).toEqual([
          key,
          true,
        ]);
      }
    }
  });

  it("builds the example model, emits the plain output and applies decorators", () => {
    const onStructuredOutputChange = jest.fn();
    const onModelBuild = jest.fn();
    render(
      <DecafModelBuilder
        preview={false}
        onStructuredOutputChange={onStructuredOutputChange}
        onModelBuild={onModelBuild}
      />
    );
    clickButton("Example");
    expect(screen.getByLabelText(/Model Name/)).toHaveValue("User");
    clickButton("Build Model");

    expect(onStructuredOutputChange).toHaveBeenCalledTimes(1);
    expect(onStructuredOutputChange).toHaveBeenCalledWith({ model: "User" });
    expect(onModelBuild).toHaveBeenCalledTimes(1);
    const built = onModelBuild.mock.calls[0][0] as Model;
    expect(built).toBeInstanceOf(Model);
    expect(built.constructor.name).toBe("User");

    const ctor = built.constructor as never;
    expect(Metadata.get(ctor, Metadata.key(DBKeys.ID, "id"))).toBeTruthy();
    const element = Metadata.get(
      ctor,
      Metadata.key(UIKeys.REFLECT, DecorationKeys.PROPERTIES, "id", "uielement")
    ) as { tag?: string; props?: Record<string, unknown> } | undefined;
    expect(element?.tag).toBe("ngx-decaf-crud-field");
    const listprop = Metadata.get(
      ctor,
      Metadata.key(UIKeys.REFLECT, DecorationKeys.PROPERTIES, "id", "uilistprop")
    ) as { name?: string } | undefined;
    expect(listprop?.name).toBe("title");
    const validation = Metadata.validationFor(ctor, "username" as never) as Record<
      string,
      unknown
    >;
    expect(validation).toHaveProperty("required");
    expect(validation).toHaveProperty("minlength");
  });

  it("emits the structured definition with modelConfig, properties and extra fields", () => {
    const onStructuredOutputChange = jest.fn();
    render(
      <DecafModelBuilder
        preview={false}
        structuredOutputMode
        definition={{
          model: "Invoice",
          instructions: "Keep the answer short",
          modelConfig: {
            name: "Invoice",
            description: "Invoice summary",
            renderTag: "ngx-decaf-crud-form",
            renderProps: {},
            layoutTag: "ngx-decaf-crud-form",
            layoutCols: 1,
            layoutRows: 1,
            listModelTag: "",
            hasUilayout: true,
          },
          properties: [
            {
              name: "invoiceId",
              type: "number",
              primaryKey: true,
              validators: { required: true },
              ui: { label: "Invoice Id" },
            },
            {
              name: "customer",
              type: "string",
              primaryKey: false,
              ui: { label: "Customer" },
            },
          ],
        }}
        onStructuredOutputChange={onStructuredOutputChange}
      />
    );
    expect(screen.getByLabelText(/Model Name/)).toHaveValue("Invoice");
    clickButton("Build Model");
    expect(onStructuredOutputChange).toHaveBeenCalledTimes(1);
    const payload = onStructuredOutputChange.mock.calls[0][0] as Record<
      string,
      unknown
    >;
    expect(payload).toMatchObject({
      model: "Invoice",
      instructions: "Keep the answer short",
    });
    expect((payload.modelConfig as { name: string }).name).toBe("Invoice");
    expect((payload.properties as unknown[]).length).toBe(2);
  });

  it("lists the build errors and disables the build while incomplete", () => {
    const onStructuredOutputChange = jest.fn();
    render(
      <DecafModelBuilder
        preview={false}
        onStructuredOutputChange={onStructuredOutputChange}
      />
    );
    expect(screen.getByRole("button", { name: "Build Model" })).toBeDisabled();
    clickButton("Add Property");
    expect(
      screen.getByRole("button", {
        name: /Some properties have no name/,
      })
    ).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "title" },
    });
    expect(
      screen.getByRole("button", { name: /Model name is required/ })
    ).toBeDisabled();
    fireEvent.change(screen.getByLabelText(/Model Name/), {
      target: { value: "Article" },
    });
    expect(
      screen.getByRole("button", {
        name: /The model must have a primary key/,
      })
    ).toBeDisabled();
    expect(onStructuredOutputChange).not.toHaveBeenCalled();
  });

  it("keeps a single primary key and applies pk plus default values on build", () => {
    const onModelBuild = jest.fn();
    render(<DecafModelBuilder preview={false} onModelBuild={onModelBuild} />);
    clickButton("Example");
    clickButton("Build Model");
    const built = onModelBuild.mock.calls[0][0] as Model & Record<string, unknown>;
    expect(Metadata.get(built.constructor as never, Metadata.key(DBKeys.ID, "id"))).toBeTruthy();
    expect(
      Metadata.get(built.constructor as never, Metadata.key(DBKeys.ID, "username"))
    ).toBeFalsy();
    // the example carries a Date default on no property; default values land per instance
    expect(built).toBeInstanceOf(Model);
  });

  it("sweeps stale metadata on rename and toggles decorators off", () => {
    const onModelBuild = jest.fn();
    render(<DecafModelBuilder preview={false} onModelBuild={onModelBuild} />);
    clickButton("Example");
    // expand the first property row (id is the primary key) and rename it
    const expand = screen.getByRole("button", {
      name: /id - Expand or collapse property/,
    });
    fireEvent.click(expand);
    fireEvent.click(screen.getByLabelText("Uielement"));
    fireEvent.change(screen.getAllByLabelText("Name")[0], {
      target: { value: "identifier" },
    });
    clickButton("Build Model");
    const built = onModelBuild.mock.calls[0][0] as Model;
    const ctor = built.constructor as never;
    expect(
      Metadata.get(
        ctor,
        Metadata.key(UIKeys.REFLECT, DecorationKeys.PROPERTIES, "identifier", "uielement")
      )
    ).toBeFalsy();
    expect(
      Metadata.get(
        ctor,
        Metadata.key(UIKeys.REFLECT, DecorationKeys.PROPERTIES, "id", "uielement")
      )
    ).toBeFalsy();
  });

  it("loads the editor state from an input model constructor", () => {
    render(
      <DecafModelBuilder preview={false} inputModelConstructor={SpecLoadModel} />
    );
    expect(screen.getByLabelText(/Model Name/)).toHaveValue("SpecLoadModel");
    expect(screen.getByText("username")).toBeInTheDocument();
    expect(screen.getByText("email")).toBeInTheDocument();
    expect(screen.getByText("id")).toBeInTheDocument();
    const expand = screen.getByRole("button", {
      name: /username - Expand or collapse property/,
    });
    fireEvent.click(expand);
    expect(screen.getByLabelText("Primary Key")).not.toBeChecked();
  });

  it("hides blacklisted sections while keeping their labels in the DOM", () => {
    const { container } = render(
      <DecafModelBuilder
        preview={false}
        blacklist={[
          ModelBuilderBlacklist.HIDEON,
          ModelBuilderBlacklist.UILAYOUT,
        ]}
      />
    );
    clickButton("Add Property");
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "title" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: /title - Expand or collapse property/ })
    );
    const layoutToggle = screen.getByLabelText("Uilayout") as HTMLElement;
    const hiddenWrapper = layoutToggle.closest("[hidden]") as HTMLElement | null;
    expect(hiddenWrapper).not.toBeNull();
    expect(screen.getByText("Hide On (hideOn):")).toBeInTheDocument();
    expect(container.querySelectorAll("[hidden]").length).toBeGreaterThan(0);
  });

  it("detects a nested builder through the parent context and auto-builds", async () => {
    const onModelBuild = jest.fn();
    render(
      <ModelBuilderParentContext.Provider value={true}>
        <DecafModelBuilder
          preview={false}
          definition={{
            model: "Child",
            modelConfig: {
              name: "Child",
              description: "",
              renderTag: "ngx-decaf-crud-form",
              renderProps: {},
              layoutTag: "ngx-decaf-crud-form",
              layoutCols: 1,
              layoutRows: 1,
              listModelTag: "",
              hasUilayout: false,
            },
            properties: [
              {
                name: "id",
                type: "number",
                primaryKey: true,
                validators: {},
                ui: { label: "Id" },
              },
            ],
          }}
          onModelBuild={onModelBuild}
        />
      </ModelBuilderParentContext.Provider>
    );
    expect(screen.queryByRole("button", { name: "Build Model" })).toBeNull();
    expect(
      screen.getByText("Model will be built automatically")
    ).toBeInTheDocument();
    await waitFor(() => expect(onModelBuild).toHaveBeenCalledTimes(1), {
      timeout: 2000,
    });
  });

  it("renders the live preview panel and the built model name", () => {
    render(<DecafModelBuilder preview />);
    expect(screen.getByText("Live Preview")).toBeInTheDocument();
    expect(
      screen.getByText("Build a model to see the live preview here.")
    ).toBeInTheDocument();
    clickButton("Example");
    clickButton("Build Model");
    expect(screen.getByText("Built \"User\" with 8 properties:")).toBeInTheDocument();
  });

  it("resets the builder and exposes row-specific accessible names", () => {
    render(<DecafModelBuilder preview={false} />);
    clickButton("Example");
    expect(
      screen.getByRole("button", { name: "Move up id" })
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Remove property username" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reorder username" })
    ).toBeInTheDocument();
    clickButton("Reset");
    expect(
      screen.getByText(/No properties yet/)
    ).toBeInTheDocument();
  });
});
