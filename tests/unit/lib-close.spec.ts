/**
 * @module tests/unit/lib-close.spec
 * @description Closes row R16 `lib-close`: the nine legacy engine files and their symbols are
 * gone from `src/lib`, only the R18 dashboard/model-builder/structured-output legacy files
 * remain, the legacy silent register API and every caller are migrated to the strict engine
 * API, the 68 default components register with explicit kinds and idempotence, and the root
 * how-to plus the component skill describe the final surface.
 */
import fs from "node:fs";
import path from "node:path";
import { InternalError } from "@decaf-ts/db-decorators";
import { RgxComponentRegistry } from "../../src/lib/engine/ComponentRegistry";
import { RgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";
import { registerDefaultComponents } from "../../src/lib/components/register-defaults";

const ROOT = path.join(__dirname, "../..");

const LEGACY_ENGINE_FILES = [
  "src/lib/engine/RgxComponentDirective.ts",
  "src/lib/engine/RgxParentComponentDirective.ts",
  "src/lib/engine/RgxRenderableComponentDirective.ts",
  "src/lib/engine/RgxFormFieldDirective.ts",
  "src/lib/engine/RgxFormDirective.ts",
  "src/lib/engine/RgxPageDirective.ts",
  "src/lib/engine/RgxModelPageDirective.ts",
  "src/lib/engine/RgxEventHandler.ts",
  "src/lib/engine/DynamicModule.ts",
];

const LEGACY_PATTERNS = [
  "RgxEventEmitter",
  "DynamicModule",
  "RgxComponentDirective",
  "RgxParentComponentDirective",
  "RgxRenderableComponentDirective",
  "RgxFormFieldDirective",
  "RgxFormDirective",
  "RgxPageDirective",
  "RgxModelPageDirective",
  "RgxComponentRegistry.register(",
  "provideDynamicComponents",
  "DefaultFormReactiveOptions",
  "@Dynamic",
  "NgModule",
  "reflectComponentType",
  "@angular/",
];

const FIELD_TAGS = [
  "ngx-decaf-crud-field",
  "ngx-decaf-file-upload",
  "ngx-decaf-input",
  "ngx-decaf-password-field",
  "ngx-decaf-text-area",
  "ngx-decaf-pin",
  "ngx-decaf-checkbox",
  "ngx-decaf-radio",
  "ngx-decaf-range",
  "ngx-decaf-select",
  "ngx-decaf-multi-select",
  "ngx-decaf-multi-input",
  "ngx-decaf-date-picker",
  "ngx-decaf-time-picker",
  "ngx-decaf-file-input",
  "ngx-decaf-folder-input",
];

const UNREGISTERED_TAGS = [
  "ngx-decaf-image",
  "ngx-decaf-image-grid",
  "ngx-decaf-responsive-image",
  "ngx-decaf-two-column-image-grid",
  "ngx-decaf-three-column-image-grid",
  "ngx-decaf-dropdown",
  "ngx-decaf-dropdown-item",
  "ngx-decaf-tooltip",
  "ngx-decaf-visible-when",
];

const SOURCE_EXTENSIONS = [".ts", ".tsx"];

function relative(file: string): string {
  return path.relative(ROOT, file).split(path.sep).join("/");
}

function listFiles(directory: string, extensions: string[]): string[] {
  const files: string[] = [];
  const walk = (current: string): void => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (extensions.some((extension) => entry.name.endsWith(extension)))
        files.push(relative(full));
    }
  };
  walk(directory);
  return files.sort();
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

describe("R16 lib-close", () => {
  it("removes the seven legacy directive classes RgxEventEmitter and DynamicModule from src/lib", () => {
    for (const file of LEGACY_ENGINE_FILES) {
      expect([file, exists(file)]).toEqual([file, false]);
    }
    const sources = listFiles(path.join(ROOT, "src"), SOURCE_EXTENSIONS);
    expect(sources.length).toBeGreaterThan(0);
    for (const file of sources) {
      const source = read(file);
      for (const pattern of LEGACY_PATTERNS) {
        expect([file, pattern, source.includes(pattern)]).toEqual([
          file,
          pattern,
          false,
        ]);
      }
    }
    const engineBarrel = read("src/lib/engine/index.ts");
    for (const removed of [
      "RgxComponentDirective",
      "RgxParentComponentDirective",
      "RgxRenderableComponentDirective",
      "RgxFormFieldDirective",
      "RgxFormDirective",
      "RgxPageDirective",
      "RgxModelPageDirective",
      "RgxEventHandler",
      "DynamicModule",
    ]) {
      expect([removed, engineBarrel.includes(removed)]).toEqual([removed, false]);
    }
    for (const kept of [
      'from "@decaf-ts/ui-decorators"',
      'export * from "./routes.js"',
      'export * from "../guards/index.js"',
    ]) {
      expect([kept, engineBarrel.includes(kept)]).toEqual([kept, true]);
    }
    const common = read("src/lib/for-react-common.ts");
    expect(common).not.toContain("provideDynamicComponents");
    const constants = read("src/lib/engine/constants.ts");
    expect(constants).not.toContain("DefaultFormReactiveOptions");
    expect(constants).not.toContain("ICrudFormOptions");
    const hook = read("src/lib/hooks/useRgxForm.ts");
    expect(hook).toContain('getLogger("useRgxForm")');
    expect(hook).not.toContain("RgxFormDirective");
  });

  it("leaves only the R18 dashboard model-builder and structured-output legacy files under src/lib", () => {
    const files = listFiles(path.join(ROOT, "src/lib"), [".ts", ".tsx", ".css"]);
    expect(files.filter((file) => file.endsWith(".component.css"))).toEqual([
      "src/lib/components/dashboard/dashboard.component.css",
    ]);
    const legacyComponents = files.filter((file) =>
      /^src\/lib\/components\/.+\/Rgx[^/]*\.tsx$/.test(file)
    );
    expect(legacyComponents).toEqual([
      "src/lib/components/dashboard/RgxDashboard.tsx",
      "src/lib/components/model-builder/RgxModelBuilder.tsx",
    ]);
    const legacyShaped = files.filter(
      (file) =>
        file.endsWith(".component.css") ||
        /^src\/lib\/components\/.+\/Rgx[^/]*\.tsx$/.test(file) ||
        file === "src/lib/utils/structured-output.ts"
    );
    const allowed =
      /^(src\/lib\/components\/dashboard\/|src\/lib\/components\/model-builder\/RgxModelBuilder\.tsx$|src\/lib\/utils\/structured-output\.ts$)/;
    expect(legacyShaped.filter((file) => !allowed.test(file))).toEqual([]);
    for (const kept of [
      "src/lib/components/dashboard/dashboard.component.css",
      "src/lib/components/dashboard/dashboard.types.ts",
      "src/lib/components/dashboard/dashboard.utils.ts",
      "src/lib/components/dashboard/RgxDashboard.tsx",
      "src/lib/components/model-builder/RgxModelBuilder.tsx",
      "src/lib/utils/structured-output.ts",
    ]) {
      expect([kept, exists(kept)]).toEqual([kept, true]);
    }
  });

  it("removes the legacy register API and migrates every caller in src, tests and demo", () => {
    const registry = RgxComponentRegistry as unknown as Record<string, unknown>;
    expect(registry["register"]).toBeUndefined();
    expect(Object.getOwnPropertyNames(RgxComponentRegistry)).not.toContain(
      "register"
    );
    expect(read("src/lib/engine/ComponentRegistry.ts")).not.toContain(
      "static register<"
    );
    for (const directory of ["src", "tests", "demo"]) {
      for (const file of listFiles(path.join(ROOT, directory), SOURCE_EXTENSIONS)) {
        if (file === "tests/unit/lib-close.spec.ts") continue;
        expect([file, read(file).includes("RgxComponentRegistry.register(")]).toEqual([
          file,
          false,
        ]);
      }
    }
    for (const file of [
      "src/lib/components/modal/modal.helpers.ts",
      "src/lib/components/form-elements/pin/pin-modal.ts",
      "src/charts/register-charts.ts",
      "demo/models/ChartsPageModel.ts",
      "tests/unit/components/modal.spec.tsx",
      "tests/unit/components/offcanvas.spec.tsx",
    ]) {
      const source = read(file);
      expect([file, source.includes("RgxRenderingEngine.registerComponent(")]).toEqual([
        file,
        true,
      ]);
    }
    const modalHelpers = read("src/lib/components/modal/modal.helpers.ts");
    expect(modalHelpers).toContain('"ngx-decaf-modal-confirm"');
    expect(modalHelpers).toContain('kind: "display"');
    const pinModal = read("src/lib/components/form-elements/pin/pin-modal.ts");
    expect(pinModal).toContain('RgxRenderingEngine.registerComponent("ngx-decaf-pin", DecafPin, {');
    expect(pinModal).toContain('kind: "field"');
    const charts = read("src/charts/register-charts.ts");
    for (const tag of [
      "ngx-decaf-chart",
      "ngx-decaf-line-chart",
      "ngx-decaf-bar-chart",
      "ngx-decaf-pie-chart",
      "ngx-decaf-scatter-chart",
    ]) {
      expect([tag, charts.includes(`"${tag}"`)]).toEqual([tag, true]);
    }
    expect(charts).toContain('kind: "display"');
    const demo = read("demo/models/ChartsPageModel.ts");
    for (const tag of [
      "ngx-decaf-apex-bar-chart",
      "ngx-decaf-curve-editor",
      "app-chart-controls",
      "app-chart-family",
      "app-chart-curve-controls",
    ]) {
      expect([tag, demo.includes(tag)]).toEqual([tag, true]);
    }
    expect(demo).toContain("RgxRenderingEngine.registerComponent(");
    expect(demo).toContain('kind: "display"');
  });

  it("registers the default components with the strict engine API kinds and idempotence", () => {
    const source = read("src/lib/components/register-defaults.ts");
    expect(source).toContain(
      "DEFAULT_COMPONENTS: ReadonlyArray<[string, ComponentType<any>, RgxComponentKind]>"
    );
    expect(source).toContain(
      "RgxRenderingEngine.registerComponent(tag, component, { kind })"
    );
    expect(source).not.toContain("let registered");
    expect(source).not.toContain("RgxComponentRegistry.register(");
    expect(source).toMatch(/strict/i);
    expect(source).toMatch(/kind/i);
    expect(source).toMatch(/no-op|idempotent/i);

    RgxComponentRegistry.clear();
    registerDefaultComponents();
    const first = RgxRenderingEngine.components();
    expect(first).toHaveLength(72);
    const tags = first.map((entry) => entry.tag).sort();
    expect(new Set(tags).size).toBe(72);
    const fields = first
      .filter((entry) => entry.kind === "field")
      .map((entry) => entry.tag)
      .sort();
    expect(fields).toEqual([...FIELD_TAGS].sort());
    expect(first.filter((entry) => entry.kind === "display")).toHaveLength(56);
    for (const tag of UNREGISTERED_TAGS) {
      expect([tag, RgxComponentRegistry.get(tag)]).toEqual([tag, undefined]);
    }

    expect(() => registerDefaultComponents()).not.toThrow();
    expect(RgxRenderingEngine.components()).toEqual(first);

    RgxComponentRegistry.clear();
    registerDefaultComponents();
    expect(RgxRenderingEngine.components()).toEqual(first);

    const Conflict = () => null;
    RgxComponentRegistry.clear();
    try {
      RgxRenderingEngine.registerComponent("ngx-decaf-alert", Conflict, {
        kind: "display",
      });
      expect(() => registerDefaultComponents()).toThrow(InternalError);
      expect(RgxRenderingEngine.components("ngx-decaf-alert").component).toBe(
        Conflict
      );
    } finally {
      RgxComponentRegistry.clear();
      registerDefaultComponents();
    }
  });

  it("updates workdocs/5-HowToUse.md to the final root usage registration and peer requirements", () => {
    const doc = read("workdocs/5-HowToUse.md");
    for (const token of [
      "npm install @decaf-ts/for-react react react-dom @ionic/react @ionic/react-router react-router react-router-dom",
      "setupIonicReact()",
      "registerDefaultComponents()",
      "RgxI18nProvider",
      "DecafRenderer",
      "RgxRenderingEngine.registerComponent(tag, component, { kind })",
      ">= 19",
      "@ionic/react",
      "@ionic/react-router",
      "react-router",
      "react-router-dom",
      "68 built-in tags",
      "16 `field`",
      "52 `display`",
      "Registering the same component again is idempotent",
      "registerBarcodeComponents",
      "registerMathComponents",
      "registerCronComponents",
      "registerCalendarComponents",
      "registerKanbanComponents",
      "registerScrumComponents",
      "registerStoryboardComponents",
      "DecafBarcode",
      "DecafMathInput",
      "DecafCronBuilder",
      "DecafCronSelectorField",
      "DecafCalendar",
      "DecafKanbanBoard",
      "DecafKanbanCard",
      "DecafKanbanColumn",
      "DecafScrumSprintBoard",
      "DecafScrumBacklog",
      "DecafSprintSelector",
      "DecafStoryboardTutorial",
    ]) {
      expect([token, doc.includes(token)]).toEqual([token, true]);
    }
    for (const forbidden of [
      "getRgxRenderingEngine().render",
      ">= 18",
      "RgxComponentRegistry",
      "<Barcode>",
      "<MathInput>",
      "<CronSelector>",
      "<CronBuilder>",
      "<CronSelectorField>",
      "<Calendar>",
      "<KanbanBoard>",
      "<SprintBoard>",
      "<Backlog>",
      "<SprintSelector>",
      "<StoryboardTutorial>",
    ]) {
      expect([forbidden, doc.includes(forbidden)]).toEqual([forbidden, false]);
    }
  });

  it("updates the decaf-react-component skill to the final registration contract", () => {
    const skill = read("workdocs/ai/skills/decaf-react-component/SKILL.md");
    for (const token of [
      "register-defaults.ts",
      "RgxRenderingEngine.registerComponent(tag, component, { kind })",
      "kind: 'field' | 'display'",
      "register<Entry>Components()",
    ]) {
      expect([token, skill.includes(token)]).toEqual([token, true]);
    }
    expect(skill).not.toContain("RgxComponentRegistry");
  });
});
