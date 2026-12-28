/** @jest-environment node */
/**
 * @module tests/unit/engine/core/server.spec
 * @description Server rendering of a render tree without a DOM (slice S5).
 */
import React from "react";
import { renderToString } from "react-dom/server";
import { RgxNodeView } from "../../../../src/lib/engine/RgxNodeView";
import { useRenderTree } from "../../../../src/lib/hooks/useRenderTree";
import type { IRgxRenderRequest } from "../../../../src/lib/engine/interfaces";
import type { ReactFieldDefinition } from "../../../../src/lib/engine/types";
import {
  registerCoreFixtures,
  TEST_FIELD_TAG,
  TEST_LAYOUT_TAG,
} from "../support/fixtures";

registerCoreFixtures();

function ServerHost({
  request,
}: {
  request: IRgxRenderRequest;
}): React.ReactElement | null {
  const { root } = useRenderTree(request);
  return root ? <RgxNodeView node={root} /> : null;
}

function field(
  name: string,
  label: string,
  extra: Record<string, unknown> = {}
): ReactFieldDefinition {
  return {
    tag: TEST_FIELD_TAG,
    props: { name, label, type: "text", ...extra },
  } as unknown as ReactFieldDefinition;
}

describe("server rendering", () => {
  it("renders a tree on the server without window", () => {
    expect(typeof window).toBe("undefined");
    expect(typeof document).toBe("undefined");
    const request: IRgxRenderRequest = {
      id: "server-render",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          field("alpha", "Alpha label"),
          field("beta", "Beta label"),
          field("hidden", "Hidden label", {
            visibility: { hidden: true },
          }),
        ],
      },
    };
    const html = renderToString(<ServerHost request={request} />);
    expect(html).toContain("Alpha label");
    expect(html).toContain("Beta label");
    expect(html).not.toContain("Hidden label");
  });

  it("renders the hidden attribute of an included hidden field on the server", () => {
    const request: IRgxRenderRequest = {
      id: "server-hidden",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [
          field("shown", "Shown label"),
          field("included", "Included label", {
            visibility: { hidden: true },
            includeHidden: true,
          }),
        ],
      },
    };
    const html = renderToString(<ServerHost request={request} />);
    const included = /<div[^>]*data-name="included"[^>]*>/.exec(html)?.[0] ?? "";
    expect(included).toBeTruthy();
    expect(included).toMatch(/\shidden(=""|\s|\/|>)/);
    expect(html).toContain("Included label");
    const shown = /<div[^>]*data-name="shown"[^>]*>/.exec(html)?.[0] ?? "";
    expect(shown).toBeTruthy();
    expect(shown).not.toMatch(/\shidden(=""|\s|\/|>)/);
  });
});
