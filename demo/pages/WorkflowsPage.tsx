/**
 * @module demo/pages/WorkflowsPage
 * @description Workflow list page.
 * @summary React port of the for-angular workflow-list page: attempts the graph backend
 * capability catalogue, shows the backend failure banner with Retry and renders the empty
 * custom-source list.
 */
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  DecafButton,
  DecafCardDescription,
  DecafCardTitle,
  DecafList,
} from "../../src/lib";
import type { KeyValue } from "../../src/lib";

interface WorkflowRow extends KeyValue {
  workflowId: string;
  name: string;
  updatedAt: string;
}

/**
 * @description Workflow list demo page.
 * @return {React.ReactElement} The rendered page content.
 * @function WorkflowsPage
 * @memberOf module:demo/pages/WorkflowsPage
 */
export function WorkflowsPage(): React.ReactElement {
  const navigate = useNavigate();
  const [workflows, setWorkflows] = useState<WorkflowRow[]>([]);
  const [failure, setFailure] = useState<"backend-down" | "malformed" | null>(
    null
  );
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await fetch("/graph/engines");
      if (!response.ok) throw new Error("backend unavailable");
      const payload = (await response.json()) as unknown;
      if (!Array.isArray(payload)) setFailure("malformed");
      else setFailure(null);
    } catch {
      setFailure("backend-down");
    } finally {
      setWorkflows([]);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const mapper = (item: KeyValue): KeyValue => ({
    ...item,
    text: (item["name"] as string) ?? (item["workflowId"] as string),
    value: item["updatedAt"] as string,
  });

  return (
    <div data-testid="workflow-list-page" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <DecafCardTitle
            data-testid="workflow-list-title"
            content="graph.workflows.title"
            translatable
          />
          <DecafCardDescription
            content="graph.workflows.subtitle"
            translatable
          />
        </div>
        <DecafButton
          className="shrink-0"
          type="button"
          onClick={() => navigate("/features/graph/create")}
        >
          Create Workflow
        </DecafButton>
      </div>

      {failure ? (
        <div
          data-testid="workflow-list-failure"
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-error-500/40 bg-error-50 px-3 py-2 text-theme-sm text-error-700 dark:border-error-400/40 dark:bg-error-500/15 dark:text-error-400"
        >
          <span className="min-w-0">
            {failure === "backend-down"
              ? "The graph backend is unavailable. Showing the legacy workflow list."
              : "The engine capability manifest could not be read. Showing the legacy workflow list."}
          </span>
          <DecafButton
            size="small"
            fill="outline"
            color="danger"
            type="button"
            onClick={() => void load()}
          >
            Retry
          </DecafButton>
        </div>
      ) : null}

      <DecafList
        className="block"
        locale="graph.workflows"
        data={workflows}
        customSource
        showSearchbar={false}
        showRefresher
        loadMoreData={false}
        type="infinite"
        operations={[]}
        route="workflows"
        mapper={mapper}
        empty={{ title: "empty", subtitle: "" }}
        aria-busy={loading || undefined}
      />
    </div>
  );
}
