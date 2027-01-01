/**
 * @module demo/pages/GraphPage
 * @description Graph editor demo page.
 * @summary React port of the for-angular graph page: shows the backend-unavailable warning,
 * the workflow breadcrumb/Save row and the diagrams canvas rendering the TextPipelineWorkflow
 * fixture compiled into the canonical document model.
 */
import React, { useMemo, useState } from "react";
import { IonContent, IonPage } from "@ionic/react";
import { Link } from "react-router-dom";
import {
  buildGraphRendererSnapshot,
  GRAPH_NODE_MANIFEST_FIXTURES,
  GraphRenderer,
} from "../../src/diagrams";
import {
  DecafAlert,
  DecafButton,
  getRgxToast,
  useTranslate,
} from "../../src/lib";
import { TextPipelineWorkflow } from "../graph/workflow-root";

/**
 * @description Graph editor demo page.
 * @return {React.ReactElement} The rendered page.
 * @function GraphPage
 * @memberOf module:demo/pages/GraphPage
 */
export function GraphPage(): React.ReactElement {
  const translate = useTranslate();
  const [saving, setSaving] = useState(false);
  const document = useMemo(
    () =>
      buildGraphRendererSnapshot(
        TextPipelineWorkflow as never,
        { nodes: [], edges: [], metadata: {} },
        {},
        {},
        {},
        GRAPH_NODE_MANIFEST_FIXTURES
      ).document,
    []
  );

  const save = (): void => {
    setSaving(true);
    void getRgxToast()
      .show("Graph backend not running: save is unavailable.", {
        duration: 2500,
        position: "top",
      })
      .catch(() => undefined)
      .finally(() => setSaving(false));
  };

  return (
    <IonPage>
      <IonContent fullscreen data-testid="graph-page">
        <div className="dcf-graph-page flex flex-col p-0">
          <DecafAlert
            visible
            header="Graph backend not running."
            message="Start it with npm run start:backend or run npm run start:dev to start both."
            color="warning"
            translatable={false}
            closable={false}
            animated={false}
          />
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <nav
              aria-label="Breadcrumb"
              className="flex shrink-0 flex-wrap items-center gap-1 px-3 py-1 text-sm"
            >
              <ol className="m-0 flex list-none flex-wrap items-center gap-1 p-0">
                <li className="inline-flex items-center gap-1">
                  <Link
                    to="/features/workflows"
                    className="rounded px-1 py-0.5 text-gray-500 transition-colors hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
                  >
                    Workflows
                  </Link>
                  <span className="shrink-0 text-gray-500 dark:text-gray-400">›</span>
                </li>
                <li className="inline-flex items-center gap-1">
                  <span className="px-1 py-0.5 font-semibold text-gray-900 dark:text-white">
                    {translate("graph.breadcrumbs.untitled")}
                  </span>
                </li>
              </ol>
            </nav>
            <div className="relative ml-auto inline-flex shrink-0 items-center px-3">
              <DecafButton
                size="small"
                className="shrink-0 whitespace-nowrap"
                type="button"
                disabled={saving}
                onClick={save}
              >
                {saving ? "Saving…" : "Save"}
              </DecafButton>
            </div>
          </div>
          <div className="min-h-0 min-w-0 flex-1 p-3">
            <GraphRenderer
              document={document}
              manifests={GRAPH_NODE_MANIFEST_FIXTURES}
              showSidePanels={false}
              showLogs
              className="h-full"
            />
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
}
