import React from "react";
import { useNavigate } from "react-router-dom";
import { DecafEmptyState } from "../../src/lib";
import { useTranslate } from "../../src/lib";

export function NotFoundPage() {
  const navigate = useNavigate();
  const translate = useTranslate();
  return (
    <section className="app-page">
      <DecafEmptyState
        title={translate("not_found.title")}
        subtitle={translate("not_found.subtitle")}
        buttonText={translate("not_found.back")}
        onButton={() => navigate("/")}
      />
    </section>
  );
}
