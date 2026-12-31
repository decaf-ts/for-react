/**
 * @module builders/model/model-builder-context
 * @description React context marking a nested model builder.
 * @summary Replaces the Angular `MODEL_BUILDER_PARENT` DI token (`skipSelf`): a
 * {@link DecafModelBuilder} wrapped in this provider is a nested child builder, hides its build
 * button and auto-builds on every configuration change. The diagrams host wrapper shares the
 * `ngx-decaf-model-builder` tag, so detection must not walk the DOM.
 */
import { createContext } from "react";

/**
 * @description Context value set by a parent {@link DecafModelBuilder} around its subtree.
 * @summary `true` when a builder renders inside another builder.
 * @memberOf module:builders/model/model-builder-context
 */
export const ModelBuilderParentContext = createContext<boolean>(false);
