import { copyFileSync, createReadStream, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";
import swc from "unplugin-swc";

const rootDir = dirname(fileURLToPath(import.meta.url));
const iconsSprite = resolve(rootDir, "src/assets/icons-sprites.svg");

/**
 * Serves and emits the Tabler SVG sprite at `/assets/icons-sprites.svg` so the
 * demo shell icons resolve in dev and in the built `dist-demo` output, matching
 * the Storybook static asset mapping.
 */
function demoIconsSprite(): Plugin {
  return {
    name: "for-react-demo-icons-sprite",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split("?")[0] === "/assets/icons-sprites.svg") {
          res.setHeader("Content-Type", "image/svg+xml");
          createReadStream(iconsSprite).pipe(res);
          return;
        }
        next();
      });
    },
    writeBundle() {
      const output = resolve(rootDir, "dist-demo/assets");
      mkdirSync(output, { recursive: true });
      copyFileSync(iconsSprite, resolve(output, "icons-sprites.svg"));
    },
  };
}

export default defineConfig({
  plugins: [
    tailwindcss(),
    swc.vite({
      tsconfigFile: false,
      jsc: {
        target: "es2022",
        parser: {
          syntax: "typescript",
          tsx: true,
          decorators: true,
          dynamicImport: true,
        },
        transform: {
          legacyDecorator: true,
          decoratorMetadata: true,
          react: {
            runtime: "automatic",
            development: false,
          },
        },
      },
    }),
    demoIconsSprite(),
  ],
  build: {
    outDir: "dist-demo",
    emptyOutDir: true,
    sourcemap: true,
    rollupOptions: {
      external: [/^elkjs(\/|$)/],
    },
  },
  server: {
    host: "0.0.0.0",
    port: 8111,
    strictPort: false,
  },
  preview: {
    host: "0.0.0.0",
    port: 8111,
  },
});
