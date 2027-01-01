import React from "react";
import ReactDOM from "react-dom/client";
import "../src/assets/theme-stack.css";
import "@xyflow/react/dist/style.css";
import "../src/diagrams/diagrams.css";
import "./styles.css";
import {
  I18nLoader,
  provideDecafDarkMode,
  provideDecafDbAdapter,
  registerDefaultComponents,
  RgxI18nProvider,
  RgxRenderingEngine,
  SessionRamAdapter,
  setupDecafIonic,
  useI18nLoaded,
} from "../src/lib";
import { registerBarcodeComponents } from "../src/barcode";
import { registerBuilderComponents } from "../src/builders";
import { registerCalendarComponents } from "../src/calendar";
import { registerCodeEditorComponents } from "../src/code-editor";
import { registerCronComponents } from "../src/cron";
import { registerGanttComponents } from "../src/gantt";
import { registerKanbanComponents } from "../src/kanban";
import { registerMathComponents } from "../src/math";
import { registerScrumComponents } from "../src/scrum";
import { registerStoryboardComponents } from "../src/storyboard";
import { App } from "./App";
import { CronCurrentLine } from "./components/CronCurrentLine";
import { StoryboardDemo } from "./components/StoryboardDemo";
import { seedRamData } from "./ram/seed";

setupDecafIonic();
provideDecafDbAdapter(SessionRamAdapter, { user: "user", dbName: "for-react" });
registerDefaultComponents();
registerBuilderComponents();
registerMathComponents();
registerBarcodeComponents();
registerCalendarComponents();
registerCronComponents();
registerGanttComponents();
registerCodeEditorComponents();
registerScrumComponents();
registerKanbanComponents();
registerStoryboardComponents();
RgxRenderingEngine.registerComponent("app-cron-current", CronCurrentLine, {
  kind: "display",
});
RgxRenderingEngine.registerComponent("app-storyboard-demo", StoryboardDemo, {
  kind: "display",
});
provideDecafDarkMode();

const rootElement = document.getElementById("root");
if (!rootElement) throw new Error("Root element #root not found");
const container: HTMLElement = rootElement;

const i18nLoader = new I18nLoader([
  { prefix: "/i18n/", suffix: ".json" },
]);

function TranslationGate() {
  const loaded = useI18nLoaded();
  if (!loaded) {
    return (
      <p className="app-status" role="status" aria-live="polite">
        Loading…
      </p>
    );
  }
  return <App />;
}

/**
 * @description Preloads the secondary demo catalog and mounts the application.
 * @summary The shell language toggle switches the translate service without
 * re-fetching a catalog, so the Portuguese catalog is cached before the app
 * mounts; the provider then loads the active language through the same loader.
 * @return {Promise<void>} Resolves once the application has been mounted.
 * @function bootstrap
 * @memberOf module:demo/main
 */
async function bootstrap(): Promise<void> {
  await i18nLoader.getTranslation("pt");
  await seedRamData();
  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <RgxI18nProvider
        lang="en"
        fallbackLang="en"
        loader={i18nLoader}
      >
        <TranslationGate />
      </RgxI18nProvider>
    </React.StrictMode>
  );
}

void bootstrap();
