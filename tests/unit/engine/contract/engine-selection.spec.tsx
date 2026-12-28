/**
 * @module tests/unit/engine/contract/engine-selection.spec
 * @description Characterization of the engine statics that turn class decorations into decisions.
 * @summary The engine is the only reader of `@uimodel`/`@uilistmodel` (Decision, 2026-10-02):
 * `modelSupport`, `resolveOperation`, `getDecoratedOperation`, `toItemDefinition` and
 * `resolveModelComponent`. Expectations were observed from the current source; explicit tags
 * override the model decoration, then list mode applies without an operation, then `@uimodel`.
 */
import { OperationKeys } from '@decaf-ts/db-decorators';
import { model, Model, type ModelArg } from '@decaf-ts/decorator-validation';
import { uielement, uilistmodel, uilistprop, uimodel } from '@decaf-ts/ui-decorators';
import { RgxRenderingEngine } from '../../../../src/lib/engine/RgxRenderingEngine';

/** @description Form-only model: `@uimodel` without `@uilistmodel`. */
@uimodel('app-form', {})
@model()
class SelFormOnly extends Model {
  constructor(args: ModelArg<SelFormOnly> = {}) {
    super(args);
  }
}

/** @description Page model pinned to one operation through `@uimodel` props. */
@uimodel('app-pinned', { operation: OperationKeys.CREATE })
@model()
class SelPinned extends Model {
  constructor(args: ModelArg<SelPinned> = {}) {
    super(args);
  }
}

/** @description CRUD model with list mode: `@uimodel` (form) + `@uilistmodel` (item). */
@uilistmodel('app-row', { icon: 'ti-row' })
@uimodel('app-crud', {})
@model()
class SelListed extends Model {
  /** @description Mapped to the item title. */
  @uilistprop('title')
  @uielement('ngx-decaf-crud-field', {})
  name!: string;

  constructor(args: ModelArg<SelListed> = {}) {
    super(args);
  }
}

/** @description Registered model without any ui decoration. */
@model()
class SelUndecorated extends Model {
  constructor(args: ModelArg<SelUndecorated> = {}) {
    super(args);
  }
}

describe('engine selection contract — decoration-derived decisions', () => {
  describe('modelSupport list flag', () => {
    it('is true with @uilistmodel, false for a known form-only model', () => {
      expect(RgxRenderingEngine.modelSupport(SelListed)?.list).toBe(true);
      expect(RgxRenderingEngine.modelSupport(SelFormOnly)?.list).toBe(false);
    });

    it('accepts an instance and a registered name', () => {
      expect(RgxRenderingEngine.modelSupport(new SelListed())?.list).toBe(true);
      expect(RgxRenderingEngine.modelSupport(SelListed.name)?.list).toBe(true);
      expect(RgxRenderingEngine.modelSupport(SelFormOnly.name)?.list).toBe(false);
    });

    it('returns false for undecorated models and undefined for unknown names or lazy loaders', () => {
      expect(RgxRenderingEngine.modelSupport(SelUndecorated)?.list).toBe(false);
      expect(RgxRenderingEngine.modelSupport('NoSuchRegisteredModel')?.list).toBeUndefined();
      const loader = (async () => SelListed) as never;
      expect(RgxRenderingEngine.modelSupport(loader)?.list).toBeUndefined();
    });
  });

  describe('resolveOperation', () => {
    it('an explicit operation always wins', () => {
      expect(RgxRenderingEngine.resolveOperation(SelFormOnly, OperationKeys.UPDATE)).toBe(OperationKeys.UPDATE);
    });

    it('a form-only model with no operation resolves to CREATE', () => {
      expect(RgxRenderingEngine.resolveOperation(SelFormOnly, undefined)).toBe(OperationKeys.CREATE);
    });

    it('a model with list mode, or an unknown one, keeps the empty operation (list view)', () => {
      expect(RgxRenderingEngine.resolveOperation(SelListed, undefined)).toBeUndefined();
      expect(RgxRenderingEngine.resolveOperation(SelUndecorated, undefined)).toBeUndefined();
      expect(RgxRenderingEngine.resolveOperation(undefined, undefined)).toBeUndefined();
    });
  });

  describe('getDecoratedOperation', () => {
    it('reads the operation pinned in @uimodel props, otherwise undefined', () => {
      expect(RgxRenderingEngine.getDecoratedOperation(SelPinned)).toBe(OperationKeys.CREATE);
      expect(RgxRenderingEngine.getDecoratedOperation(new SelPinned())).toBe(OperationKeys.CREATE);
      expect(RgxRenderingEngine.getDecoratedOperation(SelListed)).toBeUndefined();
      expect(RgxRenderingEngine.getDecoratedOperation(SelFormOnly)).toBeUndefined();
      expect(RgxRenderingEngine.getDecoratedOperation(SelUndecorated)).toBeUndefined();
      expect(RgxRenderingEngine.getDecoratedOperation('NoSuchRegisteredModel' as never)).toBeUndefined();
    });
  });

  describe('toItemDefinition', () => {
    it('returns the @uilistmodel item tag and the @uilistprop mapper', () => {
      expect(RgxRenderingEngine.toItemDefinition(SelListed)).toEqual({
        tag: 'app-row',
        mapper: { title: 'name' },
      });
    });

    it('falls back to the default item tag with an empty mapper when nothing is declared', () => {
      expect(RgxRenderingEngine.toItemDefinition(SelFormOnly)).toEqual({ tag: 'ngx-decaf-list-item', mapper: {} });
    });

    it('hands out copies: mutating the result never alters the cached decoration', () => {
      const first = RgxRenderingEngine.toItemDefinition(SelListed);
      (first!.mapper as Record<string, string>)['hacked'] = 'x';
      expect(RgxRenderingEngine.toItemDefinition(SelListed)!.mapper).toEqual({ title: 'name' });
    });
  });

  describe('resolveModelComponent precedence', () => {
    it('list mode and no operation: the fixed list container, NOT the item tag', () => {
      expect(RgxRenderingEngine.resolveModelComponent(SelListed)).toBe(RgxRenderingEngine.LIST_CONTAINER_TAG);
      expect(RgxRenderingEngine.LIST_CONTAINER_TAG).toBe('ngx-decaf-list');
    });

    it('a CRUD operation selects the @uimodel tag even when the model has list mode', () => {
      expect(RgxRenderingEngine.resolveModelComponent(SelListed, { operation: OperationKeys.UPDATE })).toBe('app-crud');
    });

    it('a form-only model renders its @uimodel tag with or without operation', () => {
      expect(RgxRenderingEngine.resolveModelComponent(SelFormOnly)).toBe('app-form');
      expect(RgxRenderingEngine.resolveModelComponent(SelFormOnly, { operation: OperationKeys.CREATE })).toBe(
        'app-form'
      );
    });

    it('an explicit component beats everything', () => {
      expect(
        RgxRenderingEngine.resolveModelComponent(SelListed, {
          explicitTag: 'app-explicit',
          operation: OperationKeys.UPDATE,
        })
      ).toBe('app-explicit');
    });

    it('an explicit tag wins for one operation without an operation map', () => {
      expect(
        RgxRenderingEngine.resolveModelComponent(SelListed, {
          operation: OperationKeys.UPDATE,
          explicitTag: 'app-update',
        })
      ).toBe('app-update');
    });

    it('is undefined when the model has no @uimodel tag at all', () => {
      expect(RgxRenderingEngine.resolveModelComponent(SelUndecorated)).toBeUndefined();
    });
  });
});
