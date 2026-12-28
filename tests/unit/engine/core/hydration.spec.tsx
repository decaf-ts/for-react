/**
 * @module tests/unit/engine/core/hydration.spec
 * @description Hydration of server-rendered tree markup (slice S5).
 */
import React from "react";
import { act } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { hydrateRoot, type Root } from "react-dom/client";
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

function HydrationHost({
  request,
}: {
  request: IRgxRenderRequest;
}): React.ReactElement | null {
  const { root } = useRenderTree(request);
  return root ? <RgxNodeView node={root} /> : null;
}

function field(name: string, label: string): ReactFieldDefinition {
  return {
    tag: TEST_FIELD_TAG,
    props: { name, label, type: "text" },
  } as unknown as ReactFieldDefinition;
}

describe("hydration", () => {
  it("hydrates the server markup without a mismatch", async () => {
    const request: IRgxRenderRequest = {
      id: "hydration-render",
      source: {
        kind: "component",
        component: TEST_LAYOUT_TAG,
        children: [field("alpha", "Alpha label"), field("beta", "Beta label")],
      },
    };
    const html = renderToString(<HydrationHost request={request} />);
    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.appendChild(container);

    const recoverable: unknown[] = [];
    const spy = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, <HydrationHost request={request} />, {
        onRecoverableError: (error) => {
          recoverable.push(error);
        },
      });
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(recoverable).toHaveLength(0);
    expect(spy).not.toHaveBeenCalled();
    if (root) {
      await act(async () => {
        root!.unmount();
      });
    }
    spy.mockRestore();
    container.remove();
  });
});
