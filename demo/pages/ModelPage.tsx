import React, { useMemo, useState } from "react";
import { IonContent, IonPage } from "@ionic/react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { Model } from "@decaf-ts/decorator-validation";
import { DecafCard, DecafRenderer, useTranslate } from "../../src/lib";
import { CategoryModel } from "../models/CategoryModel";
import { DemoModel } from "../models/DemoModel";
import { EmployeeModel } from "../models/EmployeeModel";

type ModelName = "CategoryModel" | "DemoModel" | "EmployeeModel";

const modelOptions: { name: ModelName; label: string }[] = [
  { name: "CategoryModel", label: "Category" },
  { name: "DemoModel", label: "Demo" },
  { name: "EmployeeModel", label: "Employee" },
];

const operations: OperationKeys[] = [
  OperationKeys.CREATE,
  OperationKeys.READ,
  OperationKeys.UPDATE,
  OperationKeys.DELETE,
];

function buildInstance(name: ModelName): Model {
  switch (name) {
    case "CategoryModel":
      return new CategoryModel({
        id: 1,
        name: "Seasonal",
        description: "Seasonal products",
        sets: "month",
      });
    case "EmployeeModel":
      return new EmployeeModel({
        id: 1,
        name: "Jane Doe",
        occupation: "Frontend Developer",
      });
    default:
      return new DemoModel({
        id: 1,
        name: "Demerson Carvalho",
        gender: "Male",
        contact: "morning",
        birthdate: new Date("1989-12-12"),
        email: "john.doe@example.com",
        website: "https://johndoe.example.com",
        password: "password123",
        agree: "on",
      });
  }
}

export function ModelPage() {
  const translate = useTranslate();
  const [modelName, setModelName] = useState<ModelName>("CategoryModel");
  const [operation, setOperation] = useState<OperationKeys>(
    OperationKeys.CREATE
  );
  const model = useMemo(() => buildInstance(modelName), [modelName]);

  return (
    <IonPage>
      <IonContent data-testid="model-page">
        <div className="dcf-model-page">
          <div className="dcf-page-container">
            <DecafCard>
              <div className="flex justify-between items-center pb-4 border-b border-gray-200 dark:border-gray-700">
                <h1
                  id="model-title"
                  className="text-2xl font-bold text-gray-900 dark:text-white"
                >
                  {translate("model.title")}
                </h1>
              </div>
              <div className="app-toolbar mt-6">
                <label htmlFor="model-select">Model</label>
                <select
                  id="model-select"
                  value={modelName}
                  onChange={(event) =>
                    setModelName(event.target.value as ModelName)
                  }
                >
                  {modelOptions.map((option) => (
                    <option key={option.name} value={option.name}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <label htmlFor="operation-select">Operation</label>
                <select
                  id="operation-select"
                  value={operation}
                  onChange={(event) =>
                    setOperation(event.target.value as OperationKeys)
                  }
                >
                  {operations.map((op) => (
                    <option key={op} value={op}>
                      {op}
                    </option>
                  ))}
                </select>
              </div>
              <div className="mt-6">
                <DecafRenderer model={model} globals={{ operation }} />
              </div>
            </DecafCard>
          </div>
        </div>
      </IonContent>
    </IonPage>
  );
}
