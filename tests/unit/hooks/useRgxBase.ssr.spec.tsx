/**
 * @jest-environment node
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { useRgxBase } from "../../../src/lib/hooks/useRgxBase";
import {
  defaultMediaService,
  RgxMediaService,
} from "../../../src/lib/services/RgxMediaService";
import {
  defaultMenuService,
  RgxMenuService,
} from "../../../src/lib/services/RgxMenuService";
import {
  defaultRouterService,
  RgxRouterService,
} from "../../../src/lib/services/RgxRouterService";
import {
  defaultTranslateService,
  RgxTranslateService,
} from "../../../src/lib/services/RgxTranslateService";

function ServerProbe(): React.ReactElement {
  const base = useRgxBase({ name: "RgxList" });
  const defaults =
    base.translate === defaultTranslateService &&
    base.router === defaultRouterService &&
    base.media === defaultMediaService &&
    base.menu === defaultMenuService &&
    base.translate instanceof RgxTranslateService &&
    base.router instanceof RgxRouterService &&
    base.media instanceof RgxMediaService &&
    base.menu instanceof RgxMenuService;
  return (
    <span>
      {defaults ? "defaults" : "missing"}|{String(base.isDarkMode)}|
      {base.colorScheme}|{base.locale}
    </span>
  );
}

describe("useRgxBase on the server", () => {
  it("uses default services outside a provider and renders on the server", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
    const html = renderToStaticMarkup(<ServerProbe />);
    expect(html).toContain("defaults|false|light|");
  });
});
