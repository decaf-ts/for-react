/**
 * @module tests/unit/hooks/useRgxSvg.spec
 * @description Proves the `useRgxSvg` hook: root export, SSR safety, local asset loading,
 * the path allowlist, sanitized markup exposure and stale-result rejection.
 */
import React from "react";
import { act, render, waitFor } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  useRgxSvg,
  type IRgxSvg,
  type IRgxSvgOptions,
} from "../../../src/lib/hooks/useRgxSvg";
import { RgxMediaService } from "../../../src/lib/services/RgxMediaService";

let latest: IRgxSvg | undefined;

function Probe({ options }: { options?: IRgxSvgOptions }) {
  const svg = useRgxSvg(options);
  latest = svg;
  return <div data-testid="host" ref={svg.ref} />;
}

function mockService(
  loadSvg: jest.Mock = jest.fn().mockResolvedValue("")
): RgxMediaService {
  return { loadSvg } as unknown as RgxMediaService;
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

describe("useRgxSvg", () => {
  beforeEach(() => {
    latest = undefined;
  });

  it("returns a ref callback and markup and is exported from the package root", async () => {
    const loadSvg = jest.fn().mockResolvedValue("<svg></svg>");
    render(
      <Probe
        options={{
          path: "/assets/icons/logo.svg",
          mediaService: mockService(loadSvg),
        }}
      />
    );

    expect(typeof latest?.ref).toBe("function");
    expect(typeof latest?.markup).toBe("string");
    const root = await import("../../../src/lib/public-apis");
    expect(root.useRgxSvg).toBe(useRgxSvg);
  });

  it("renders on the server without window", () => {
    const win = (globalThis as unknown as { window?: unknown }).window;
    delete (globalThis as unknown as { window?: unknown }).window;
    try {
      const loadSvg = jest.fn().mockResolvedValue("<svg id='x'></svg>");
      const html = renderToStaticMarkup(
        <Probe
          options={{
            path: "/assets/icons/logo.svg",
            mediaService: mockService(loadSvg),
          }}
        />
      );
      expect(html).toContain('data-testid="host"');
      expect(latest?.markup).toBe("");
      expect(loadSvg).not.toHaveBeenCalled();
    } finally {
      (globalThis as unknown as { window?: unknown }).window = win;
    }
  });

  it("loads a local svg through the media service and exposes the sanitized markup", async () => {
    const loadSvg = jest.fn().mockResolvedValue('<svg id="loaded"></svg>');
    const { getByTestId } = render(
      <Probe
        options={{
          path: "/assets/icons/logo.svg",
          mediaService: mockService(loadSvg),
        }}
      />
    );

    await waitFor(() => expect(latest?.markup).toBe('<svg id="loaded"></svg>'));
    expect(loadSvg).toHaveBeenCalledTimes(1);
    expect(loadSvg).toHaveBeenCalledWith(
      "/assets/icons/logo.svg",
      getByTestId("host")
    );
  });

  it("resolves the element src attribute when no path is given", async () => {
    const loadSvg = jest.fn().mockResolvedValue('<svg id="from-src"></svg>');
    function SrcProbe() {
      const svg = useRgxSvg({ mediaService: mockService(loadSvg) });
      latest = svg;
      return <div data-testid="src-host" ref={svg.ref} src="/assets/icons/arrow.svg" />;
    }
    render(<SrcProbe />);

    await waitFor(() => expect(latest?.markup).toBe('<svg id="from-src"></svg>'));
    expect(loadSvg).toHaveBeenCalledWith(
      "/assets/icons/arrow.svg",
      expect.any(HTMLElement)
    );
  });

  it("rejects empty remote protocol-relative traversal and backslash paths without loading", async () => {
    const rejected = [
      "",
      "https://example.com/icon.svg",
      "//example.com/icon.svg",
      "/assets/../private.svg",
      "assets\\private.svg",
    ];
    for (const path of rejected) {
      const loadSvg = jest.fn().mockResolvedValue("<svg id='bad'></svg>");
      const { unmount } = render(
        <Probe options={{ path, mediaService: mockService(loadSvg) }} />
      );
      await act(async () => {});
      expect([path, loadSvg.mock.calls.length]).toEqual([path, 0]);
      expect(latest?.markup).toBe("");
      unmount();
    }
  });

  it("strips executable markup from a fetched svg and exposes only sanitized markup", async () => {
    const xss = "window.__fa2Executed=true";
    const originalFetch = (globalThis as unknown as { fetch?: typeof fetch }).fetch;
    (globalThis as unknown as { fetch: typeof fetch }).fetch = jest.fn(
      async () => ({
        ok: true,
        status: 200,
        text: async () =>
          `<svg xmlns="http://www.w3.org/2000/svg"><script>${xss}</script><rect width="1" height="1"/><a href="javascript:${xss}"><text>x</text></a></svg>`,
        headers: { get: () => null },
      })
    ) as unknown as typeof fetch;
    const service = new RgxMediaService();
    try {
      const { getByTestId } = render(
        <Probe
          options={{ path: "/assets/icons/logo.svg", mediaService: service }}
        />
      );
      await waitFor(() => expect(latest?.markup).toContain("<rect"));
      const markup = latest?.markup ?? "";
      expect(markup).not.toContain("<script");
      expect(markup.toLowerCase()).not.toContain("javascript:");
      const hostHtml = getByTestId("host").innerHTML;
      expect(hostHtml).toContain("<rect");
      expect(hostHtml).not.toContain("<script");
      expect(hostHtml.toLowerCase()).not.toContain("javascript:");
    } finally {
      service.dispose();
      if (originalFetch) {
        (globalThis as unknown as { fetch: typeof fetch }).fetch = originalFetch;
      } else {
        delete (globalThis as unknown as { fetch?: typeof fetch }).fetch;
      }
    }
  });

  it("ignores a late load result after unmount or a path change", async () => {
    const first = deferred<string>();
    const unmountedLoad = jest.fn().mockReturnValueOnce(first.promise);
    const unmounted = render(
      <Probe
        options={{
          path: "/assets/icons/first.svg",
          mediaService: mockService(unmountedLoad),
        }}
      />
    );
    unmounted.unmount();
    await act(async () => {
      first.resolve('<svg id="stale"></svg>');
      await first.promise;
    });
    expect(latest?.markup).toBe("");

    const second = deferred<string>();
    const third = deferred<string>();
    const loadSvg = jest
      .fn()
      .mockReturnValueOnce(second.promise)
      .mockReturnValueOnce(third.promise);
    const service = mockService(loadSvg);
    const { rerender } = render(
      <Probe options={{ path: "/assets/icons/one.svg", mediaService: service }} />
    );
    rerender(
      <Probe options={{ path: "/assets/icons/two.svg", mediaService: service }} />
    );
    await act(async () => {
      second.resolve('<svg id="old-path"></svg>');
      await second.promise;
    });
    expect(latest?.markup).toBe("");
    await act(async () => {
      third.resolve('<svg id="new-path"></svg>');
      await third.promise;
    });
    expect(latest?.markup).toBe('<svg id="new-path"></svg>');
  });
});
