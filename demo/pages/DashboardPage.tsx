import React, { useMemo } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { DecafCardTitle, DecafRenderer, useTranslate } from "../../src/lib";
import { DashboardLayout } from "../layouts/Dashboard";
import "../models/EmployeeModel";
import "../models/CategoryModel";

export function DashboardPage() {
  const translate = useTranslate();
  const model = useMemo(() => new DashboardLayout(), []);
  return (
    <>
      <DecafCardTitle
        className="dcf-card-title mb-6"
        content="menu.dashboard"
        translatable
      />
      <h2 id="dashboard-title" className="app-visually-hidden">
        {translate("menu.dashboard")}
      </h2>
      <div className="app-dashboard-layout">
        <DecafRenderer
          model={model}
          globals={{ operation: OperationKeys.CREATE }}
        />
      </div>
    </>
  );
}
