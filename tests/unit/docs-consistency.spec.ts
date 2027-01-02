import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(__dirname, "../..");
const read = (...parts: string[]) => readFileSync(join(root, ...parts), "utf8");
const specDir = ["features", "history"]
  .map((kind) => join(root, "workdocs/ai/specs", kind === "history" ? ".history" : "features", "demo-and-release-close"))
  .find((dir) => existsSync(dir))!;
const readSpecEvidence = (name: string) => readFileSync(join(specDir, "evidence", name), "utf8");

describe("R33 documentation consistency", () => {
  it("keeps the root workdocs sources current for the program surface", () => {
    const header = read("workdocs", "1-Header.md");
    const description = read("workdocs", "4-Description.md");
    const related = read("workdocs", "6-Related.md");
    const combined = [header, description, related].join("\n");

    expect(header).toContain("for-react");
    expect(combined).toContain("Decaf");
    expect(combined).toContain("shell");
    expect(combined).toContain("routes");
    expect(combined).toContain("hooks");
    expect(combined).toContain("services");
    expect(combined).toContain("ModelBuilder");
    expect(combined).toContain("camera");
    expect(combined).toContain("scanner");
    expect(combined).toContain("terminal");
    expect(combined).toContain(">=19");
    expect(combined).toContain("@ionic/react");
    expect(combined).toContain(">=9.1 <10");
    expect(combined).toContain("react-router");
    expect(combined).toContain(">=7.15 <8");
    expect(combined).not.toMatch(/\/agent\b/);
    expect(combined).not.toContain("RgxFormService");
    expect(combined).not.toContain("RgxModelRenderer");
  });

  it("regenerates README from the workdocs sources without template or stale text", () => {
    const config = JSON.parse(read("workdocs", "readme-md.json"));
    expect(config.build).toBe("./README.md");
    expect(config.files).toContain("./workdocs/Readme.md");

    const readmeEntry = read("workdocs", "Readme.md");
    const include = [...readmeEntry.matchAll(/#include "\.\/workdocs\/([^"]+)"/g)].map((m) => m[1]);
    expect(include).toEqual(
      expect.arrayContaining(["1-Header.md", "4-Description.md", "5-HowToUse.md", "6-Related.md"])
    );

    const readme = read("README.md");
    for (const name of include) {
      const content = read("workdocs", name).trim();
      expect(readme).toContain(content);
    }

    for (const stale of [
      "Typescript Template",
      "No one needs the hassle",
      "ts-workspace",
      "<Barcode>",
      "<MathInput>",
      "@uiw/react-codemirror",
      "<CronSelector>",
      "<CronBuilder>",
      "has-dark-mode",
    ]) {
      expect(readme).not.toContain(stale);
    }
  });

  it("leaves workdocs 5-HowToUse to R16 and reports any stale entry", () => {
    const howTo = read("workdocs", "5-HowToUse.md");
    const report = readFileSync(join(specDir, "REPORT.md"), "utf8");

    expect(howTo).not.toContain("@uiw/react-codemirror");
    expect(report).toContain("DECISION FLAGGED FOR REVIEW");
    expect(report).toContain("workdocs/5-HowToUse.md");
    expect(report).toContain("R16");
  });

  it("matches the README subpath list to the package exports", () => {
    const readme = read("README.md");
    const pkg = JSON.parse(read("package.json")) as { exports: Record<string, unknown> };
    const expected = Object.keys(pkg.exports)
      .filter((key) => key.startsWith("./"))
      .map((key) => key.slice(2))
      .filter((key) => /^[a-z-]+$/.test(key))
      .sort();

    expect(expected).toContain("camera");
    expect(expected).toContain("scanner");
    expect(expected).toContain("terminal");
    expect(expected).not.toContain("agent");
    expect(expected).toContain("builders");

    const section = readme.split("### Subpath exports")[1]?.split("\n### ")[0] ?? "";
    const listed = [...section.matchAll(/`@decaf-ts\/for-react\/([a-z-]+)`\]\(\.\/src\/([a-z-]+)\/README\.md\)/g)];
    const entries = listed.map((m) => m[1]).sort();
    expect(entries).toEqual(expected);

    for (const match of listed) {
      expect(match[1]).toBe(match[2]);
      expect(existsSync(join(root, "src", match[1], "README.md"))).toBe(true);
    }
    expect(readme).not.toMatch(/@decaf-ts\/for-react\/agent\b/);
  });

  it("records the clean consumer evidence", () => {
    const evidence = readSpecEvidence("clean-consumer.md");
    expect(evidence).toMatch(/decaf-ts-for-react-\d+\.\d+\.\d+\.tgz \d+ bytes sha256=[0-9a-f]{64}/);
    expect(evidence).toContain("inventory OK — ");
    expect(evidence).toContain("network: none - no npm install or registry access");
    expect(evidence).toContain("absent  ./agent");
    expect(evidence).toContain("clean consumer OK — 15 cases, ");
    const pkg = JSON.parse(read("package.json")) as { exports: Record<string, unknown> };
    expect(pkg.exports).not.toHaveProperty("./diagrams");
    for (const subpath of [
      ".",
      "./code-editor",
      "./gantt",
      "./barcode",
      "./math",
      "./cron",
      "./calendar",
      "./camera",
      "./scanner",
      "./kanban",
      "./scrum",
      "./storyboard",
      "./charts",
      "./terminal",
    ]) {
      expect(evidence).toContain(`ok  ${subpath}  peers=`);
    }
  });

  it("reconciles every roadmap row status and records the R18 exclusion", () => {
    const roadmap = read("workdocs", "ai/specs/.history/for-react-new-pattern-program/roadmap.md");
    const statuses = new Map<string, string>();
    for (const match of roadmap.matchAll(/^\| (R\d\d) \|.*\| ([^|]+) \|$/gm)) {
      statuses.set(match[1], match[2].trim());
    }

    expect(statuses.size).toBe(34);
    expect(statuses.get("R00")).toBe("done a985cd3");
    expect(statuses.get("R01")).toBe("done e2fdafa");
    expect(statuses.get("R18")).toMatch(/^partial - owner reversed for model builder \(RUN2\); dashboard blocked/);

    for (let index = 2; index <= 12; index += 1) {
      expect(statuses.get(`R${String(index).padStart(2, "0")}`)).toMatch(/^done [0-9a-f]{7,40}$/);
    }
    for (const row of [
      "R13", "R14", "R15", "R16", "R17", "R19", "R20", "R21", "R22", "R23",
      "R24", "R25", "R26", "R27", "R28", "R29", "R30", "R31", "R32", "R33",
    ]) {
      expect(statuses.get(row)).toMatch(/^done (?:[0-9a-f]{7,40}|pending-commit)$/);
    }
    for (const status of statuses.values()) {
      expect(status).not.toBe("pending");
    }

    const outOfProgram = roadmap.split("## Out of the program")[1] ?? "";
    expect(outOfProgram).toContain("R18");
    expect(outOfProgram).toContain("excluded from the program by owner decision");
    expect(outOfProgram).toContain("owner reversed that");
    expect(outOfProgram).toContain("./builders` entry exporting `DecafModelBuilder`");
    expect(outOfProgram).toContain("gridstack");
    expect(outOfProgram).toContain("deferred by owner decision");
  });

  it("archives the finished specs under history leaving the program folder", () => {
    const features = readdirSync(join(root, "workdocs/ai/specs/features")).filter(
      (name) => !name.startsWith(".")
    );
    const history = readdirSync(join(root, "workdocs/ai/specs/.history"));

    const allowedFeatures: string[] = [];
    expect(features.every((name) => allowedFeatures.includes(name))).toBe(true);

    const archived = [
      "agent-removal", "angular-parity", "barcode", "calendar", "camera", "code-editor", "cron", "crud",
      "demo-parity", "for-react-new-pattern-program", "gantt", "kanban", "lib-close", "lists-and-tables",
      "math", "react-engine-core", "routes-page-shell", "scanner", "scrum", "storyboard", "terminal",
    ];
    for (const slug of archived) {
      expect(history).toContain(slug);
      expect(features).not.toContain(slug);
    }
    expect(features.includes("demo-and-release-close") || history.includes("demo-and-release-close")).toBe(true);
  });

  it("records the archive evidence", () => {
    const evidence = readSpecEvidence("ARCHIVE.md");
    expect(evidence).toContain("ok: 34 rows, 357 for-angular sources, 25 contracts");
    expect(evidence).toContain("ls workdocs/ai/specs/features/");
    expect(evidence).toContain("Planned orchestrator commands");
    for (let index = 0; index <= 33; index += 1) {
      expect(evidence).toContain(`| R${String(index).padStart(2, "0")} |`);
    }
    expect(evidence).toContain("| R18 | excluded - owner decision out of program |");
    expect(evidence).toContain("demo-and-release-close");
  });
});
