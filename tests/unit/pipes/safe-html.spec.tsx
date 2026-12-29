import React from "react";
import { render } from "@testing-library/react";
import {
  DecafSafeHtml,
  safeHref,
  safeHtml,
  safeImageSrc,
  sanitizeHtmlContent,
} from "../../../src/lib/pipes/safe-html";

describe("safeHtml", () => {
  it("safeHtml sanitizes hostile markup and keeps benign markup", () => {
    const hostile =
      '<b>bold</b><script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">x</a>';
    const result = safeHtml(hostile).__html;
    expect(result).toContain("<b>bold</b>");
    expect(result).not.toContain("<script");
    expect(result).not.toContain("onerror");
    expect(result).not.toContain("javascript:");
    expect(safeHtml("<b>x</b>")).toEqual({ __html: "<b>x</b>" });
  });

  it("renders sanitized markup on the configured element with className", () => {
    const { container } = render(
      <DecafSafeHtml
        as="div"
        className="box"
        value='<p class="ok">Hi</p><script>alert(1)</script>'
      />
    );
    const host = container.querySelector("div.box");
    expect(host).not.toBeNull();
    expect(host?.querySelector("p.ok")?.textContent).toBe("Hi");
    expect(host?.querySelector("script")).toBeNull();

    const { container: spanContainer } = render(
      <DecafSafeHtml value="<i>plain</i>" />
    );
    const span = spanContainer.querySelector("span");
    expect(span?.querySelector("i")?.textContent).toBe("plain");
  });
});

describe("sanitizeHtmlContent", () => {
  it("strips blocked elements and attributes while keeping benign markup", () => {
    const payload = [
      "<b>bold</b>",
      "<script>alert(1)</script>",
      "<style>body{}</style>",
      '<iframe src="https://x"></iframe>',
      "<object></object>",
      "<embed>",
      "<form><input></form>",
      "<animate></animate>",
      "<x:y></x:y>",
      '<a href="/ok" onclick="alert(1)" formaction="javascript:alert(1)" srcdoc="x">link</a>',
      '<span style="color:red" onmouseover="x()">styled</span>',
      '<span style="background:expression(alert(1))">bad</span>',
      '<img src="javascript:alert(1)" onerror="x()">',
    ].join("");

    const result = sanitizeHtmlContent(payload);
    expect(result).toContain("<b>bold</b>");
    expect(result).toContain('href="/ok"');
    expect(result).toContain('style="color:red"');
    expect(result).toContain(">styled</span>");
    expect(result).not.toContain("<script");
    expect(result).not.toContain("<style");
    expect(result).not.toContain("<iframe");
    expect(result).not.toContain("<object");
    expect(result).not.toContain("<embed");
    expect(result).not.toContain("<form");
    expect(result).not.toContain("<animate");
    expect(result).not.toContain("onclick");
    expect(result).not.toContain("onmouseover");
    expect(result).not.toContain("onerror");
    expect(result).not.toContain("formaction");
    expect(result).not.toContain("srcdoc");
    expect(result).not.toContain("expression");
    expect(result).not.toContain("javascript:");
  });
});

describe("safeHref and safeImageSrc", () => {
  it("safeHref and safeImageSrc enforce the url scheme allowlist", () => {
    expect(safeHref("https://example.com")).toBe("https://example.com");
    expect(safeHref("http://example.com/a")).toBe("http://example.com/a");
    expect(safeHref("/relative/path")).toBe("/relative/path");
    expect(safeHref("#fragment")).toBe("#fragment");
    expect(safeHref("  https://example.com  ")).toBe("https://example.com");
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("vbscript:msgbox(1)")).toBeNull();
    expect(safeHref("data:text/html,<b>x</b>")).toBeNull();
    expect(safeHref("data:image/png;base64,AAAA")).toBeNull();
    expect(safeHref("https://example.com/\npath")).toBeNull();
    expect(safeHref("")).toBeNull();
    expect(safeHref(null)).toBeNull();

    expect(safeImageSrc("data:image/png;base64,AAAA")).toBe(
      "data:image/png;base64,AAAA"
    );
    expect(safeImageSrc("data:text/html,<b>x</b>")).toBeNull();
    expect(safeImageSrc("https://example.com/a.png")).toBe(
      "https://example.com/a.png"
    );
    expect(safeImageSrc("/img/a.png")).toBe("/img/a.png");
    expect(safeImageSrc("javascript:alert(1)")).toBeNull();
  });
});
