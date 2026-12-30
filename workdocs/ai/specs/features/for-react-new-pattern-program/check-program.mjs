#!/usr/bin/env node
/**
 * Gate of the for-react new pattern program. Run from the for-react root:
 *   node workdocs/ai/specs/features/for-react-new-pattern-program/check-program.mjs [path to for-angular]
 * Fails when a for-angular source has no owning row or is missing from inventory.md, when a for-react
 * source has no owning row, when a contract spec is not closed by exactly one row, or when the
 * roadmap and scopes.json disagree on the rows. The reference is read from the commit the roadmap
 * pins, not the moving checkout, so reference drift cannot break the gate.
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const target = process.cwd();
const reference = path.resolve(process.argv[2] ?? "../for-angular");
const { rows, excluded } = JSON.parse(fs.readFileSync(path.join(here, "scopes.json"), "utf8"));
const inventory = fs.readFileSync(path.join(here, "inventory.md"), "utf8");
const roadmap = fs.readFileSync(path.join(here, "roadmap.md"), "utf8");
const errors = [];
/** Pseudo row that owns what the owner left out of the program. */
const EXCLUDED = "excluded";

const referenceCommit = /\*\*Reference\.\*\* for-angular `([0-9a-f]{7,40})`/.exec(roadmap)?.[1];
if (!referenceCommit) {
  console.error("roadmap.md: no Reference for-angular commit found");
  process.exit(1);
}

const referenceFiles = () =>
  execFileSync("git", ["ls-tree", "-r", "--name-only", referenceCommit, "--", "src"], {
    cwd: reference,
    encoding: "utf8",
  })
    .split("\n")
    .filter((f) => /\.tsx?$/.test(f));

const referenceText = (file) =>
  execFileSync("git", ["show", `${referenceCommit}:${file}`], { cwd: reference, encoding: "utf8" });

const files = (root) =>
  execFileSync("git", ["ls-files", "src"], { cwd: root, encoding: "utf8" })
    .split("\n")
    .filter((f) => /\.tsx?$/.test(f));

for (const key of ["target", "reference"]) {
  const prefixes = rows.flatMap((row) => row[key]);
  for (const prefix of prefixes.filter((p, i) => prefixes.indexOf(p) !== i)) errors.push(`${key} ${prefix}: declared twice`);
}

/** Ids of the rows whose longest matching prefix wins; more than one id is an ownership conflict. */
const owners = (file, key) => {
  const hits = [...rows, { id: EXCLUDED, ...excluded }].flatMap((row) =>
    row[key].filter((prefix) => file.startsWith(prefix)).map((prefix) => [prefix.length, row.id])
  );
  const longest = Math.max(0, ...hits.map(([length]) => length));
  return hits.filter(([length]) => length === longest).map(([, id]) => id);
};

const isReference = (f) =>
  f.split("/").length > 2 &&
  !/^src\/(app|stories|tests|environments|theme|assets)\//.test(f) &&
  !/\.d\.ts$|\.(spec|stories|test)\.ts$|\/testing\/|security-probes/.test(f);

const angular = referenceFiles();
const sources = angular.filter(isReference).filter((f) => !owners(f, "reference").includes(EXCLUDED));
for (const file of sources) {
  const ids = owners(file, "reference");
  if (ids.length !== 1) errors.push(`for-angular ${file}: owned by ${ids.length} rows`);
  if (/(^|\/)(theme|index|public-apis?)\.ts$/.test(file)) continue;
  if (!inventory.includes(`\`${file.replace(/^src\//, "")}\``)) errors.push(`for-angular ${file}: not in inventory.md`);
  const text = referenceText(file).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, name] of text.matchAll(/^@(?:Component|Directive|Injectable|Pipe)\([\s\S]*?\bclass\s+(\w+)/gm))
    if (!inventory.includes(`| \`${name}\` |`)) errors.push(`for-angular ${name}: not in inventory.md`);
}

for (const file of files(target)) {
  const ids = owners(file, "target");
  if (ids.length !== 1) errors.push(`for-react ${file}: owned by ${ids.length} rows`);
}

const contracts = angular
  .map((f) => /^src\/lib\/engine\/contract\/(.+)-contract\.spec\.ts$/.exec(f)?.[1])
  .filter(Boolean);
for (const name of contracts) {
  const count = rows.filter((row) => row.contracts.includes(name)).length;
  if (count !== 1) errors.push(`contract ${name}: closed by ${count} rows`);
}
for (const name of rows.flatMap((row) => row.contracts))
  if (!contracts.includes(name)) errors.push(`contract ${name}: no such spec in for-angular`);

const listed = [...roadmap.matchAll(/^\| (R\d{2}) \| `([\w-]+)`/gm)].map(([, id, name]) => `${id} ${name}`);
const declared = rows.map((row) => `${row.id} ${row.name}`);
if (listed.join() !== declared.join()) errors.push("roadmap.md and scopes.json list different rows");

if (errors.length) {
  console.error(errors.join("\n"));
  process.exit(1);
}
console.log(`ok: ${rows.length} rows, ${sources.length} for-angular sources, ${contracts.length} contracts`);
