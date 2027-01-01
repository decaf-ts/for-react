/**
 * @module tests/integration/demo-round2-parity.spec
 * @description Covers the round-two Angular parity demo ports: the FieldSet, ListOnly and
 * ModelBuilderPage route models, the RAM seed helper and the login handler.
 */
import { getRgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";
import { RgxRenderingEngine } from "../../src/lib/engine/RgxRenderingEngine";
import { provideDecafDbAdapter } from "../../src/lib/engine/providers";
import { SessionRamAdapter } from "../../src/lib/engine/SessionRamAdapter";
import { RgxToast } from "../../src/lib/utils/RgxToast";
import { FieldSetModel } from "../../demo/models/FieldSetModel";
import { ListOnlyModel } from "../../demo/models/ListOnlyModel";
import { ModelBuilderPageModel } from "../../demo/models/ModelBuilderPageModel";
import { CategoryModel } from "../../demo/models/CategoryModel";
import { seedRamData } from "../../demo/ram/seed";
import { handleLogin } from "../../demo/handlers/LoginHandler";

describe("round two demo parity ports", () => {
  beforeAll(() => {
    provideDecafDbAdapter(SessionRamAdapter, {
      user: "user",
      dbName: "demo-round2-parity",
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    delete (window as unknown as Record<string, unknown>).loggedUser;
  });

  it("declares the FieldSet, ListOnly and ModelBuilderPage models with Angular metadata", () => {
    const engine = getRgxRenderingEngine();
    expect(engine.getDecorators(new FieldSetModel(), {}).tag).toBe(
      "ngx-decaf-crud-form"
    );
    expect(RgxRenderingEngine.toItemDefinition(FieldSetModel)).toEqual(
      expect.objectContaining({
        tag: "ngx-decaf-list-item",
      })
    );
    expect(RgxRenderingEngine.toItemDefinition(ListOnlyModel)).toEqual(
      expect.objectContaining({
        tag: "ngx-decaf-list-item",
        mapper: expect.objectContaining({ title: "name" }),
      })
    );
    expect(engine.getDecorators(new ModelBuilderPageModel(), {}).tag).toBe(
      "ngx-decaf-model-builder"
    );
  });

  it("seeds six Category and six ListOnly records idempotently", async () => {
    await seedRamData(true);
    const listOnly = await (await import("@decaf-ts/core"))
      .Repository.forModel(ListOnlyModel)
      .select()
      .execute();
    const categories = await (await import("@decaf-ts/core"))
      .Repository.forModel(CategoryModel)
      .select()
      .execute();
    expect(listOnly).toHaveLength(6);
    expect(categories).toHaveLength(6);
    await seedRamData();
    const again = await (await import("@decaf-ts/core"))
      .Repository.forModel(ListOnlyModel)
      .select()
      .execute();
    expect(again).toHaveLength(6);
  });

  it("validates login credentials toasts feedback and navigates only on success", async () => {
    const toast = jest
      .spyOn(RgxToast.prototype, "create")
      .mockResolvedValue({} as never);
    const navigate = jest.fn();
    await handleLogin({ data: { username: "User", password: "Passd-123" } }, navigate);
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Login successful!",
        color: "dark",
        position: "top",
        duration: 3000,
      })
    );
    expect(
      (window as unknown as Record<string, unknown>).loggedUser
    ).toBe("User");
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(navigate).toHaveBeenCalledWith("/dashboard", { replace: true });

    navigate.mockClear();
    toast.mockClear();
    delete (window as unknown as Record<string, unknown>).loggedUser;
    await handleLogin({ data: { username: "  ", password: "x" } }, navigate);
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        message: "Invalid username or password.",
        color: "danger",
      })
    );
    expect(
      (window as unknown as Record<string, unknown>).loggedUser
    ).toBeUndefined();
    expect(navigate).not.toHaveBeenCalled();
  });
});
