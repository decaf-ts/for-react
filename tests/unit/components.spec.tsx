import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DecafCard } from "../../src/lib/components/card/DecafCard";
import { DecafContainer } from "../../src/lib/components/container/DecafContainer";
import { DecafEmptyState } from "../../src/lib/components/empty-state/DecafEmptyState";
import { DecafModal } from "../../src/lib/components/modal/DecafModal";
import { RgxModelBuilder } from "../../src/lib/components/model-builder/RgxModelBuilder";
import { RgxDashboard } from "../../src/lib/components/dashboard/RgxDashboard";
import { RgxDashboard as _RgxDashboard } from "../../src/lib/components/dashboard/RgxDashboard";
import { OperationKeys } from "@decaf-ts/db-decorators";

void _RgxDashboard;

describe("components", () => {
  it("renders cards", () => {
    render(
      <DecafCard title="Hello" description="World">
        Body
      </DecafCard>
    );
    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("World")).toBeInTheDocument();
    expect(screen.getByText("Body")).toBeInTheDocument();
  });

  it("renders containers with flex classes", () => {
    const { container } = render(<DecafContainer position="center">Content</DecafContainer>);
    expect(container.querySelector(".dcf-flex-center")).toBeTruthy();
    expect(screen.getByText("Content")).toBeInTheDocument();
  });

  it("renders empty states", () => {
    render(<DecafEmptyState title="Nothing here" subtitle="Try again" />);
    expect(screen.getByText("Nothing here")).toBeInTheDocument();
    expect(screen.getByText("Try again")).toBeInTheDocument();
  });


  it("renders DecafModal through IonModal", async () => {
    render(
      <DecafModal
        isOpen
        uid="components-modal"
        title="Dialog"
        inlineContent="Modal body"
      />
    );
    const ion = document.querySelector("ion-modal") as HTMLElement;
    expect(ion).toBeTruthy();
    ion.dispatchEvent(new CustomEvent("ionMount"));
    await waitFor(() =>
      expect(screen.getByText("Modal body")).toBeInTheDocument()
    );
    expect(document.querySelector('section[role="dialog"]')).toBeTruthy();
  });


  it("renders model builders and builds definitions", () => {
    const onBuild = jest.fn();
    render(<RgxModelBuilder onBuild={onBuild} />);
    fireEvent.click(screen.getByText("Add property"));
    fireEvent.click(screen.getByText("Build model"));
    expect(onBuild).toHaveBeenCalled();
    const definition = onBuild.mock.calls[0][0];
    expect(definition.name).toBe("GeneratedModel");
    expect(definition.properties.length).toBe(1);
  });

  it("renders dashboards in create mode with a palette", () => {
    render(
      <RgxDashboard
        palette={[{ tag: "ngx-decaf-card", label: "Card" }]}
        operation={OperationKeys.CREATE}
      />
    );
    fireEvent.click(screen.getByText("Card"));
    expect(screen.getByText("Save")).toBeInTheDocument();
  });
});
