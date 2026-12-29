import React, { useState } from "react";
import { DecafCard, RgxModelBuilder } from "../../src/lib";
import { CardTitle } from "../components/CardTitle";

export function ModelBuilderPage() {
  const [definition, setDefinition] = useState<Record<string, unknown> | null>(
    null
  );
  return (
    <section className="app-page" aria-labelledby="model-builder-title">
      <CardTitle
        title="model_builder.title"
        subtitle="model_builder.subtitle"
      />
      <h2 id="model-builder-title" className="app-visually-hidden">
        Model builder
      </h2>
      <DecafCard boxShadow="default">
        <RgxModelBuilder
          preview
          onBuild={(built) => setDefinition(built)}
          onChange={(changed) => setDefinition(changed)}
        />
      </DecafCard>
      {definition ? (
        <DecafCard title="model_builder.definition" boxShadow="none">
          <pre className="app-json">{JSON.stringify(definition, null, 2)}</pre>
        </DecafCard>
      ) : null}
    </section>
  );
}
