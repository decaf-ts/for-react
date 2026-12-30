#!/usr/bin/env node
// Clean-consumer check: builds lib/, packs the package, extracts the tarball into
// an isolated consumer directory per case, links only the case's allowed peers
// from the repository node_modules and runs `tsc --noEmit` plus a Vite build.
// Offline: no npm install and no registry access.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { basename, join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const nodeModules = join(root, "node_modules");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

const optionalPeers = Object.entries(pkg.peerDependenciesMeta ?? {})
  .filter(([, meta]) => meta?.optional)
  .map(([name]) => name)
  .sort();

const cases = [
  { subpath: ".", peers: [], imports: ["DecafShell", "DecafRenderer", "RgxI18nProvider", "registerDefaultComponents", "toReactRoutes", "renderReactRoutes"] },
  { subpath: "./code-editor", peers: ["@codemirror/*"], imports: ["DecafCodeEditor", "registerCodeEditorComponents"] },
  { subpath: "./gantt", peers: [], imports: ["DecafGantt", "registerGanttComponents"] },
  { subpath: "./diagrams", peers: ["@decaf-ts/as-graph"], imports: ["GraphTranslateService", "GraphRenderer"] },
  { subpath: "./barcode", peers: ["@bwip-js/browser"], imports: ["DecafBarcode", "registerBarcodeComponents"] },
  { subpath: "./math", peers: ["mathlive"], imports: ["DecafMathInput", "registerMathComponents"] },
  { subpath: "./cron", peers: ["cronstrue"], imports: ["DecafCronBuilder", "DecafCronSelectorField", "registerCronComponents"] },
  { subpath: "./calendar", peers: ["date-fns", "react-day-picker"], imports: ["DecafCalendar", "registerCalendarComponents"] },
  { subpath: "./camera", peers: [], imports: ["DecafCamera", "registerCameraComponents"] },
  { subpath: "./scanner", peers: ["@zxing/browser", "@zxing/library"], imports: ["DecafScanner", "registerScannerComponents"] },
  { subpath: "./kanban", peers: [], imports: ["DecafKanbanBoard", "DecafKanbanCard", "DecafKanbanColumn"] },
  { subpath: "./scrum", peers: [], imports: ["DecafSprintSelector", "DecafScrumBacklog", "DecafScrumSprintBoard"] },
  { subpath: "./storyboard", peers: [], imports: ["DecafStoryboardTutorial", "registerStoryboardComponents"] },
  { subpath: "./charts", peers: ["@cortex-js/compute-engine", "echarts"], imports: ["LineChart", "BarChart", "useECharts", "registerChartComponents"] },
  { subpath: "./terminal", peers: ["@xterm/addon-fit", "@xterm/xterm"], imports: ["DecafTerminalEmulator", "registerTerminalComponents"] },
];

const run = (command, args, options = {}) => {
  const result = spawnSync(command, args, { cwd: root, encoding: "utf8", ...options });
  if (result.status !== 0) {
    const detail = [result.stdout, result.stderr].filter(Boolean).join("\n").trim();
    throw new Error(`${command} ${args.join(" ")} failed (exit ${result.status})\n${detail}`);
  }
  return result.stdout.trim();
};

const isPeerAllowed = (name, allowed) =>
  allowed.some((pattern) =>
    pattern.endsWith("/*") ? name.startsWith(pattern.slice(0, -1)) : name === pattern
  );

const linkNodeModules = (caseDir, allowed) => {
  const destModules = join(caseDir, "node_modules");
  mkdirSync(destModules, { recursive: true });
  const omitted = new Set(optionalPeers.filter((peer) => !isPeerAllowed(peer, allowed)));
  const missing = allowed.filter(
    (peer) => !peer.endsWith("/*") && !existsSync(join(nodeModules, peer))
  );
  const linked = [];

  for (const entry of readdirSync(nodeModules, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    const source = join(nodeModules, entry.name);
    if (entry.name.startsWith("@")) {
      let children = [];
      try {
        children = readdirSync(source);
      } catch {
        continue;
      }
      for (const child of children) {
        const full = `${entry.name}/${child}`;
        if (omitted.has(full)) continue;
        const scopeDir = join(destModules, entry.name);
        mkdirSync(scopeDir, { recursive: true });
        symlinkSync(join(source, child), join(scopeDir, child), "dir");
        if (allowed.includes(full)) linked.push(full);
      }
      continue;
    }
    if (omitted.has(entry.name)) continue;
    symlinkSync(source, join(destModules, entry.name), "dir");
  }

  for (const linkedName of linked) {
    if (linkedName.startsWith("@")) {
      const [scope, name] = linkedName.split("/");
      const parent = join(destModules, scope);
      if (!existsSync(join(parent, name))) {
        mkdirSync(parent, { recursive: true });
        symlinkSync(join(nodeModules, scope, name), join(parent, name), "dir");
      }
    }
  }

  for (const omittedPeer of omitted) {
    if (existsSync(join(destModules, omittedPeer))) {
      throw new Error(`omitted optional peer ${omittedPeer} is present in ${caseDir}`);
    }
  }

  return { missing };
};

const writeConsumer = (caseDir, testCase) => {
  const specifier =
    testCase.subpath === "." ? "@decaf-ts/for-react" : `@decaf-ts/for-react/${testCase.subpath.slice(2)}`;
  const names = testCase.imports.join(", ");

  writeFileSync(
    join(caseDir, "package.json"),
    JSON.stringify({ name: "clean-consumer", private: true, type: "module" }, null, 2) + "\n"
  );
  writeFileSync(
    join(caseDir, "index.html"),
    '<!doctype html><html><body><div id="root"></div><script type="module" src="/main.tsx"></script></body></html>\n'
  );
  writeFileSync(
    join(caseDir, "main.tsx"),
    `import { createRoot } from "react-dom/client";\nimport { ${names} } from "${specifier}";\n\nconsole.log([${names}].map((value) => typeof value).join(","));\ncreateRoot(document.getElementById("root")!).render(<main>clean consumer ${testCase.subpath}</main>);\n`
  );
  writeFileSync(
    join(caseDir, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          module: "ESNext",
          moduleResolution: "Bundler",
          jsx: "react-jsx",
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          lib: ["ES2022", "DOM", "DOM.Iterable"],
          types: ["vite/client"],
        },
        include: ["main.tsx"],
      },
      null,
      2
    ) + "\n"
  );
  writeFileSync(
    join(caseDir, "vite.config.mjs"),
    `import { defineConfig } from "vite";
import swc from "unplugin-swc";

export default defineConfig({
  plugins: [
    swc.vite({
      tsconfigFile: false,
      jsc: {
        target: "es2022",
        parser: { syntax: "typescript", tsx: true, decorators: true, dynamicImport: true },
        transform: {
          legacyDecorator: true,
          decoratorMetadata: true,
          react: { runtime: "automatic", development: false },
        },
      },
    }),
  ],
  build: { outDir: "dist", emptyOutDir: true },
  logLevel: "error",
});
`
  );
};

const checkInventory = (files) => {
  const allowed = (path) =>
    path === "package/package.json" ||
    path === "package/README.md" ||
    path === "package/LICENSE.md" ||
    path.startsWith("package/lib/");
  const normalized = files.map((file) => {
    const path = file.path.replace(/\\/g, "/");
    return path.startsWith("package/") ? path : `package/${path}`;
  });
  const forbidden = normalized.filter((path) => {
    const name = path.slice("package/".length);
    if (/(^|\/)(src|tests|demo|workdocs|node_modules)\//.test(name)) return true;
    if (/(^|\/)\.env/.test(name) || /(^|\/)(\.npmtoken|\.token)$/.test(name)) return true;
    return !allowed(path);
  });
  if (forbidden.length > 0) {
    throw new Error(`forbidden tarball paths: ${forbidden.join(", ")}`);
  }
  return normalized.length;
};

const tempRoot = mkdtempSync(join(root, ".clean-consumer-"));
let failed = false;

try {
  run("npm", ["run", "build:prod"]);

  const packOut = run("npm", ["pack", "--pack-destination", tempRoot, "--json"]);
  const packJson = JSON.parse(packOut.slice(packOut.indexOf("[")));
  const tarball = join(tempRoot, packJson[0].filename);
  const bytes = statSync(tarball).size;
  const sha256 = createHash("sha256").update(readFileSync(tarball)).digest("hex");
  console.log(`pack: ${basename(tarball)} ${bytes} bytes sha256=${sha256}`);

  const dryOut = run("npm", ["pack", "--dry-run", "--json"]);
  const dryJson = JSON.parse(dryOut.slice(dryOut.indexOf("[")));
  const fileCount = checkInventory(dryJson[0].files);
  console.log(`inventory OK — ${fileCount} files, no forbidden paths`);
  console.log("network: none - no npm install or registry access");

  const extractDir = join(tempRoot, "extract");
  mkdirSync(extractDir, { recursive: true });
  run("tar", ["-xzf", tarball, "-C", extractDir]);

  const extracted = JSON.parse(readFileSync(join(extractDir, "package", "package.json"), "utf8"));
  if (Object.keys(extracted.exports).some((key) => key === "./agent" || key.startsWith("./agent/"))) {
    throw new Error("./agent is still present in the packed exports");
  }

  for (const testCase of cases) {
    const caseDir = join(tempRoot, `case-${testCase.subpath.replace(/[^a-z0-9]+/gi, "_")}`);
    const packageDir = join(caseDir, "node_modules", "@decaf-ts", "for-react");
    mkdirSync(packageDir, { recursive: true });
    run("tar", ["-xzf", tarball, "-C", packageDir, "--strip-components=1"]);

    linkNodeModules(caseDir, testCase.peers);
    writeConsumer(caseDir, testCase);

    run(join(nodeModules, ".bin", "tsc"), ["--noEmit", "-p", "tsconfig.json"], { cwd: caseDir });
    run(join(nodeModules, ".bin", "vite"), ["build", "--config", "vite.config.mjs"], { cwd: caseDir });

    const peers = testCase.peers.length > 0 ? testCase.peers.join(",") : "none";
    console.log(`ok  ${testCase.subpath}  peers=${peers}`);
  }

  console.log("absent  ./agent");
  console.log(`clean consumer OK — ${cases.length} cases, ${optionalPeers.length} omitted optional peers`);
} catch (error) {
  failed = true;
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  rmSync(tempRoot, { recursive: true, force: true });
}

if (failed) process.exit(1);
