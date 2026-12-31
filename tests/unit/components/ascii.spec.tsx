/**
 * @module tests/unit/components/ascii.spec
 * @description Proves the ascii entry contract: the `<pre>`/`<canvas>` surface choice, direct and
 * named pieces, the `mono` fallback, accessible naming, the banner builder, invalid options,
 * theme override and tag registration.
 */
import React from "react";
import { render, waitFor } from "@testing-library/react";
import { DecafAscii } from "../../../src/ascii/components/ascii/DecafAscii";
import { DecafAsciiBanner } from "../../../src/ascii/components/ascii-banner/DecafAsciiBanner";
import { asciiTheme } from "../../../src/ascii/components/ascii/theme";
import { asciiBannerTheme } from "../../../src/ascii/components/ascii-banner/theme";
import { registerAsciiComponents } from "../../../src/ascii/register-ascii";
import { RgxRenderingEngine } from "../../../src/lib/engine/RgxRenderingEngine";
import { cellWidth } from "../../../src/ascii/width";
import { isPiece } from "../../../src/ascii/library";
import type { Piece } from "../../../src/ascii/types";

const TEXT_PIECE: Piece = {
  meta: { name: "text sample", category: "type", cols: 5, rows: 1, fps: 0 },
  default: () => () => "hello",
};

const CANVAS_PIECE: Piece = {
  meta: {
    name: "canvas sample",
    category: "data",
    cols: 2,
    rows: 1,
    fps: 0,
    palette: ["#f97316"],
    cell: 2,
  },
  default: () => () => "ab",
};

class FakeResizeObserver {
  observe(): void {}
  disconnect(): void {}
}

beforeAll(() => {
  (globalThis as Record<string, unknown>).ResizeObserver = FakeResizeObserver;
  HTMLCanvasElement.prototype.getContext = (() => ({
    fillStyle: "",
    font: "",
    textAlign: "",
    textBaseline: "",
    fillRect: () => {},
    clearRect: () => {},
    drawImage: () => {},
    fillText: () => {},
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    rect: () => {},
    clip: () => {},
  })) as unknown as typeof HTMLCanvasElement.prototype.getContext;
});

afterAll(() => {
  delete (globalThis as Record<string, unknown>).ResizeObserver;
});

describe("ascii entry", () => {
  it("renders a text piece in a pre with role img and accessible name", () => {
    const { container } = render(<DecafAscii piece={TEXT_PIECE} fps={0} />);
    const pre = container.querySelector("pre");
    expect(pre).not.toBeNull();
    expect(pre?.getAttribute("role")).toBe("img");
    expect(pre?.getAttribute("aria-label")).toBe("text sample");
    expect(pre?.textContent).toBe("hello");
    expect(pre?.className).toContain("whitespace-pre");
    expect(pre?.className).toContain(asciiTheme.root);
  });

  it("renders a palette piece on a canvas with the page width", () => {
    const { container } = render(<DecafAscii piece={CANVAS_PIECE} fps={0} />);
    const canvas = container.querySelector("canvas");
    expect(canvas).not.toBeNull();
    expect(canvas?.getAttribute("role")).toBe("img");
    expect(canvas?.className).toContain(asciiTheme.canvas);
  });

  it("forces a palette piece into a pre when mono", () => {
    const { container } = render(<DecafAscii piece={CANVAS_PIECE} mono fps={0} />);
    expect(container.querySelector("canvas")).toBeNull();
    expect(container.querySelector("pre")?.textContent).toBe("ab");
  });

  it("renders nothing for an unknown piece name or an empty piece", () => {
    const unknown = render(<DecafAscii piece="not-a-piece" />);
    expect(unknown.container.querySelector("pre, canvas")).toBeNull();
    const empty = render(<DecafAscii piece={null} />);
    expect(empty.container.querySelector("pre, canvas")).toBeNull();
  });

  it("loads a named piece lazily and renders it", async () => {
    expect(isPiece("box-frames")).toBe(true);
    const { container } = render(<DecafAscii piece="box-frames" fps={0} />);
    await waitFor(() => {
      expect(container.querySelector("pre")?.textContent?.length ?? 0).toBeGreaterThan(0);
    });
  });

  it("supports a theme override through the theme prop", () => {
    const { container } = render(
      <DecafAscii piece={TEXT_PIECE} fps={0} theme={{ root: "block custom-root" }} />
    );
    expect(container.querySelector("pre")?.className).toContain("custom-root");
  });

  it("renders a banner in a pre and exposes its accessible name", () => {
    const { container } = render(
      <DecafAsciiBanner text="HI" effect="still" fps={0} />
    );
    const wrapper = container.querySelector("div");
    expect(wrapper?.className).toContain(asciiBannerTheme.root);
    const pre = container.querySelector("pre");
    expect(pre?.getAttribute("aria-label")).toBe("HI");
    expect(pre?.textContent?.length ?? 0).toBeGreaterThan(0);
  });

  it("warns and renders nothing when banner options are invalid", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);
    const { container } = render(
      <DecafAsciiBanner text="DECAF" font={"missing" as never} />
    );
    expect(container.querySelector("div, pre, canvas")).toBeNull();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });

  it("reports full-width characters through cellWidth", () => {
    expect(cellWidth("a".charCodeAt(0))).toBe(1);
    expect(cellWidth("新".charCodeAt(0))).toBe(2);
  });

  it("registers both components under their ngx tags", () => {
    registerAsciiComponents();
    expect(RgxRenderingEngine.components("ngx-decaf-ascii").component).toBe(
      DecafAscii
    );
    expect(
      RgxRenderingEngine.components("ngx-decaf-ascii-banner").component
    ).toBe(DecafAsciiBanner);
  });
});
