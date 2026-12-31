/**
 * @module tests/unit/components/visible-when.spec
 * @description Proves the `DecafVisibleWhen` contract: provider rule merging, synchronous and
 * asynchronous rule outcomes, the else branch, missing rule warnings, the no-provider default,
 * rule context values, re-evaluation and stale Promise discard, denied mounts, unmount cleanup
 * and server rendering without `window`.
 */
import React, { useEffect } from "react";
import { act, render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { getLogger } from "../../../src/lib/for-react-common";
import { DecafVisibleWhen } from "../../../src/lib/directives/visible-when/DecafVisibleWhen";
import {
  DEFAULT_ACCESS_RULE,
  RgxAccessRulesProvider,
  useRgxAccessRules,
  type AccessRules,
} from "../../../src/lib/directives/visible-when/config";

function withRules(rules: AccessRules, element: React.ReactNode): React.ReactElement {
  return <RgxAccessRulesProvider rules={rules}>{element}</RgxAccessRulesProvider>;
}

describe("DecafVisibleWhen", () => {
  it("merges provider levels by name with the nearest level winning", () => {
    let seen: AccessRules | undefined;
    function Probe(): null {
      seen = useRgxAccessRules();
      return null;
    }
    render(
      <RgxAccessRulesProvider
        rules={{ app: () => true, shared: () => false, override: () => false }}
      >
        <RgxAccessRulesProvider
          rules={{ component: () => true, override: () => true, shared: () => false }}
        >
          <Probe />
        </RgxAccessRulesProvider>
      </RgxAccessRulesProvider>
    );
    expect(seen).toBeDefined();
    expect(Object.keys(seen as AccessRules).sort()).toEqual([
      "app",
      "component",
      "override",
      "shared",
    ]);
    expect((seen as AccessRules).app({ requires: undefined })).toBe(true);
    expect((seen as AccessRules).component({ requires: undefined })).toBe(true);
    expect((seen as AccessRules).override({ requires: undefined })).toBe(true);
  });

  it("supports the default rule name when rule is omitted", () => {
    expect(DEFAULT_ACCESS_RULE).toBe("default");
    const rule = jest.fn(() => true);
    const { container } = render(
      withRules(
        { default: rule },
        <DecafVisibleWhen requires="items.read">
          <span>Default rule content</span>
        </DecafVisibleWhen>
      )
    );
    expect(rule).toHaveBeenCalledTimes(1);
    expect(container.textContent).toBe("Default rule content");
  });

  it("renders children when the rule allows synchronously", () => {
    const { container } = render(
      withRules(
        { default: () => true },
        <DecafVisibleWhen requires="items.read">
          <span>Allowed content</span>
        </DecafVisibleWhen>
      )
    );
    expect(container.textContent).toBe("Allowed content");
  });

  it("renders the else branch when the rule denies", () => {
    const { container } = render(
      withRules(
        { default: () => false },
        <DecafVisibleWhen requires="items.read" else={<span>Access denied</span>}>
          <span>Allowed content</span>
        </DecafVisibleWhen>
      )
    );
    expect(container.textContent).toBe("Access denied");
  });

  it("renders nothing when denied without an else branch", () => {
    const { container } = render(
      withRules(
        { default: () => false },
        <DecafVisibleWhen requires="items.read">
          <span>Allowed content</span>
        </DecafVisibleWhen>
      )
    );
    expect(container.textContent).toBe("");
  });

  it("renders children when no rules provider exists", () => {
    const { container } = render(
      <DecafVisibleWhen requires="items.read">
        <span>Open content</span>
      </DecafVisibleWhen>
    );
    expect(container.textContent).toBe("Open content");
  });

  it("hides and warns when the named rule is missing", () => {
    const proto = Object.getPrototypeOf(getLogger(DecafVisibleWhen)) as {
      warn: (...args: unknown[]) => void;
    };
    const warn = jest.spyOn(proto, "warn").mockImplementation(() => undefined);
    try {
      const { container } = render(
        withRules(
          { default: () => true },
          <DecafVisibleWhen rule="missing" requires="items.read">
            <span>Allowed content</span>
          </DecafVisibleWhen>
        )
      );
      expect(container.textContent).toBe("");
      expect(warn).toHaveBeenCalledWith(expect.stringContaining("'missing'"));
    } finally {
      warn.mockRestore();
    }
  });

  it("renders nothing while an async rule is pending and follows its resolution", async () => {
    let allowRule: (value: boolean) => void = () => undefined;
    const allow = jest.fn(
      (): Promise<boolean> =>
        new Promise<boolean>((resolve) => {
          allowRule = resolve;
        })
    );
    const allowed = render(
      withRules(
        { default: allow },
        <DecafVisibleWhen requires="items.read" else={<span>Denied</span>}>
          <span>Allowed</span>
        </DecafVisibleWhen>
      )
    );
    expect(allowed.container.textContent).toBe("");
    await act(async () => {
      allowRule(true);
    });
    expect(allowed.container.textContent).toBe("Allowed");
    expect(allow).toHaveBeenCalledTimes(1);

    let denyRule: (value: boolean) => void = () => undefined;
    const deny = jest.fn(
      (): Promise<boolean> =>
        new Promise<boolean>((resolve) => {
          denyRule = resolve;
        })
    );
    const denied = render(
      withRules(
        { default: deny },
        <DecafVisibleWhen requires="items.read" else={<span>Denied</span>}>
          <span>Allowed</span>
        </DecafVisibleWhen>
      )
    );
    expect(denied.container.textContent).toBe("");
    await act(async () => {
      denyRule(false);
    });
    expect(denied.container.textContent).toBe("Denied");
    expect(deny).toHaveBeenCalledTimes(1);
  });

  it("passes requires operation route and data to the rule", () => {
    const rule = jest.fn(() => true);
    render(
      withRules(
        { check: rule },
        <DecafVisibleWhen
          rule="check"
          requires="items.manage"
          operation="delete"
          data={{ scope: "row" }}
        >
          <span>Allowed</span>
        </DecafVisibleWhen>
      )
    );
    expect(rule).toHaveBeenCalledTimes(1);
    const context = rule.mock.calls[0][0] as Record<string, unknown>;
    expect(context).toEqual({
      requires: "items.manage",
      operation: "delete",
      route: undefined,
      data: { scope: "row" },
    });
    expect(Object.prototype.hasOwnProperty.call(context, "route")).toBe(true);
  });

  it("re-evaluates on input change and discards a stale promise", async () => {
    const resolvers: Array<(value: boolean) => void> = [];
    const rule = jest.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolvers.push(resolve);
        })
    );
    const wrap = (requires: string): React.ReactElement =>
      withRules(
        { default: rule },
        <DecafVisibleWhen requires={requires}>
          <span>Allowed</span>
        </DecafVisibleWhen>
      );
    const { container, rerender } = render(wrap("first"));
    expect(container.textContent).toBe("");
    rerender(wrap("second"));
    expect(resolvers.length).toBeGreaterThanOrEqual(2);
    expect(container.textContent).toBe("");
    await act(async () => {
      resolvers[resolvers.length - 1](true);
    });
    expect(container.textContent).toBe("Allowed");
    await act(async () => {
      resolvers[0](false);
    });
    expect(container.textContent).toBe("Allowed");
  });

  it("evaluates the rule once per input state and handles a rejected async rule", async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown): void => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);
    try {
      let rejectRule: (reason?: unknown) => void = () => undefined;
      const rule = jest.fn(
        () =>
          new Promise<boolean>((_, reject) => {
            rejectRule = reject;
          })
      );
      const rules: AccessRules = { default: rule };
      const tree = (requires: string): React.ReactElement =>
        withRules(
          rules,
          <DecafVisibleWhen requires={requires} else={<span>Denied</span>}>
            <span>Allowed</span>
          </DecafVisibleWhen>
        );
      const { container, rerender } = render(tree("first"));
      expect(rule).toHaveBeenCalledTimes(1);
      rerender(tree("first"));
      expect(rule).toHaveBeenCalledTimes(1);
      rerender(tree("second"));
      expect(rule).toHaveBeenCalledTimes(2);
      await act(async () => {
        rejectRule(new Error("rule backend failed"));
      });
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
      });
      expect(container.textContent).toBe("Denied");
      expect(rule).toHaveBeenCalledTimes(2);
      expect(unhandled).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });

  it("never mounts children while denied", () => {
    const onMount = jest.fn();
    function Child(): React.ReactElement {
      useEffect(() => {
        onMount();
      }, []);
      return <span>Denied child</span>;
    }
    const { container } = render(
      withRules(
        { default: () => false },
        <DecafVisibleWhen requires="items.read">
          <Child />
        </DecafVisibleWhen>
      )
    );
    expect(onMount).not.toHaveBeenCalled();
    expect(container.textContent).toBe("");
  });

  it("stops pending work on unmount", async () => {
    let resolveRule: (value: boolean) => void = () => undefined;
    const rule = jest.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveRule = resolve;
        })
    );
    const error = jest.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const { container, unmount } = render(
        withRules(
          { default: rule },
          <DecafVisibleWhen requires="items.read">
            <span>Allowed</span>
          </DecafVisibleWhen>
        )
      );
      expect(container.textContent).toBe("");
      unmount();
      await act(async () => {
        resolveRule(true);
      });
      expect(container.textContent).toBe("");
      expect(error).not.toHaveBeenCalled();
    } finally {
      error.mockRestore();
    }
  });

  it("follows an observable-like rule and unsubscribes on unmount", () => {
    let emit: (value: boolean) => void = () => undefined;
    const unsubscribe = jest.fn();
    const observable = {
      subscribe(observer: { next?: (value: boolean) => void }) {
        emit = observer.next ?? (() => undefined);
        return { unsubscribe };
      },
    };
    const { container, unmount } = render(
      withRules(
        { default: () => observable },
        <DecafVisibleWhen requires="items.read" else={<span>Denied</span>}>
          <span>Allowed</span>
        </DecafVisibleWhen>
      )
    );
    expect(container.textContent).toBe("");
    act(() => emit(true));
    expect(container.textContent).toBe("Allowed");
    act(() => emit(false));
    expect(container.textContent).toBe("Denied");
    unmount();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });

  it("hides children when an observable-like rule errors", () => {
    let fail: (error: unknown) => void = () => undefined;
    const observable = {
      subscribe(observer: { error?: (error: unknown) => void }) {
        fail = observer.error ?? (() => undefined);
        return () => undefined;
      },
    };
    const { container } = render(
      withRules(
        { default: () => observable },
        <DecafVisibleWhen requires="items.read" else={<span>Denied</span>}>
          <span>Allowed</span>
        </DecafVisibleWhen>
      )
    );
    expect(container.textContent).toBe("");
    act(() => fail(new Error("policy failed")));
    expect(container.textContent).toBe("Denied");
  });

  it("renders on the server without window", () => {
    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const allowed = renderToStaticMarkup(
        withRules(
          { default: () => true },
          <DecafVisibleWhen requires="items.read">
            <span>Allowed content</span>
          </DecafVisibleWhen>
        )
      );
      expect(allowed).toContain("Allowed content");
      const denied = renderToStaticMarkup(
        withRules(
          { default: () => false },
          <DecafVisibleWhen requires="items.read" else={<span>Denied content</span>}>
            <span>Allowed content</span>
          </DecafVisibleWhen>
        )
      );
      expect(denied).toContain("Denied content");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });
});
