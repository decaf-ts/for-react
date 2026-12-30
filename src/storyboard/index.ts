/**
 * @namespace storyboard
 * @description Named `./storyboard` subpath export of `@decaf-ts/for-react`.
 * @summary Guided storyboard tutorial entry re-exporting the public surface from
 * `public-api.ts` with no side effects: importing this subpath never registers a tag or mutates
 * host state. Hosts call `registerStoryboardComponents()` explicitly when the rendering engine
 * must resolve the `ngx-decaf-storyboard-tutorial` selector. The surface exposes the
 * {@link DecafStoryboardTutorial} host component, the {@link StoryboardTutorialService}
 * singleton, factory and hooks, the framework-agnostic {@link StoryboardTutorialEngine}, and the
 * pluggable focus/message strategies with their serialization helpers.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
