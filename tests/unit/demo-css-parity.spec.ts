/**
 * @module tests/unit/demo-css-parity.spec
 * @description Regression guard for the demo CSS parity root cause (REPORT-css-scrum): the
 * demo-only stylesheet must not reference undefined `--dcf-*` theme tokens (whose light-only
 * fallbacks broke dark mode on the scrum toolbar), must not carry legacy page styles for routes
 * that already render through the Angular-style model routes, and the scrum, kanban and
 * storyboard routes must stay model-driven routes instead of hand-written pages.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(__dirname, "../..");

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

const DEMO_ROUTES = [
  {
    route: "features/scrum",
    model: "demo/models/ScrumPageModel.ts",
    handler: "demo/handlers/ScrumHandler.ts",
    legacyPage: "demo/pages/ScrumPage.tsx",
    legacyCss: [".scrum-page"],
    tag: "ngx-decaf-scrum-backlog",
  },
  {
    route: "features/kanban",
    model: "demo/models/KanbanPageModel.ts",
    handler: "demo/handlers/KanbanHandler.ts",
    legacyPage: "demo/pages/KanbanPage.tsx",
    legacyCss: [".kanban-page"],
    tag: "ngx-decaf-kanban-board",
  },
  {
    route: "features/storyboard",
    model: "demo/models/StoryboardPageModel.ts",
    handler: "demo/handlers/StoryboardHandler.ts",
    legacyPage: "demo/pages/StoryboardPage.tsx",
    legacyCss: [".storyboard-page", ".dcf-storyboard-tutorial"],
    tag: "ngx-decaf-storyboard-tutorial",
  },
] as const;

describe("demo CSS parity guard", () => {
  it("references only theme tokens that are defined in the shared theme sources", () => {
    const styles = read("demo/styles.css");
    const used = new Set(
      Array.from(styles.matchAll(/var\(\s*(--dcf-[a-z0-9-]+)/g), (match) => match[1])
    );
    const defined = new Set<string>();
    for (const source of [
      "src/assets/theme/variables.scss",
      "src/tailwind.theme.css",
      "src/assets/theme/overrides/react.scss",
    ]) {
      for (const match of read(source).matchAll(/(--dcf-[a-z0-9-]+)\s*:/g)) {
        defined.add(match[1]);
      }
    }
    const undefinedTokens = [...used].filter((token) => !defined.has(token)).sort();
    expect(undefinedTokens).toEqual([]);
    expect(styles).not.toMatch(/var\(\s*--dcf-[a-z0-9-]+\s*,\s*#[0-9a-fA-F]{3,8}\s*\)/);
  });

  it("carries no legacy page styles for routes already ported to model routes", () => {
    const styles = read("demo/styles.css");
    for (const selector of [
      ".scrum-page",
      ".kanban-page",
      ".storyboard-page",
      ".code-editor-page",
      ".barcode-page",
      ".math-page",
      ".cron-page",
      ".calendar-page",
      ".charts-page",
      ".dcf-storyboard-tutorial",
      ".dcf-model-builder",
      ".dcf-list-item",
      ".app-page",
      ".app-json",
      "--app-bg",
      "--app-surface",
    ]) {
      expect([selector, styles.includes(selector)]).toEqual([selector, false]);
    }
  });

  it("declares scrum, kanban and storyboard as Angular-style model routes", () => {
    const routes = read("demo/AppRoutes.ts");
    const main = read("demo/main.tsx");
    for (const entry of DEMO_ROUTES) {
      expect([entry.model, exists(entry.model)]).toEqual([entry.model, true]);
      expect([entry.handler, exists(entry.handler)]).toEqual([entry.handler, true]);
      expect([entry.legacyPage, exists(entry.legacyPage)]).toEqual([
        entry.legacyPage,
        false,
      ]);
      const pathIndex = routes.indexOf(`path: "${entry.route}"`);
      const start = routes.lastIndexOf("@uipage(", pathIndex);
      const end = routes.indexOf("\n  })", pathIndex);
      const block =
        pathIndex < 0 || start < 0 || end < 0
          ? ""
          : routes.slice(start, end + 5);
      expect(block).not.toBe("");
      expect(block).toContain("model:");
      expect(block).toContain("isCrud: false");
      expect(block).not.toContain("loadComponent");
      expect(block).not.toContain(entry.legacyPage);
      expect(read(entry.model)).toContain(entry.tag);
    }
    for (const registration of [
      "registerScrumComponents()",
      "registerKanbanComponents()",
      "registerStoryboardComponents()",
      'registerComponent("app-storyboard-demo"',
    ]) {
      expect([registration, main.includes(registration)]).toEqual([
        registration,
        true,
      ]);
    }
  });
});

describe("round two demo route parity guard", () => {
  it("ports the remaining React-only pages to the Angular route structure", () => {
    const routes = read("demo/AppRoutes.ts");
    const main = read("demo/main.tsx");
    const modelPage = read("demo/pages/ModelPage.tsx");
    for (const removed of [
      "demo/pages/CrudPage.tsx",
      "demo/pages/FieldsetPage.tsx",
      "demo/pages/ListModelPage.tsx",
      "demo/pages/ComponentsPage.tsx",
      "demo/pages/ModelBuilderPage.tsx",
      "demo/pages/DashboardPage.tsx",
      "demo/forms/FieldsetForm.ts",
      "demo/models/AIVendorModel.ts",
    ]) {
      expect([removed, exists(removed)]).toEqual([removed, false]);
    }
    for (const [routePath, modelPath] of [
      ["demos/fieldset", "demo/models/FieldSetModel.ts"],
      ["demos/listOnly", "demo/models/ListOnlyModel.ts"],
      ["builders/model", "demo/models/ModelBuilderPageModel.ts"],
    ]) {
      expect([modelPath, exists(modelPath)]).toEqual([modelPath, true]);
      const pathIndex = routes.indexOf(`path: "${routePath}"`);
      const start = routes.lastIndexOf("@uipage(", pathIndex);
      const end = routes.indexOf("\n  })", pathIndex);
      const block = pathIndex < 0 || start < 0 || end < 0 ? "" : routes.slice(start, end + 5);
      expect([routePath, block]).not.toEqual([routePath, ""]);
      expect([routePath, block.includes("model:")]).toEqual([routePath, true]);
    }
    for (const routePath of [
      "model/:modelName",
      "model/:modelName/:operation",
      "model/:modelName/:operation/:modelId",
    ]) {
      expect([routePath, routes.includes(`path: "${routePath}"`)]).toEqual([
        routePath,
        true,
      ]);
      expect([routePath, routes.includes('import("./pages/ModelPage")')]).toEqual([
        routePath,
        true,
      ]);
    }
    const legacyPaths = [
      'path: "crud"',
      'path: "fieldset"',
      'path: "list-model"',
      'path: "model-builder"',
      'path: "components"',
      'path: "model",',
    ];
    for (const legacyPath of legacyPaths) {
      expect([legacyPath, routes.includes(legacyPath)]).toEqual([legacyPath, false]);
    }
    expect(modelPage).toContain("DecafList");
    expect(modelPage).toContain("DecafRenderer");
    expect(modelPage).toContain("useRgxModel");
    expect(exists("demo/handlers/LoginHandler.ts")).toBe(true);
    expect(read("demo/pages/LoginPage.tsx")).toContain("handleLogin");
    expect(exists("demo/ram/seed.ts")).toBe(true);
    for (const required of [
      "provideDecafDbAdapter",
      "SessionRamAdapter",
      "seedRamData",
    ]) {
      expect([required, main.includes(required)]).toEqual([required, true]);
    }
    const styles = read("demo/styles.css");
    for (const kept of [
      ".dcf-model-page",
      ".dcf-model-content",
      ".dcf-login-page",
      ".dcf-ascii-grid",
    ]) {
      expect([kept, styles.includes(kept)]).toEqual([kept, true]);
    }
  });
});
