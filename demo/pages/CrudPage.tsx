import React, { useMemo, useState } from "react";
import { OperationKeys } from "@decaf-ts/db-decorators";
import { DecafCard, DecafRenderer } from "../../src/lib";
import { CardTitle } from "../components/CardTitle";
import { DemoModel } from "../models/DemoModel";

export function CrudPage() {
  const model = useMemo(() => new DemoModel(), []);
  const [submitted, setSubmitted] = useState<Record<string, unknown> | null>(
    null
  );

  return (
    <section className="app-page" aria-labelledby="crud-title">
      <CardTitle title="crud.title" subtitle="crud.subtitle" />
      <h2 id="crud-title" className="app-visually-hidden">
        CRUD form
      </h2>
      <DecafRenderer
        model={model}
        operation={OperationKeys.CREATE}
        handlers={{
          submit: (event: unknown) => {
            const data = (event as { data?: unknown })?.data;
            setSubmitted((data ?? {}) as Record<string, unknown>);
          },
        }}
      />
      {submitted ? (
        <DecafCard title="crud.submitted" boxShadow="none">
          <pre className="app-json">{JSON.stringify(submitted, null, 2)}</pre>
        </DecafCard>
      ) : null}
    </section>
  );
}
