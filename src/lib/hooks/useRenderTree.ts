/**
 * @module hooks/useRenderTree
 * @description React hook owning the render tree of a request.
 * @summary Keeps the built tree while the request fields stay equal, rebuilds the tree when the
 * model, operation, tag, handlers or globals change and mounts the session in an effect.
 */
import { useEffect, useRef } from "react";
import { getRgxRenderingEngine } from "../engine/RgxRenderingEngine.js";
import type {
  IRgxRenderRequest,
  IRgxRenderResult,
} from "../engine/interfaces.js";

function valuesEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b) return false;
  if (a === null || b === null) return false;
  if (typeof a !== "object") return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b)) return false;
    if (a.length !== b.length) return false;
    return a.every((entry, index) => valuesEqual(entry, b[index]));
  }
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keys = new Set([...Object.keys(objA), ...Object.keys(objB)]);
  for (const key of keys) {
    if (!valuesEqual(objA[key], objB[key])) return false;
  }
  return true;
}

function requestsEqual(
  a: IRgxRenderRequest | undefined,
  b: IRgxRenderRequest
): boolean {
  if (!a) return false;
  if (a === b) return true;
  if (a.id !== b.id || a.operation !== b.operation) return false;
  if (!valuesEqual(a.tag, b.tag)) return false;
  if (!valuesEqual(a.handlers, b.handlers)) return false;
  if (!valuesEqual(a.globals, b.globals)) return false;
  if (a.source.kind !== b.source.kind) return false;
  if (a.source.kind === "model") {
    return a.source.model === (b.source as { model?: unknown }).model;
  }
  const other = b.source as {
    component?: unknown;
    props?: unknown;
    children?: unknown;
  };
  return (
    a.source.component === other.component &&
    valuesEqual(a.source.props, other.props) &&
    valuesEqual(a.source.children, other.children)
  );
}

/**
 * @description Builds and owns the render tree of a request.
 * @param {IRgxRenderRequest} request - Normalized render request.
 * @return {IRgxRenderResult} The session and its root node.
 * @memberOf module:for-react
 */
export function useRenderTree(request: IRgxRenderRequest): IRgxRenderResult {
  const holder = useRef<{
    request: IRgxRenderRequest;
    result: IRgxRenderResult;
  } | null>(null);
  if (!holder.current || !requestsEqual(holder.current.request, request)) {
    const result = getRgxRenderingEngine().renderRequest(request);
    holder.current = { request, result };
  }
  const result = holder.current.result;
  useEffect(() => {
    (result.session as unknown as { sink?: IRgxRenderRequest["sink"] }).sink =
      request.sink;
  }, [result.session, request.sink]);
  useEffect(() => {
    const cleanup = result.session.mount();
    return () => {
      cleanup();
    };
  }, [result.session]);
  return result;
}
