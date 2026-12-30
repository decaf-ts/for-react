/**
 * @module tests/unit/engine/contract/model-support.spec
 * @description Contract for form and list support derived from model decorations.
 */
import { OperationKeys } from '@decaf-ts/db-decorators';
import { Model, model, type ModelArg } from '@decaf-ts/decorator-validation';
import { uilistmodel, uimodel } from '@decaf-ts/ui-decorators';
import { RgxRenderingEngine } from '../../../../src/lib/engine/RgxRenderingEngine';
import { toReactRoutes } from '../../../../src/lib/engine/routes';

@model()
@uimodel('app-support-form')
class SupportFormModel extends Model {
  constructor(args: ModelArg<SupportFormModel> = {}) {
    super(args);
  }
}

@model()
@uimodel('app-support-form')
@uilistmodel('app-support-row')
class SupportFormListModel extends Model {
  constructor(args: ModelArg<SupportFormListModel> = {}) {
    super(args);
  }
}

@model()
@uilistmodel('app-support-row')
class SupportListOnlyModel extends Model {
  constructor(args: ModelArg<SupportListOnlyModel> = {}) {
    super(args);
  }
}

@model()
@uimodel('app-support-form', { operation: OperationKeys.READ })
class SupportFixedOperationModel extends Model {
  constructor(args: ModelArg<SupportFixedOperationModel> = {}) {
    super(args);
  }
}

@model()
class SupportBareModel extends Model {
  constructor(args: ModelArg<SupportBareModel> = {}) {
    super(args);
  }
}

describe('model support contract', () => {
  it('reports form and list decorations independently', () => {
    expect(RgxRenderingEngine.modelSupport(SupportFormModel)).toEqual({ form: true, list: false });
    expect(RgxRenderingEngine.modelSupport(SupportFormListModel)).toEqual({ form: true, list: true });
    expect(RgxRenderingEngine.modelSupport(SupportListOnlyModel)).toEqual({ form: false, list: true });
    expect(RgxRenderingEngine.modelSupport(SupportBareModel)).toEqual({ form: false, list: false });
    expect(RgxRenderingEngine.modelSupport('NoSuchSupportModel')).toBeUndefined();
  });

  it('keeps operation defaults for form-only and list models', () => {
    expect(RgxRenderingEngine.resolveOperation(SupportFormModel)).toBe(OperationKeys.CREATE);
    expect(RgxRenderingEngine.resolveOperation(SupportListOnlyModel)).toBeUndefined();
  });

  it('selects the CRUD fallback for list-only operations and the list container without one', () => {
    expect(RgxRenderingEngine.resolveModelComponent(SupportListOnlyModel, { operation: OperationKeys.READ })).toBe(
      'ngx-decaf-crud-form'
    );
    expect(RgxRenderingEngine.resolveModelComponent(SupportListOnlyModel)).toBe(RgxRenderingEngine.LIST_CONTAINER_TAG);
    expect(RgxRenderingEngine.resolveModelComponent(SupportBareModel)).toBeUndefined();
  });

  it('expands list-only models to CRUD routes and keeps fixed-operation and form-only models single through toReactRoutes', () => {
    const pageComponent = () => null;
    const routes = toReactRoutes(
      [
        { path: 'list-only', model: SupportListOnlyModel },
        { path: 'fixed-operation', model: SupportFixedOperationModel },
        { path: 'form-only', model: SupportFormModel },
      ],
      { pageComponent }
    );
    const childPaths = routes[0].children?.map((route) =>
      route.index ? '' : route.path
    );
    expect(childPaths).toEqual(['', ':operation', ':operation/:modelId']);
    expect(routes[1].children).toBeUndefined();
    expect(routes[2].children).toBeUndefined();
  });
});
