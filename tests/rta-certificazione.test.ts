import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";

// Copertura degli obiettivi della ClickHouse Certified Developer nel modulo real-time-analytics.
// Ogni task di lezione aggiunge qui il proprio slug a RISCRITTE e i propri obiettivi a OBIETTIVI.

const radice = path.resolve("src/content/corso/real-time-analytics");

/** Slug già consegnati (riscritti o nuovi). Le tre lezioni di gestione non coprono obiettivi d'esame. */
const RISCRITTE: string[] = ["streaming", "clickhouse-fondamenti", "caricare-dati-file-s3", "clickhouse-ottimizzazione", "funzioni-e-aggregazioni", "dizionari", "materialized-views", "cdc-pattern", "delete-e-update", "dashboards", "anomaly-detection", "query-costose", "permessi-e-row-policy", "backup-e-ripristino", "cheat-sheet", "caso-studio"];

/** Da slug ai nomi d'obiettivo d'esame, alla lettera, di cui la lezione è responsabile. */
const OBIETTIVI: Record<string, string[]> = {
    "clickhouse-fondamenti": [
        "Create a new database",
        "Create a new table that satisfies a given criteria or matches a given file format",
        "Choose efficient data types for columns when appropriate",
        "Define an efficient primary key given a specific criteria of the types of queries that will be executed on a MergeTree table",
        "Define a projection on a table",
        "Define a set or minmax skipping index on a table",
    ],
    "caricare-dati-file-s3": [
        "Insert a local file into a table",
        "Insert a file from cloud storage into a table",
        "Insert a Parquet, CSV, or TSV file into a table",
        "Provide minor transformations to columns as they are being inserted",
        "Insert data from one table into another",
    ],
    "funzioni-e-aggregazioni": [
        "Write a query that satisfies a given criteria",
        "Write a query that uses regular functions",
        "Write a query that uses aggregate functions",
        "Use a GROUP BY to compute buckets of aggregated values given a specified timeframe or grouping criteria",
    ],
    dizionari: ["Define and query a Dictionary"],
    "materialized-views": [
        "Define a materialized view that stores the result of a non-aggregation query",
        "Define a materialized view that stores the result of an aggregate function using the AggregatingMergeTree or SummingMergeTree table engines",
    ],
    "cdc-pattern": ["Implement an efficient upsert strategy using the ReplacingMergeTree table engine"],
    "delete-e-update": [
        "Perform a lightweight delete operation on a table",
        "Implement an efficient strategy for performing frequent updates using the CollapsingMergeTree table engine",
    ],
};

/** I 21 obiettivi pubblici dell'esame, nel testo ufficiale in inglese. */
const TUTTI_GLI_OBIETTIVI: string[] = [
    "Create a new database",
    "Create a new table that satisfies a given criteria or matches a given file format",
    "Choose efficient data types for columns when appropriate",
    "Define an efficient primary key given a specific criteria of the types of queries that will be executed on a MergeTree table",
    "Define and query a Dictionary",
    "Insert a local file into a table",
    "Insert a file from cloud storage into a table",
    "Insert a Parquet, CSV, or TSV file into a table",
    "Provide minor transformations to columns as they are being inserted",
    "Insert data from one table into another",
    "Write a query that satisfies a given criteria",
    "Write a query that uses regular functions",
    "Write a query that uses aggregate functions",
    "Use a GROUP BY to compute buckets of aggregated values given a specified timeframe or grouping criteria",
    "Define a materialized view that stores the result of a non-aggregation query",
    "Define a materialized view that stores the result of an aggregate function using the AggregatingMergeTree or SummingMergeTree table engines",
    "Define a projection on a table",
    "Define a set or minmax skipping index on a table",
    "Perform a lightweight delete operation on a table",
    "Implement an efficient upsert strategy using the ReplacingMergeTree table engine",
    "Implement an efficient strategy for performing frequent updates using the CollapsingMergeTree table engine",
];

const INTESTAZIONE_OBIETTIVI = "> **Obiettivi d'esame coperti:**";

function leggi(slug: string): string {
    return readFileSync(path.join(radice, `${slug}.mdx`), "utf8").replace(/\r\n/g, "\n");
}

/** Righe contigue di blockquote a partire da quella che apre con l'intestazione degli obiettivi. */
function estraiBloccoObiettivi(testo: string): string {
    const righe = testo.split("\n");
    const inizio = righe.findIndex((r) => r.startsWith(INTESTAZIONE_OBIETTIVI));
    if (inizio === -1) return "";
    const blocco: string[] = [];
    for (let i = inizio; i < righe.length && righe[i].startsWith(">"); i++) blocco.push(righe[i]);
    return blocco.join("\n");
}

/** Testo dell'ultima sezione H2, escluse le righe dentro i fence. */
function ultimaSezione(testo: string): string {
    const corpo = testo.replace(/^---\n[\s\S]*?\n---\n/, "");
    const parti = corpo.split(/^## /m);
    return parti.length > 1 ? parti[parti.length - 1] : "";
}

/** Prosa di ogni <details>: senza righe di codice, senza <summary>, senza tag HTML. */
function proseDeiDetails(sezione: string): string[] {
    const out: string[] = [];
    const re = /<details\b[^>]*>([\s\S]*?)<\/details>/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(sezione)) !== null) {
        let dentroFence = false;
        const tenute: string[] = [];
        for (const riga of m[1].split("\n")) {
            if (/^\s*(```|~~~)/.test(riga)) {
                dentroFence = !dentroFence;
                continue;
            }
            if (!dentroFence) tenute.push(riga);
        }
        const prosa = tenute
            .join("\n")
            .replace(/<summary\b[^>]*>[\s\S]*?<\/summary>/g, "")
            .replace(/<[^>]+>/g, "")
            .trim();
        out.push(prosa);
    }
    return out;
}

describe("rta-certificazione: elenco degli obiettivi", () => {
    test("i 21 obiettivi sono unici", () => {
        expect(TUTTI_GLI_OBIETTIVI).toHaveLength(21);
        expect(new Set(TUTTI_GLI_OBIETTIVI).size).toBe(21);
    });

    test("nessun obiettivo assegnato a due lezioni", () => {
        const tutti = Object.values(OBIETTIVI).flat();
        expect(new Set(tutti).size).toBe(tutti.length);
        for (const o of tutti) expect(TUTTI_GLI_OBIETTIVI).toContain(o);
    });
});

for (const [slug, obiettivi] of Object.entries(OBIETTIVI)) {
    describe(`rta-certificazione: ${slug} (obiettivi)`, () => {
        test(`${slug}: nomina alla lettera i propri obiettivi d'esame`, () => {
            const blocco = estraiBloccoObiettivi(leggi(slug));
            for (const o of obiettivi) expect(blocco).toContain(o);
        });

        test(`${slug}: contiene almeno un blocco sql`, () => {
            expect(leggi(slug)).toMatch(/^```sql\b/m);
        });
    });
}

for (const slug of RISCRITTE) {
    describe(`rta-certificazione: ${slug}`, () => {
        test(`${slug}: ha il blockquote degli obiettivi d'esame`, () => {
            expect(estraiBloccoObiettivi(leggi(slug)).length).toBeGreaterThan(0);
        });

        test(`${slug}: soluzioni con prosa`, () => {
            const details = proseDeiDetails(ultimaSezione(leggi(slug)));
            expect(details.length).toBeGreaterThan(0);
            for (const prosa of details) expect(prosa.length).toBeGreaterThanOrEqual(20);
        });
    });
}

describe("rta-certificazione: chiusura del modulo", () => {
    /** Ordine finale delle lezioni: la posizione nell'elenco è il valore di `order`. */
    const ORDINE_FINALE = [
        "streaming",
        "clickhouse-fondamenti",
        "caricare-dati-file-s3",
        "clickhouse-ottimizzazione",
        "funzioni-e-aggregazioni",
        "dizionari",
        "materialized-views",
        "cdc-pattern",
        "delete-e-update",
        "dashboards",
        "anomaly-detection",
        "query-costose",
        "permessi-e-row-policy",
        "backup-e-ripristino",
        "cheat-sheet",
        "caso-studio",
    ];

    test("copertura: ogni obiettivo ha una lezione", () => {
        expect(Object.values(OBIETTIVI).flat().sort()).toEqual([...TUTTI_GLI_OBIETTIVI].sort());
    });

    test("tutte e 16 le lezioni consegnate", () => {
        expect(RISCRITTE).toEqual(ORDINE_FINALE);
        const suDisco = readdirSync(radice)
            .filter((f) => f.endsWith(".mdx"))
            .map((f) => f.replace(/\.mdx$/, ""));
        expect(suDisco.sort()).toEqual([...ORDINE_FINALE].sort());
    });

    test("order da 1 a 16 nell'ordine finale", () => {
        const ordini = ORDINE_FINALE.map((slug) => Number(leggi(slug).match(/^order: (\d+)$/m)?.[1]));
        expect(ordini).toEqual(ORDINE_FINALE.map((_, i) => i + 1));
    });
});

describe("rta-certificazione: cheat-sheet (mappa)", () => {
    test("cheat-sheet: la tabella cita tutti e 21 gli obiettivi", () => {
        const righe = leggi("cheat-sheet").split("\n");
        for (const o of TUTTI_GLI_OBIETTIVI) {
            const riga = righe.find((r) => r.startsWith(`| ${o} |`));
            expect(riga, o).toBeDefined();
            // La riga rimanda alla lezione responsabile dell'obiettivo.
            const [slug] = Object.entries(OBIETTIVI).find(([, lista]) => lista.includes(o))!;
            expect(riga).toContain(`](/course/real-time-analytics/${slug})`);
        }
    });
});

describe("rta-certificazione: estrattori (prova che i test sanno fallire)", () => {
    const FENCE = "```";
    const SOLO_CODICE = `<details>\n<summary>Soluzione</summary>\n\n${FENCE}sql\nSELECT count() FROM t\n${FENCE}\n\n</details>`;
    const CON_PROSA = `<details>\n<summary>Soluzione</summary>\n\nConta le righe della tabella senza filtri.\n\n${FENCE}sql\nSELECT count() FROM t\n${FENCE}\n\n</details>`;

    test("details con summary e solo un blocco sql: prosa sotto i 20 caratteri", () => {
        const [prosa] = proseDeiDetails(SOLO_CODICE);
        expect(prosa.length).toBeLessThan(20);
    });

    test("details con una frase prima del fence: prosa di almeno 20 caratteri", () => {
        const [prosa] = proseDeiDetails(CON_PROSA);
        expect(prosa).toBe("Conta le righe della tabella senza filtri.");
        expect(prosa.length).toBeGreaterThanOrEqual(20);
    });

    test("ogni details è valutato a parte", () => {
        const prose = proseDeiDetails(`${CON_PROSA}\n\n${SOLO_CODICE}`);
        expect(prose).toHaveLength(2);
        expect(prose[0].length).toBeGreaterThanOrEqual(20);
        expect(prose[1].length).toBeLessThan(20);
    });

    test("ultimaSezione prende solo l'ultima H2", () => {
        const testo = "---\ntitle: x\n---\n\nintro\n\n## Uno\n\nprimo\n\n## Due\n\nsecondo\n";
        expect(ultimaSezione(testo)).toContain("secondo");
        expect(ultimaSezione(testo)).not.toContain("primo");
    });

    test("estraiBloccoObiettivi si ferma alla fine del blockquote", () => {
        const testo = `${INTESTAZIONE_OBIETTIVI} Create a new database\n> seconda riga\n\nfuori dal blocco`;
        const blocco = estraiBloccoObiettivi(testo);
        expect(blocco).toContain("seconda riga");
        expect(blocco).not.toContain("fuori dal blocco");
    });
});
