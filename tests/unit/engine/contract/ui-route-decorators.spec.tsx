/**
 * @module tests/unit/engine/contract/ui-route-decorators.spec
 * @description Contract for route decorator metadata and route readers.
 * @summary Records `@uiroutes`, `@uipage`, `@uiguard` and the slot decorators
 * under the reference metadata layout and reads them through the route readers.
 */
import {
  DEFAULT_INHERIT_KEYS,
  RouteActivationHandlerKeys,
  RouteKeys,
  uicanactivate,
  uicanactivatechild,
  uicandeactivate,
  uicanmatch,
  uiguard,
  uipage,
  uiroutes,
  uiCanActivateChildOf,
  uiCanActivateOf,
  uiCanDeactivateOf,
  uiCanMatchOf,
  uiGuardOf,
  uiPageOf,
  uiPagesOf,
  uiRouteDecorationOf,
  uiRoutePropertiesOf,
  uiRoutesOf,
} from '../../../../src/lib/engine/uidecorators';
import type {
  UiGuardClass,
  UiGuardFunction,
} from '../../../../src/lib/engine/uidecorators/interfaces';

/** @description Page component class used as a reflected field type. */
class PageStub {}

/**
 * @description Route table with optional class props and mixed field types.
 * @summary Exercises declaration order and reflected `design:type` values.
 */
@uiroutes({ label: 'app' })
class DemoRoutes {
  /** @description Field typed as a page component. */
  @uipage({ path: 'first' })
  first!: PageStub;

  /** @description Field with an explicit empty path. */
  @uipage({ path: '' })
  second!: unknown;

  /** @description Field without a path declaration. */
  @uipage({})
  third!: unknown;
}

/** @description Route table carrying guard configurations. */
@uiroutes()
class GuardedRoutes {
  /** @description Guard with omitted inheritKeys. */
  @uipage({ path: 'plain' })
  @uiguard({ roles: ['reader'], requires: 'reports.view' })
  plain!: unknown;

  /** @description Guard with an explicit inheritKeys array. */
  @uipage({ path: 'explicit' })
  @uiguard({ roles: ['admin'] }, ['roles'])
  explicit!: unknown;

  /** @description Guard resetting inheritance. */
  @uipage({ path: 'reset' })
  @uiguard({}, false)
  reset!: unknown;
}

const activateGuard: UiGuardFunction = () => true;
const activateChildGuard: UiGuardFunction = () => true;
const matchGuard: UiGuardFunction = () => true;
const deactivateGuard: UiGuardFunction = () => true;

/** @description Guard class detected by its slot method on the prototype. */
class GuardClass implements UiGuardClass<'canActivate'> {
  /** @description Allows activation. */
  canActivate(): boolean {
    return true;
  }
}

/** @description Route table declaring guard callbacks through every supported form. */
@uiroutes()
class SlotRoutes {
  /** @description Bare function assigned to canActivate. */
  @uipage({ path: 'bare-fn' })
  @uiguard(undefined, true, activateGuard)
  bareFn!: unknown;

  /** @description Bare class assigned to canActivate. */
  @uipage({ path: 'bare-class' })
  @uiguard(undefined, true, GuardClass)
  bareClass!: unknown;

  /** @description Slot object assigning every slot. */
  @uipage({ path: 'slots' })
  @uiguard(undefined, true, {
    canActivate: activateGuard,
    canActivateChild: activateChildGuard,
    canMatch: matchGuard,
    canDeactivate: deactivateGuard,
  })
  slots!: unknown;

  /** @description Stacked slot decorators. */
  @uipage({ path: 'decorators' })
  @uicanactivate(activateGuard)
  @uicanactivatechild(activateChildGuard)
  @uicanmatch(matchGuard)
  @uicandeactivate(deactivateGuard)
  decorators!: unknown;
}

/** @description Route table read through every route reader. */
@uiroutes()
class ReaderRoutes {
  /** @description Guarded page carrying configuration for every slot. */
  @uipage({ path: 'one', model: 'ReaderModel', page: { title: 'T' } })
  @uiguard({ requires: 'one.view' }, true, {
    canActivate: activateGuard,
    canActivateChild: activateChildGuard,
    canMatch: matchGuard,
    canDeactivate: deactivateGuard,
  })
  one!: unknown;
}

describe('ui route decorators contract', () => {
  it('records uiroutes name and props and lists uipage fields in declaration order with their reflected type', () => {
    expect(RouteKeys).toEqual({
      REFLECT: 'ui',
      ROUTES: 'uiroutes',
      PAGE: 'uipage',
      GUARD: 'uiguard',
    });
    expect(RouteActivationHandlerKeys).toEqual({
      canActivate: 'uicanactivate',
      canActivateChild: 'uicanactivatechild',
      canMatch: 'uicanmatch',
      canDeactivate: 'uicandeactivate',
    });
    expect(DEFAULT_INHERIT_KEYS).toEqual([
      'blockOperations',
      'canActivate',
      'canDeactivate',
      'runGuardsAndResolvers',
      'requires',
    ]);
    expect(uiRoutesOf(DemoRoutes)).toEqual({
      name: 'DemoRoutes',
      props: { label: 'app' },
    });
    expect(uiRoutePropertiesOf(DemoRoutes)).toEqual(['first', 'second', 'third']);
    const entries = uiPagesOf(DemoRoutes);
    expect(entries.map((entry) => entry.prop)).toEqual([
      'first',
      'second',
      'third',
    ]);
    expect(entries[0].type).toBe(PageStub);
    expect(entries[1].type).toBe(Object);
    expect(uiPageOf(DemoRoutes, 'first')).toEqual({ path: 'first' });
    expect(uiPageOf(GuardedRoutes, 'plain')?.path).toBe('plain');
  });

  it('records uiguard props and inheritKeys defaulting omitted inheritKeys to true', () => {
    expect(uiGuardOf(GuardedRoutes, 'plain')).toEqual({
      props: { roles: ['reader'], requires: 'reports.view' },
      inheritKeys: true,
    });
    expect(uiGuardOf(GuardedRoutes, 'explicit')).toEqual({
      props: { roles: ['admin'] },
      inheritKeys: ['roles'],
    });
    expect(uiGuardOf(GuardedRoutes, 'reset')).toEqual({
      props: {},
      inheritKeys: false,
    });
    expect(uiGuardOf(DemoRoutes, 'plain')).toBeUndefined();
    expect(uiRouteDecorationOf(GuardedRoutes, 'plain', 'uiguard')).toEqual(
      uiGuardOf(GuardedRoutes, 'plain')
    );
  });

  it('accepts a bare function or guard class as canActivate and delegates each slot decorator to uiguard', () => {
    expect(uiCanActivateOf(SlotRoutes, 'bareFn')).toBe(activateGuard);
    expect(uiCanActivateOf(SlotRoutes, 'bareClass')).toBe(GuardClass);

    expect(uiCanActivateOf(SlotRoutes, 'slots')).toBe(activateGuard);
    expect(uiCanActivateChildOf(SlotRoutes, 'slots')).toBe(activateChildGuard);
    expect(uiCanMatchOf(SlotRoutes, 'slots')).toBe(matchGuard);
    expect(uiCanDeactivateOf(SlotRoutes, 'slots')).toBe(deactivateGuard);

    expect(uiCanActivateOf(SlotRoutes, 'decorators')).toBe(activateGuard);
    expect(uiCanActivateChildOf(SlotRoutes, 'decorators')).toBe(
      activateChildGuard
    );
    expect(uiCanMatchOf(SlotRoutes, 'decorators')).toBe(matchGuard);
    expect(uiCanDeactivateOf(SlotRoutes, 'decorators')).toBe(deactivateGuard);
    expect(uiCanActivateChildOf(SlotRoutes, 'bareFn')).toBeUndefined();
    expect(uiGuardOf(SlotRoutes, 'bareFn')).toBeUndefined();
  });

  it('reads guard slot callbacks and page configuration through the route readers', () => {
    expect(uiRoutesOf(ReaderRoutes)).toEqual({
      name: 'ReaderRoutes',
      props: undefined,
    });
    expect(uiRoutePropertiesOf(ReaderRoutes)).toEqual(['one']);
    const decorations = uiRouteDecorationOf(
      ReaderRoutes,
      'one'
    ) as unknown as Record<string, unknown>;
    expect(Object.keys(decorations).sort()).toEqual([
      'uicanactivate',
      'uicanactivatechild',
      'uicandeactivate',
      'uicanmatch',
      'uiguard',
      'uipage',
    ]);
    expect(uiPageOf(ReaderRoutes, 'one')).toEqual({
      path: 'one',
      model: 'ReaderModel',
      page: { title: 'T' },
    });
    expect(uiPagesOf(ReaderRoutes)).toEqual([
      {
        prop: 'one',
        config: { path: 'one', model: 'ReaderModel', page: { title: 'T' } },
        type: Object,
      },
    ]);
    expect(uiGuardOf(ReaderRoutes, 'one')).toEqual({
      props: { requires: 'one.view' },
      inheritKeys: true,
    });
    expect(uiCanActivateOf(ReaderRoutes, 'one')).toBe(activateGuard);
    expect(uiCanActivateChildOf(ReaderRoutes, 'one')).toBe(
      activateChildGuard
    );
    expect(uiCanMatchOf(ReaderRoutes, 'one')).toBe(matchGuard);
    expect(uiCanDeactivateOf(ReaderRoutes, 'one')).toBe(deactivateGuard);
    expect(uiRouteDecorationOf(ReaderRoutes, 'one', 'missing')).toBeUndefined();
  });
});
