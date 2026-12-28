/**
 * @module engine/RgxNodeView
 * @description Renders one render-tree node with its registered component.
 * @summary Passes the node's snapshot props, the `node` prop and the node's children, attaches
 * the node to its session in an effect and mirrors the hidden state onto the root element.
 */
import React, { useEffect, useSyncExternalStore } from "react";
import type { ComponentType } from "react";
import { InternalError } from "@decaf-ts/db-decorators";
import { RgxComponentRegistry } from "./ComponentRegistry.js";
import type { IRgxNode, IRgxNodeProps } from "./interfaces.js";
import type { KeyValue } from "./types.js";

function NodeViewInner({ node }: { node: IRgxNode }): React.ReactElement {
  const snapshot = useSyncExternalStore(
    node.subscribe,
    node.getSnapshot,
    node.getSnapshot
  ) as KeyValue;
  const hidden =
    ((snapshot["visibility"] as KeyValue | undefined)?.["hidden"] ?? false) ===
    true;

  useEffect(() => {
    return node.session.attach(node);
  }, [node]);

  useEffect(() => {
    const el = node.element;
    if (!el) return;
    if (hidden) el.setAttribute("hidden", "");
    else el.removeAttribute("hidden");
  }, [node, hidden, snapshot]);

  const component =
    (node as unknown as { componentType?: ComponentType }).componentType ??
    RgxComponentRegistry.get(node.tag);
  if (!component) {
    throw new InternalError(`No Component registered under ${node.tag}`);
  }
  const Component = component as ComponentType<KeyValue>;
  const props: KeyValue = { ...snapshot, node, ref: node.ref };
  const children = node.children.map((child) => (
    <RgxNodeView key={child.id} node={child} />
  ));
  return <Component {...props}>{children}</Component>;
}

/**
 * @description Renders a node of a render tree through its registered component.
 * @param {IRgxNodeProps} props - Node to render.
 * @return {React.ReactElement | null} The rendered component, or `null` without a node.
 * @memberOf module:for-react
 */
export function RgxNodeView({ node }: IRgxNodeProps): React.ReactElement | null {
  if (!node) return null;
  return <NodeViewInner node={node} />;
}
