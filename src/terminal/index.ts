/**
 * @namespace terminal
 * @description Named `./terminal` subpath export of `@decaf-ts/for-react`.
 * @summary Terminal interaction components ported from the for-angular terminal entry: the
 * approval card, the question form, the terminal surface and the xterm-backed emulator, their
 * four type-only themes, the shared payload types and an explicit idempotent registration
 * helper. The emulator loads the framework-neutral `@xterm/xterm` and `@xterm/addon-fit`
 * optional peer packages lazily through a single loader and shows a translated unavailable
 * status when they cannot be resolved. The entry imports no Angular or Ionic runtime and no
 * substitute terminal renderer. Importing this subpath is the only way to load the terminal;
 * hosts that stay on the root entrypoint never evaluate it. Components register explicitly
 * through `registerTerminalComponents()`. The public surface is re-exported from
 * `public-api.ts`.
 * @memberOf module:for-react
 */
export * from "./public-api.js";
