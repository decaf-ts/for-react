/**
 * @module tests/unit/agent-removal.spec
 * @description Guard for the R17 agent-removal row: proves the removed `src/agent` files,
 * package exports, bundle-styles wiring, demo route/menu/CSS, agent test suites, four
 * agent-only dependency declarations and agent docs sections, while preserving the
 * `agent.terminal` i18n carrier, terminal entry and the other package entries.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.join(__dirname, "../..");
const GUARD = "tests/unit/agent-removal.spec.ts";

const AGENT_FILES = [
  "src/agent/agent.css",
  "src/agent/components/agent-chat/AgentChat.tsx",
  "src/agent/components/chat-agent-step/ChatAgentStep.tsx",
  "src/agent/components/chat-approval/ChatApproval.tsx",
  "src/agent/components/chat-artifact/ChatArtifact.tsx",
  "src/agent/components/chat-artifact-console/ChatArtifactConsole.tsx",
  "src/agent/components/chat-artifact-diff/ChatArtifactDiff.tsx",
  "src/agent/components/chat-artifact-document/ChatArtifactDocument.tsx",
  "src/agent/components/chat-artifact-editor/ChatArtifactEditor.tsx",
  "src/agent/components/chat-artifact-skeleton/ChatArtifactSkeleton.tsx",
  "src/agent/components/chat-artifact-toolbar/ChatArtifactToolbar.tsx",
  "src/agent/components/chat-artifact-version-footer/ChatArtifactVersionFooter.tsx",
  "src/agent/components/chat-attachment-input/ChatAttachmentInput.tsx",
  "src/agent/components/chat-attachment-part/ChatAttachmentPart.tsx",
  "src/agent/components/chat-attachment-preview/ChatAttachmentPreview.tsx",
  "src/agent/components/chat-code-block/ChatCodeBlock.tsx",
  "src/agent/components/chat-composer/ChatComposer.tsx",
  "src/agent/components/chat-conversation/ChatConversation.tsx",
  "src/agent/components/chat-greeting/ChatGreeting.tsx",
  "src/agent/components/chat-header/ChatHeader.tsx",
  "src/agent/components/chat-history/ChatHistory.tsx",
  "src/agent/components/chat-history-item/ChatHistoryItem.tsx",
  "src/agent/components/chat-icon/ChatIcon.tsx",
  "src/agent/components/chat-knowledge-base-selector/ChatKnowledgeBaseSelector.tsx",
  "src/agent/components/chat-message-actions/ChatMessageActions.tsx",
  "src/agent/components/chat-message/ChatMessage.tsx",
  "src/agent/components/chat-message-editor/ChatMessageEditor.tsx",
  "src/agent/components/chat-model-selector/ChatModelSelector.tsx",
  "src/agent/components/chat-nested-agent/ChatNestedAgent.tsx",
  "src/agent/components/chat-notification/ChatNotification.tsx",
  "src/agent/components/chat-progress/ChatProgress.tsx",
  "src/agent/components/chat-reasoning/ChatReasoning.tsx",
  "src/agent/components/chat-slash-commands/ChatSlashCommands.tsx",
  "src/agent/components/chat-structured-object/ChatStructuredObject.tsx",
  "src/agent/components/chat-suggested-actions/ChatSuggestedActions.tsx",
  "src/agent/components/chat-suggestion-dialog/ChatSuggestionDialog.tsx",
  "src/agent/components/chat-telemetry/ChatTelemetry.tsx",
  "src/agent/components/chat-thinking-message/ChatThinkingMessage.tsx",
  "src/agent/components/chat-tool/ChatTool.tsx",
  "src/agent/components/chat-tool-orders/ChatToolOrders.tsx",
  "src/agent/components/chat-tool-tracker/ChatToolTracker.tsx",
  "src/agent/components/chat-tool-weather/ChatToolWeather.tsx",
  "src/agent/components/chat-visibility-selector/ChatVisibilitySelector.tsx",
  "src/agent/components/chat-workflow-status/ChatWorkflowStatus.tsx",
  "src/agent/components/dsw-composer-shell/DswComposerShell.tsx",
  "src/agent/components/dsw-session-header/DswSessionHeader.tsx",
  "src/agent/components/dsw-settings-drawer/DswSettingsDrawer.tsx",
  "src/agent/components/dsw-sidebar/DswSidebar.tsx",
  "src/agent/components/index.ts",
  "src/agent/i18n/agentTranslate.ts",
  "src/agent/index.ts",
  "src/agent/models/AgentChatComposerModel.ts",
  "src/agent/models/AgentChatMessageModel.ts",
  "src/agent/models/index.ts",
  "src/agent/public-api.ts",
  "src/agent/react/AgentChatProvider.tsx",
  "src/agent/react/agentChatStore.ts",
  "src/agent/react/index.ts",
  "src/agent/react/useAgentChat.ts",
  "src/agent/README.md",
  "src/agent/services/AgentChatFakeTransport.ts",
  "src/agent/services/AgentChatLegacyChatTransportAdapter.ts",
  "src/agent/services/agentEnvelopeChunks.ts",
  "src/agent/services/agentEnvelopeFold.ts",
  "src/agent/services/agentTranscriptMarkdown.ts",
  "src/agent/services/GraphRunAgentChatTransport.ts",
  "src/agent/services/index.ts",
  "src/agent/services/InMemoryAgentChatHistorySource.ts",
  "src/agent/services/InMemoryAgentKnowledgeBaseSource.ts",
  "src/agent/types.ts",
  "src/agent/utils/agentMediaUrl.ts",
];

const AGENT_COMPONENT_FOLDERS = [
  "agent-chat",
  "chat-agent-step",
  "chat-approval",
  "chat-artifact",
  "chat-artifact-console",
  "chat-artifact-diff",
  "chat-artifact-document",
  "chat-artifact-editor",
  "chat-artifact-skeleton",
  "chat-artifact-toolbar",
  "chat-artifact-version-footer",
  "chat-attachment-input",
  "chat-attachment-part",
  "chat-attachment-preview",
  "chat-code-block",
  "chat-composer",
  "chat-conversation",
  "chat-greeting",
  "chat-header",
  "chat-history",
  "chat-history-item",
  "chat-icon",
  "chat-knowledge-base-selector",
  "chat-message",
  "chat-message-actions",
  "chat-message-editor",
  "chat-model-selector",
  "chat-nested-agent",
  "chat-notification",
  "chat-progress",
  "chat-reasoning",
  "chat-slash-commands",
  "chat-structured-object",
  "chat-suggested-actions",
  "chat-suggestion-dialog",
  "chat-telemetry",
  "chat-thinking-message",
  "chat-tool",
  "chat-tool-orders",
  "chat-tool-tracker",
  "chat-tool-weather",
  "chat-visibility-selector",
  "chat-workflow-status",
  "dsw-composer-shell",
  "dsw-session-header",
  "dsw-settings-drawer",
  "dsw-sidebar",
];

const AGENT_TEST_FILES = [
  "tests/integration/agent/agent-chat.spec.tsx",
  "tests/integration/agent/agent-exports.spec.ts",
  "tests/integration/agent/agent-packaging.spec.ts",
  "tests/integration/agent/ai-sdk-mock.ts",
  "tests/integration/agent/chat-agent-workflow.spec.tsx",
  "tests/integration/agent/chat-approval.spec.tsx",
  "tests/integration/agent/chat-artifact-panels.spec.tsx",
  "tests/integration/agent/chat-artifacts.spec.tsx",
  "tests/integration/agent/chat-greeting-url-allowlist.spec.tsx",
  "tests/integration/agent/chat-history-knowledge.spec.tsx",
  "tests/integration/agent/chat-telemetry-structured.spec.tsx",
  "tests/integration/agent/chat-tool.spec.tsx",
  "tests/integration/agent/pure-envelope-chunks.spec.ts",
  "tests/integration/agent/pure-envelope-fold.spec.ts",
  "tests/integration/agent/pure-fake-transport.spec.ts",
  "tests/integration/agent/pure-graph-transport.spec.ts",
  "tests/integration/agent/pure-helpers.ts",
  "tests/integration/agent/pure-i18n-parity.spec.ts",
  "tests/integration/agent/pure-legacy-adapter.spec.ts",
  "tests/integration/agent/pure-sources-store-models.spec.ts",
  "tests/integration/agent/pure-transcript-media-translate.spec.ts",
  "tests/integration/agent/rtl-agent-chat-actions.spec.tsx",
  "tests/integration/agent/rtl-chat-chrome.spec.tsx",
  "tests/integration/agent/rtl-chat-composer.spec.tsx",
  "tests/integration/agent/rtl-chat-message.spec.tsx",
  "tests/integration/agent/rtl-chat-selectors.spec.tsx",
  "tests/integration/agent/rtl-dsw.spec.tsx",
  "tests/integration/agent/rtl-hooks-projections.spec.tsx",
  "tests/integration/agent/test-utils.tsx",
  "tests/integration/agent/xyflow-mock.ts",
  "tests/playwright/agent-demo.spec.ts",
  "tests/playwright/agent-a11y.spec.ts",
];

const SKIPPED_DIRS = new Set([
  "node_modules",
  ".git",
  "lib",
  "dist",
  "dist-demo",
  ".codegraph",
]);

function exists(relativePath: string): boolean {
  return fs.existsSync(path.join(ROOT, relativePath));
}

function read(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

function walk(relativeDir: string): string[] {
  const dir = path.join(ROOT, relativeDir);
  if (!fs.existsSync(dir)) return [];
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIPPED_DIRS.has(entry.name)) continue;
      files.push(...walk(path.join(relativeDir, entry.name)));
    } else {
      files.push(path.join(relativeDir, entry.name));
    }
  }
  return files;
}

function sourceFiles(): string[] {
  return ["src", "demo", "tests", "scripts", ".storybook"].flatMap((dir) =>
    walk(dir)
  );
}

function countTests(relativePath: string): number {
  return (read(relativePath).match(/\bit\(/g) ?? []).length;
}

describe("agent removal guard", () => {
  it("removes every src/agent file and the agent demo page", () => {
    expect(exists("src/agent")).toBe(false);
    expect(exists("demo/pages/AgentPage.tsx")).toBe(false);
    expect(AGENT_FILES).toHaveLength(71);
    expect(AGENT_COMPONENT_FOLDERS).toHaveLength(47);
    for (const file of AGENT_FILES) {
      expect([file, exists(file)]).toEqual([file, false]);
    }
    for (const folder of AGENT_COMPONENT_FOLDERS) {
      expect([
        folder,
        exists(`src/agent/components/${folder}`),
      ]).toEqual([folder, false]);
    }
    for (const file of sourceFiles()) {
      if (file === GUARD) continue;
      expect([file, read(file).includes("src/agent")]).toEqual([file, false]);
    }
  });

  it("removes the ./agent and ./agent/styles.css package exports", () => {
    const pkg = JSON.parse(read("package.json")) as {
      exports?: Record<string, unknown>;
    };
    const exports = pkg.exports ?? {};
    expect(exports["./agent"]).toBeUndefined();
    expect(exports["./agent/styles.css"]).toBeUndefined();
    for (const kept of [
      ".",
      "./charts",
      "./terminal",
      "./terminal/styles.css",
      "./gantt",
      "./gantt/styles.css",
      "./cron",
      "./cron/styles.css",
      "./charts/styles.css",
      "./styles.css",
      "./assets/*",
      "./code-editor",
      "./barcode",
      "./math",
      "./calendar",
      "./camera",
      "./scanner",
      "./kanban",
      "./scrum",
      "./storyboard",
    ]) {
      expect([kept, Object.prototype.hasOwnProperty.call(exports, kept)]).toEqual([
        kept,
        true,
      ]);
    }
  });

  it("removes the bundle-styles agent block and styles-bundle entry", () => {
    const script = read("scripts/bundle-styles.mjs");
    expect(script).not.toContain('"agent"');
    expect(script).not.toContain("lib/agent/styles.css");
    expect(script).not.toContain("@decaf-ts/for-react/agent component styles");
    for (const marker of [
      '"charts"',
      '"math"',
      '"terminal"',
      '"gantt"',
      '"cron"',
    ]) {
      expect([marker, script.includes(marker)]).toEqual([marker, true]);
    }
    const spec = read("tests/unit/styling/styles-bundle.spec.ts");
    const entriesMatch = spec.match(/const ENTRIES = \[([^\]]*)\]/);
    expect(entriesMatch).toBeTruthy();
    const entries = entriesMatch?.[1] ?? "";
    expect(entries).not.toContain('"agent"');
    for (const entry of [
      "gantt",
      "cron",
      "kanban",
      "scrum",
      "storyboard",
      "charts",
      "math",
      "terminal",
    ]) {
      expect([entry, entries.includes(`"${entry}"`)]).toEqual([entry, true]);
    }
  });

  it("removes the agent demo route menu item stylesheet import and CSS", () => {
    const app = read("demo/App.tsx");
    expect(app).not.toContain("AgentPage");
    expect(app).not.toContain('"/agent"');
    expect(app).not.toContain("menu.agent");
    expect(app).not.toContain('path="/agent"');

    const routes = read("demo/AppRoutes.ts");
    expect(routes).not.toContain("AgentPage");
    expect(routes).not.toContain('path: "agent"');
    expect(routes).not.toContain("menu.agent");
    expect(routes).toContain('path: "features/charts"');
    expect(routes).toContain('label: "menu.features.charts"');
    expect(routes).toContain('path: "login"');
    expect(routes).toContain('label: "menu.login"');

    const constants = read("demo/constants.ts");
    expect(constants).not.toContain("menu.agent");
    expect(constants).not.toContain('url: "/agent"');
    expect(constants).toContain("AIVendors");
    expect(constants).toContain("AIFeatures");

    const main = read("demo/main.tsx");
    expect(main).not.toContain("src/agent/agent.css");
    expect(main).not.toContain("../src/charts/charts.css");
    expect(main).toContain("../src/assets/theme-stack.css");

    const styles = read("demo/styles.css");
    expect(styles).not.toContain(".agent-demo");
    expect(styles).not.toContain(".charts-page__");
    expect(styles).not.toContain(".dcf-storyboard-tutorial");
    expect(
      read("src/storyboard/components/storyboard-tutorial/theme.ts")
    ).toContain("dcf-storyboard-tutorial");
  });

  it("removes the agent test suites and migrates the remaining test references", () => {
    expect(exists("tests/integration/agent")).toBe(false);
    expect(AGENT_TEST_FILES).toHaveLength(32);
    for (const file of AGENT_TEST_FILES) {
      expect([file, exists(file)]).toEqual([file, false]);
    }

    const helpers = read("tests/unit/utils/helpers.spec.ts");
    expect(helpers).not.toContain("src/agent");
    expect(helpers).not.toContain("useAgentChat");
    expect(helpers).toContain(
      "removes the window module and aligns getWindow getLocaleFromClassName and formatDate"
    );
    expect(countTests("tests/unit/utils/helpers.spec.ts")).toBe(15);

    const codeEditor = read("tests/unit/components/code-editor.spec.tsx");
    expect(codeEditor).not.toContain("src/agent");
    expect(codeEditor).toContain("updates the demo caller to DecafCodeEditor");
    expect(countTests("tests/unit/components/code-editor.spec.tsx")).toBe(32);

    expect(countTests("tests/unit/styling/styles-bundle.spec.ts")).toBe(4);

    const referencing: string[] = [];
    for (const file of walk("tests")) {
      if (file === GUARD) continue;
      if (read(file).includes("src/agent")) referencing.push(file);
    }
    expect(referencing).toEqual([]);
  });

  it("removes the four agent-only dependencies after the zero-use re-check", () => {
    const pkg = JSON.parse(read("package.json")) as {
      dependencies?: Record<string, string>;
      peerDependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const removed = ["ai", "@ai-sdk/react", "zustand", "zod"];
    for (const dep of removed) {
      expect([dep, pkg.dependencies && dep in pkg.dependencies]).toEqual([
        dep,
        false,
      ]);
      expect([dep, pkg.peerDependencies && dep in pkg.peerDependencies]).toEqual([
        dep,
        false,
      ]);
      expect([
        dep,
        pkg.devDependencies && dep in pkg.devDependencies,
      ]).toEqual([dep, false]);
    }
    for (const kept of ["dhtmlx-gantt", "flatpickr"]) {
      expect([kept, kept in (pkg.dependencies ?? {})]).toEqual([kept, true]);
    }
    for (const peer of ["react"]) {
      expect([peer, peer in (pkg.peerDependencies ?? {})]).toEqual([peer, true]);
    }
    expect("@xyflow/react" in (pkg.dependencies ?? {})).toBe(false);
    expect("@decaf-ts/as-graph" in (pkg.peerDependencies ?? {})).toBe(false);

    const importPattern =
      /(?:from\s+['"]|require\(\s*['"])(ai|@ai-sdk\/react|zustand|zod)(?:\/|['"])/;
    const hits: string[] = [];
    for (const file of sourceFiles()) {
      if (file === GUARD) continue;
      if (!/\.(?:[cm]?[jt]sx?|json|md)$/.test(file)) continue;
      if (importPattern.test(read(file))) hits.push(file);
    }
    expect(hits).toEqual([]);

    const lock = JSON.parse(read("package-lock.json")) as {
      packages?: Record<string, { dependencies?: Record<string, string> }>;
    };
    expect(lock.packages).toBeDefined();
    expect(lock.packages?.[""]?.dependencies?.["zod"]).toBeUndefined();
    // zod stays as a transitive dependency of @decaf-ts/as-zod, required by @decaf-ts/integrations.
    const zodOwners = Object.entries(lock.packages ?? {})
      .filter(([, entry]) => entry.dependencies && "zod" in entry.dependencies)
      .map(([path]) => path);
    expect(zodOwners).toEqual(["node_modules/@decaf-ts/as-zod"]);
  });

  it("removes agent README sections while preserving agent i18n terminal keys and other entries", () => {
    const readme = read("README.md");
    expect(readme).not.toContain("@decaf-ts/for-react/agent");
    expect(readme).not.toContain("./src/agent/README.md");
    expect(readme).toContain("agent.terminal.emulator.unavailable");
    expect(readme).toContain("@decaf-ts/for-react/terminal");
    expect(readme).not.toContain("@decaf-ts/for-react/diagrams");

    const howTo = read("workdocs/5-HowToUse.md");
    expect(howTo).not.toContain("@decaf-ts/for-react/agent");
    expect(howTo).not.toContain("./src/agent/README.md");
    expect(howTo).not.toContain("`agent`, `diagrams`");
    expect(howTo).not.toContain("for `/agent`");
    expect(howTo).not.toContain("[`src/diagrams/README.md`](./src/diagrams/README.md)");

    const header = read("workdocs/1-Header.md");
    expect(header).not.toContain("agent chat");
    expect(header).not.toContain("and agent");

    const description = read("workdocs/4-Description.md");
    expect(description).not.toContain("`agent`");
    expect(description).not.toContain("and `agent`");
    expect(description).toContain("`charts`");

    const related = read("workdocs/6-Related.md");
    expect(related).not.toContain("/agent");
    expect(related).not.toContain("@decaf-ts/for-react/diagrams");

    expect(exists("src/lib/i18n/agent-translate-fallback.ts")).toBe(true);
    expect(read("src/lib/i18n/agent-translate-fallback.ts")).toContain(
      "translateFallback"
    );
    expect(read("src/lib/i18n/index.ts")).toContain("agent-translate-fallback");
    for (const catalog of [
      "src/lib/i18n/data/en.json",
      "src/lib/i18n/data/pt.json",
    ]) {
      const data = JSON.parse(read(catalog)) as {
        agent?: { terminal?: Record<string, unknown> };
      };
      expect([
        catalog,
        typeof data,
        Object.keys(data).length > 0,
      ]).toEqual([catalog, "object", true]);
      expect([
        catalog,
        data.agent !== undefined && typeof data.agent === "object",
      ]).toEqual([catalog, true]);
      expect([
        catalog,
        data.agent?.terminal !== undefined &&
          typeof data.agent.terminal === "object",
      ]).toEqual([catalog, true]);
    }
    expect(exists("src/terminal/index.ts")).toBe(true);
    expect(exists("src/diagrams/README.md")).toBe(false);
  });
});
