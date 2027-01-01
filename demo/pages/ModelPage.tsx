/**
 * @module demo/pages/ModelPage
 * @description Parameterized model page driving dynamic list and CRUD operations.
 * @summary React port of the for-angular `pages/model/model.page`: resolves the model entity
 * named by the `:modelName` route param (tolerating the missing `Model` suffix), renders the
 * list view at page level and CRUD operations through the unified renderer. Repository
 * resolution and read-by-id come from {@link useRgxModel}; the renderer owns submit and delete.
 */
import React, { useEffect, useMemo } from "react";
import { IonContent, IonPage } from "@ionic/react";
import { useNavigate, useParams } from "react-router-dom";
import type { CrudOperations } from "@decaf-ts/db-decorators";
import {
  CrudOperationRoles,
  DecafCard,
  DecafList,
  DecafRenderer,
  getModelAndRepository,
  RgxRenderingEngine,
  useRgxModel,
} from "../../src/lib";
import type { IRepositoryModelProps } from "../../src/lib";
import type { Model } from "@decaf-ts/decorator-validation";
import "../models";

/**
 * @description Normalizes a route operation into a known CRUD operation or the list mode.
 * @summary Only real CRUD operations select the form view; anything else (e.g. a `/list` URL
 * alias) resolves to the empty string, which the page renders as the list view.
 * @param {string} [operation] - Raw route operation, already lowercased and slash-trimmed.
 * @param {CrudOperations[]} allowed - The operations supported by the page.
 * @return {string} The normalized operation, or the empty string for list mode.
 * @function normalizeOperation
 * @memberOf module:demo/pages/ModelPage
 */
export function normalizeOperation(
  operation = "",
  allowed: CrudOperations[]
): string {
  return allowed.includes(operation as CrudOperations) ? operation : "";
}

/**
 * @description Parameterized CRUD and list page for dynamic Decaf models.
 * @summary Resolves the `:modelName` (with or without the `Model` suffix), switches between the
 * infinite list and the CRUD form view and navigates through the `/model/:modelName` routes.
 * @return {React.ReactElement} The rendered model page.
 * @function ModelPage
 * @memberOf module:demo/pages/ModelPage
 */
export function ModelPage(): React.ReactElement {
  const params = useParams<{
    modelName?: string;
    operation?: string;
    modelId?: string;
  }>();
  const navigate = useNavigate();
  const requestedName = params.modelName ?? "";
  const requestedOperation = (params.operation ?? "")
    .replace(/\/$/, "")
    .toLowerCase();
  const currentModelId = params.modelId
    ? String(params.modelId).replace(/\/$/, "")
    : "";
  const knownOperation = normalizeOperation(
    requestedOperation,
    CrudOperationRoles
  ) as CrudOperations | "";

  const resolved = useMemo<IRepositoryModelProps<Model> | undefined>(() => {
    if (!requestedName) return undefined;
    return (
      getModelAndRepository(requestedName) ??
      getModelAndRepository(`${requestedName}Model`)
    );
  }, [requestedName]);

  const resolvedModelName = requestedName;
  const listMetadata = useMemo(
    () =>
      resolved?.model
        ? RgxRenderingEngine.toItemDefinition(resolved.model)
        : undefined,
    [resolved]
  );

  const modelApi = useRgxModel<Model>({
    modelName: resolved?.modelName,
    operation: knownOperation,
    modelId: currentModelId,
  });
  const { refresh } = modelApi;
  const repositoryReady = Boolean(modelApi.repository);

  useEffect(() => {
    if (!resolved || !knownOperation || !repositoryReady) return;
    void refresh();
  }, [resolved, knownOperation, currentModelId, repositoryReady, refresh]);

  const errorMessage = !resolved
    ? "errors.not_found"
    : modelApi.errorMessage;
  const isList = !knownOperation;
  const loading =
    Boolean(knownOperation) &&
    (modelApi.refreshing ||
      (!modelApi.model && !modelApi.errorMessage && Boolean(resolved)));

  const onCreateClick = (): void => {
    navigate(`/model/${resolvedModelName}/create/`);
  };

  return (
    <IonPage>
      <IonContent className="dcf-model-content" data-testid="model-page">
        <div className="dcf-model-page">
          <div className="dcf-page-container">
            <DecafCard>
              {errorMessage ? (
                <div data-testid="error-state" className="p-8 text-center">
                  <h2 className="text-2xl font-bold text-red-600 mb-2">
                    404 - Not Found
                  </h2>
                  <p
                    data-testid="error-message"
                    className="text-gray-600 dark:text-gray-400"
                  >
                    {errorMessage}
                  </p>
                </div>
              ) : isList ? (
                <div className="space-y-6" data-testid="list-view">
                  <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-700">
                    <h1
                      className="text-2xl font-bold text-gray-900 dark:text-white"
                      data-testid="page-title"
                    >
                      {resolvedModelName}
                    </h1>
                  </div>
                  <DecafList
                    model={resolved?.model}
                    operations={CrudOperationRoles}
                    type="infinite"
                    createButton
                    route={`/model/${resolvedModelName}`}
                    item={{ tag: listMetadata?.tag }}
                    mapper={listMetadata?.mapper ?? {}}
                    onCreate={onCreateClick}
                  />
                </div>
              ) : (
                <div className="space-y-6" data-testid="form-view">
                  <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-700">
                    <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                      {resolvedModelName} {knownOperation.toUpperCase()}
                    </h1>
                  </div>
                  {loading ? (
                    <div
                      data-testid="loading-state"
                      className="py-12 text-center text-gray-500"
                    >
                      <span>Loading...</span>
                    </div>
                  ) : modelApi.model ? (
                    <DecafRenderer
                      model={modelApi.model}
                      operation={knownOperation}
                      modelId={currentModelId}
                      globals={{
                        operation: knownOperation,
                        operations: CrudOperationRoles,
                        modelId: currentModelId,
                        allowClear: false,
                      }}
                    />
                  ) : null}
                </div>
              )}
            </DecafCard>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
}
