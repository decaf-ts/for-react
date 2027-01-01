/**
 * @module demo/pages/DiagramsPage
 * @description Fixture-backed preview of the diagrams renderer.
 * @summary React port of the for-angular diagrams page: mounts the diagrams canvas with its own
 * document store, an in-memory node catalogue and the no-op validator.
 */
import React, { useMemo } from "react";
import {
  buildGraphRendererSnapshot,
  GRAPH_NODE_MANIFEST_FIXTURES,
  GraphRenderer,
} from "../../src/diagrams";
import {
  DecafCardDescription,
  DecafCardMeta,
  DecafCardTitle,
  useTranslate,
} from "../../src/lib";
import { DiagramPreviewWorkflow } from "../graph/diagram-preview.workflow";

/**
 * @description Diagrams renderer demo page.
 * @return {React.ReactElement} The rendered page content.
 * @function DiagramsPage
 * @memberOf module:demo/pages/DiagramsPage
 */
export function DiagramsPage(): React.ReactElement {
  const translate = useTranslate();
  const document = useMemo(
    () =>
      buildGraphRendererSnapshot(
        DiagramPreviewWorkflow as never,
        { nodes: [], edges: [], metadata: {} },
        {},
        {},
        {},
        GRAPH_NODE_MANIFEST_FIXTURES
      ).document,
    []
  );

  return (
    <div data-testid="diagrams-page">
      <DecafCardTitle content="diagramsPage.title" translatable />
      <DecafCardDescription content="diagramsPage.intro" translatable />
      <div className="mb-3 flex flex-wrap items-baseline gap-3 text-theme-sm text-gray-500 dark:text-gray-400">
        <DecafCardMeta>{translate("diagramsPage.workflowName")}</DecafCardMeta>
        <DecafCardMeta>
          {translate("diagramsPage.nodeCount", { count: 2 })}
        </DecafCardMeta>
        <DecafCardMeta>
          {translate("diagramsPage.edgeCount", { count: 1 })}
        </DecafCardMeta>
      </div>
      <div
        className="dcf-diagrams-canvas relative overflow-hidden rounded-md border border-gray-200 dark:border-gray-700"
        data-testid="diagrams-canvas"
      >
        <GraphRenderer
          document={document}
          manifests={GRAPH_NODE_MANIFEST_FIXTURES}
          showSidePanels={false}
          showLogs={false}
          className="h-full"
        />
      </div>
      <DecafCardDescription content="diagramsPage.legend" translatable />
    </div>
  );
}
