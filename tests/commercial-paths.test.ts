import { readFileSync } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { describe, expect, test } from "vitest";
import { chPage } from "../src/lib/clickhouse-hub";
import {
    COMMERCIAL_PATHS,
    commercialMapCsv,
    commercialPathFor,
    csvField,
} from "../src/lib/commercial-paths";
import { sanitizeParams } from "../src/lib/tracking";

const courseRoot = path.resolve("src/content/corso");
const csvPath = path.resolve("docs/clickhouse-growth/INTERNAL_LINKING_MAP.csv");

/** Superlativi e promesse vietati nei testi. `100\s?%` sta fuori dal `\b(...)\b` perché `%` non è un carattere di parola. */
const BANNED_WORDS = /\b(migliore|migliori|numero uno|leader|garantit\w*)\b|100\s?%/i;

describe("Mappa commerciale lezione → servizio", () => {
    test("la mappa ha almeno 20 voci", () => {
        expect(COMMERCIAL_PATHS.length).toBeGreaterThanOrEqual(20);
    });

    test.each(COMMERCIAL_PATHS.map((entry) => entry.lesson))(
        "la lezione %s esiste, non è bozza e non è noindex",
        (lesson) => {
            const filePath = path.join(courseRoot, `${lesson}.mdx`);
            let raw = "";
            try {
                raw = readFileSync(filePath, "utf8");
            } catch {
                throw new Error(
                    `Lezione mappata non trovata: src/content/corso/${lesson}.mdx. ` +
                        "È stata rinominata o rimossa? Aggiorna src/lib/commercial-paths.ts.",
                );
            }
            const { data } = matter(raw);
            expect(data.draft, `${lesson} è draft`).not.toBe(true);
            expect(data.noindex, `${lesson} è noindex`).not.toBe(true);
        },
    );

    test("lezioni, problemi e testi sono tutti diversi", () => {
        const lessons = COMMERCIAL_PATHS.map((entry) => entry.lesson);
        const problems = COMMERCIAL_PATHS.map((entry) => entry.problem);
        const texts = COMMERCIAL_PATHS.map((entry) => entry.text);
        expect(new Set(lessons).size).toBe(lessons.length);
        expect(new Set(problems).size).toBe(problems.length);
        expect(new Set(texts).size).toBe(texts.length);
    });

    test.each(COMMERCIAL_PATHS)("la voce $lesson ha percorsi registrati e testo conforme", (entry) => {
        expect(entry.service.path.endsWith("/")).toBe(true);
        expect(chPage(entry.service.path).kind).toBe("service");
        expect(entry.service.label).toBe(chPage(entry.service.path).label);

        if (entry.tool) {
            expect(entry.tool.path.endsWith("/")).toBe(true);
            expect(chPage(entry.tool.path).kind).toBe("tool");
            expect(entry.tool.label).toBe(chPage(entry.tool.path).label);
        }

        expect(entry.problem.trim().length).toBeGreaterThan(0);
        expect(entry.text.length).toBeGreaterThanOrEqual(40);
        expect(entry.text.length).toBeLessThanOrEqual(240);
        expect(entry.text.endsWith(".")).toBe(true);
        expect(entry.text).not.toMatch(BANNED_WORDS);
    });

    test("il controllo sulle parole vietate riconosce superlativi e promesse", () => {
        for (const banned of [
            "il migliore",
            "i migliori",
            "risultati garantiti",
            "Il 100% dei casi",
            "Copre il 100%",
            "Copre il 100% ",
        ]) {
            expect(BANNED_WORDS.test(banned), banned).toBe(true);
        }
        expect(BANNED_WORDS.test("Una guida pratica per il merge delle parti.")).toBe(false);
    });

    test.each(COMMERCIAL_PATHS)("la voce $lesson produce parametri evento validi", (entry) => {
        const moduleId = entry.lesson.split("/")[0];
        const targets = [entry.service.path, ...(entry.tool ? [entry.tool.path] : [])];
        for (const target of targets) {
            const params = sanitizeParams("course_to_service_click", {
                lesson: entry.lesson,
                module: moduleId,
                kind: target === entry.service.path ? "servizio" : "strumento",
                target,
            });
            expect(Object.keys(params).sort()).toEqual(["kind", "lesson", "module", "target"]);
        }
    });

    test("commercialPathFor risolve per id della lezione", () => {
        expect(commercialPathFor("real-time-analytics/materialized-views")?.service.path).toBe(
            "/clickhouse/ottimizzazione/",
        );
        expect(commercialPathFor("real-time-analytics/dashboards")?.tool).toBeUndefined();
        expect(commercialPathFor("real-time-analytics/clickhouse-fondamenti")?.tool?.path).toBe(
            "/clickhouse/benchmark/",
        );
        expect(commercialPathFor("advanced-sql/cheat-sheet")).toBeUndefined();
    });
});

describe("CSV della mappa (INTERNAL_LINKING_MAP.csv)", () => {
    test("csvField mette tra virgolette virgole, doppi apici e a capo", () => {
        expect(csvField("semplice")).toBe("semplice");
        expect(csvField("con, virgola")).toBe('"con, virgola"');
        expect(csvField('con "apici"')).toBe('"con ""apici"""');
        expect(csvField("a\ncapo")).toBe('"a\ncapo"');
    });

    test("ha intestazione fissa, una riga per voce e newline finale", () => {
        const csv = commercialMapCsv();
        const lines = csv.split("\n");
        expect(lines[0]).toBe("lesson,module,problem,tool_path,service_path");
        expect(csv.endsWith("\n")).toBe(true);
        expect(lines.length).toBe(COMMERCIAL_PATHS.length + 2);
        expect(lines[lines.length - 1]).toBe("");
    });

    test("module è la parte di lesson prima dello slash; tool_path è vuoto senza strumento", () => {
        const rows = commercialMapCsv().trimEnd().split("\n").slice(1);
        rows.forEach((row, index) => {
            const entry = COMMERCIAL_PATHS[index];
            const cells = row.split(",");
            expect(cells[0]).toBe(entry.lesson);
            expect(cells[1]).toBe(entry.lesson.split("/")[0]);
            expect(cells[cells.length - 2]).toBe(entry.tool?.path ?? "");
            expect(cells[cells.length - 1]).toBe(entry.service.path);
        });
    });

    test("il file in docs coincide con la mappa", () => {
        let onDisk = "";
        try {
            onDisk = readFileSync(csvPath, "utf8");
        } catch {
            throw new Error("INTERNAL_LINKING_MAP.csv mancante: esegui npm run docs:linking-map");
        }
        expect(onDisk, "CSV non allineato alla mappa: esegui npm run docs:linking-map").toBe(
            commercialMapCsv(),
        );
    });
});
