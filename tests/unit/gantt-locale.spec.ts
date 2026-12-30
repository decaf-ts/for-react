/**
 * @module tests/unit/gantt-locale.spec
 * @description Contract for the Gantt locale adapter: supported language resolution, fallback
 * to English and the local Portuguese table parity with the English table.
 */
import fs from "node:fs";
import path from "node:path";
import {
  GANTT_EN_LOCALE,
  GANTT_PT_LOCALE,
  resolveGanttLocale,
} from "../../src/gantt/components/gantt/gantt-locale";

describe("gantt-locale", () => {
  it("resolves en de ja ru zh zh-Hant pt and anything else to the bundled keys or English", () => {
    expect(resolveGanttLocale("en").key).toBe("en");
    expect(resolveGanttLocale("en-US").key).toBe("en");
    expect(resolveGanttLocale("de-AT").key).toBe("de");
    expect(resolveGanttLocale("ja-JP").key).toBe("jp");
    expect(resolveGanttLocale("ru").key).toBe("ru");
    expect(resolveGanttLocale("zh-CN").key).toBe("cn");
    expect(resolveGanttLocale("zh-Hans").key).toBe("cn");
    expect(resolveGanttLocale("zh-TW").key).toBe("zh_tw");
    expect(resolveGanttLocale("zh-Hant").key).toBe("zh_tw");
    expect(resolveGanttLocale("pt").key).toBe("pt");
    expect(resolveGanttLocale("pt-BR").id).toBe("pt");
    expect(resolveGanttLocale("xx")).toEqual(resolveGanttLocale("en"));
  });

  it("maps supported app languages without importing date-fns or the Angular vendor", () => {
    const source = fs.readFileSync(
      path.resolve(__dirname, "../../src/gantt/components/gantt/gantt-locale.ts"),
      "utf8"
    );
    expect(source).not.toMatch(/^\s*import[^;]*from\s+["'](?:date-fns|@date-fns|@worktile\/gantt)/m);
    expect(source).not.toMatch(/\bdate-fns\b|@worktile\/gantt/);
    for (const language of ["pt-BR", "de", "ja", "ru", "zh", "zh-Hant", "en"]) {
      const locale = resolveGanttLocale(language);
      expect(locale.id).toBeTruthy();
      expect(locale.dateLocale).toBeTruthy();
      expect(locale.key).toBeTruthy();
    }
    expect(resolveGanttLocale("pt_br").key).toBe("pt");
  });

  it("provides a pt table with every key the English table has", () => {
    expect(GANTT_PT_LOCALE.id).toBe("pt");
    expect(GANTT_PT_LOCALE.key).toBe("pt");
    expect(Object.keys(GANTT_PT_LOCALE.views ?? {}).sort()).toEqual(
      Object.keys(GANTT_EN_LOCALE.views ?? {}).sort()
    );
    for (const [key, entry] of Object.entries(GANTT_PT_LOCALE.views ?? {})) {
      expect(entry.label).toBeTruthy();
      expect(entry.tickFormats).toBeDefined();
      expect(GANTT_EN_LOCALE.views?.[key as keyof typeof GANTT_EN_LOCALE.views]?.tickFormats).toBeDefined();
    }
    expect(GANTT_PT_LOCALE.views?.day.label).toBe("Diário");
    expect(GANTT_PT_LOCALE.views?.hour.tickFormats.unit).toBe("HH:mm");
  });
});
