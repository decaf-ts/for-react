import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { DemoForm } from "../../demo/components/DemoForm";

describe("DemoForm field sync", () => {
  it("displays DemoForm initialValues loaded into the form group and submits them unchanged", () => {
    const onSubmit = jest.fn();
    render(
      <DemoForm
        id="demo-form-initial-values"
        fields={[
          { name: "id", label: "ID", type: "number" },
          { name: "name", label: "Name" },
        ]}
        initialValues={{ id: 1, name: "Demerson Carvalho" }}
        submitLabel="Submit"
        onSubmit={onSubmit}
      />
    );

    const idInput = screen.getByLabelText(/ID/) as HTMLInputElement;
    const nameInput = screen.getByLabelText(/Name/) as HTMLInputElement;
    expect(idInput.value).toBe("1");
    expect(nameInput.value).toBe("Demerson Carvalho");

    fireEvent.click(screen.getByRole("button", { name: /Submit/ }));

    expect(onSubmit).toHaveBeenCalledWith({ id: 1, name: "Demerson Carvalho" });
  });
});
