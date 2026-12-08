/**
 * Writes the copy for icon pages: a natural title and description, an overview, three
 * places the icon belongs and two questions, one JSON file per icon under
 * apps/web/content/enrich/. The site reads them at build; a page without one, or with one
 * written from facts that have since changed, keeps its template.
 *
 * The model is Ariaseta's (router.ariaseta.com), the OpenAI-compatible endpoint HostedMCP
 * already pays for in prepaid tokens. Its key is read from ~/.config/hostedmcp/aria_key, or
 * from the file ARIASETA_KEY_FILE names, and never printed. `reasoning_effort: "none"` is
 * the setting HostedMCP measured to stop the model reasoning first: on its own listings it
 * kept the same pass rate and cut output tokens by four fifths.
 *
 * Each icon gets three tries. An answer that fails `check()` three times is not written,
 * and the run ends by listing those icons and why.
 *
 *   npx tsx scripts/enrich/run.ts --sample 50     # an even spread across the set
 *   npx tsx scripts/enrich/run.ts --only agent rag-pipeline
 *   npx tsx scripts/enrich/run.ts --all [--force] # --force rewrites copy that is current
 *   npx tsx scripts/enrich/run.ts --prune         # deletes copy written from old facts
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { fromRoot } from "../lib/fs.ts";
import { sourceHash, type Enriched, type Facts } from "../../apps/web/lib/enrich-facts.ts";
import { check, sentencesOf, systemPrompt, userMessage, type Answer } from "./prompt.ts";

const URL_ = "https://router.ariaseta.com/v1/chat/completions";
const MODEL = process.env.ARIASETA_MODEL ?? "deepseek-v4.1-flash-1017";
const OUT = fromRoot("apps/web/content/enrich");
const TRIES = 3;
const PARALLEL = Number(process.env.ENRICH_PARALLEL ?? 4);

interface Meta {
  slug: string; name: string; description: string; category: string; subcategory: string;
  tags: string[]; aliases?: string[]; keywords?: string[];
}
const metadata = JSON.parse(readFileSync(fromRoot("packages/icons/dist/metadata.json"), "utf8")) as {
  icons: Meta[]; categories: { slug: string; name: string }[];
};
const bySlug = new Map(metadata.icons.map((i) => [i.slug, i]));
const categoryName = new Map(metadata.categories.map((c) => [c.slug, c.name]));

export const factsOf = (i: Meta): Facts => ({
  slug: i.slug,
  name: i.name,
  description: i.description,
  category: categoryName.get(i.category) ?? i.category,
  subcategory: i.subcategory,
  tags: i.tags,
  aliases: i.aliases ?? [],
  keywords: i.keywords ?? [],
});

const args = process.argv.slice(2);
const force = args.includes("--force");
const pick = (): Meta[] => {
  const sorted = [...metadata.icons].sort((a, b) => a.category.localeCompare(b.category) || a.slug.localeCompare(b.slug));
  if (args.includes("--all")) return sorted;
  const at = args.indexOf("--sample");
  if (at !== -1) {
    const n = Number(args[at + 1] ?? 50);
    const step = sorted.length / n;
    return Array.from({ length: n }, (_, k) => sorted[Math.floor(k * step)]!);
  }
  const only = args.indexOf("--only");
  if (only !== -1) return args.slice(only + 1).filter((a) => !a.startsWith("--")).map((s) => {
    const i = bySlug.get(s);
    if (!i) throw new Error(`no icon "${s}"`);
    return i;
  });
  throw new Error("usage: run.ts --sample N | --only slug… | --all [--force] | --prune");
};

const keyFile = process.env.ARIASETA_KEY_FILE ?? join(homedir(), ".config/hostedmcp/aria_key");
const key = readFileSync(keyFile, "utf8").trim();
const usage = { input: 0, output: 0, calls: 0 };

async function ask(f: Facts): Promise<Answer> {
  const res = await fetch(URL_, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      messages: [{ role: "system", content: systemPrompt() }, { role: "user", content: userMessage(f) }],
      max_tokens: 1500,
      temperature: 0.5,
      response_format: { type: "json_object" },
      reasoning_effort: "none",
    }),
    signal: AbortSignal.timeout(120_000),
  });
  if (!res.ok) throw new Error(`ariaseta ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const d = (await res.json()) as { choices: { message: { content: string } }[]; usage?: Record<string, number> };
  usage.calls++;
  usage.input += d.usage?.prompt_tokens ?? 0;
  usage.output += d.usage?.completion_tokens ?? 0;
  const text = (d.choices[0]?.message.content ?? "").replace(/^```(?:json)?\s*|\s*```$/g, "");
  return JSON.parse(text) as Answer;
}

/** Every sentence already written, so no two pages carry the same one (prompt.ts sentencesOf). */
const seen = new Map<string, string>();
const remember = (e: Enriched) => {
  const i = bySlug.get(e.slug);
  if (i) for (const s of sentencesOf(factsOf(i), [e.overview, ...e.useCases, ...e.faqs.map((q) => q.a)])) if (!seen.has(s)) seen.set(s, e.slug);
};

const rejected: { slug: string; faults: string[] }[] = [];
let written = 0, current = 0;

let done = 0;
const progress = () => {
  if (++done % 100 === 0) console.log(`… ${done} done: written ${written}, current ${current}, rejected ${rejected.length}, ${usage.input + usage.output} tokens`);
};

async function one(i: Meta) {
  try { await attempt(i); } finally { progress(); }
}

async function attempt(i: Meta) {
  const f = factsOf(i);
  const hash = sourceHash(f);
  const file = join(OUT, `${i.slug}.json`);
  if (!force && existsSync(file) && (JSON.parse(readFileSync(file, "utf8")) as Enriched).sourceHash === hash) {
    current++;
    return;
  }
  let faults: string[] = [];
  for (let t = 0; t < TRIES; t++) {
    try {
      const c = check(f, await ask(f), seen);
      if (c.ok) {
        const e: Enriched = {
          slug: i.slug, sourceHash: hash, model: MODEL, generated: new Date().toISOString().slice(0, 10),
          title: c.title!, description: c.description!, overview: c.overview!, useCases: c.useCases!, faqs: c.faqs!,
        };
        writeFileSync(file, `${JSON.stringify(e, null, 2)}\n`);
        remember(e);
        written++;
        return;
      }
      faults = c.faults;
    } catch (err) {
      faults = [String(err)];
    }
  }
  rejected.push({ slug: i.slug, faults });
}

mkdirSync(OUT, { recursive: true });

// Copy whose facts or prompt have moved on is never shown (lib/enrich.ts); --prune deletes
// it so the folder holds only what the site can use.
if (args.includes("--prune")) {
  let pruned = 0;
  for (const f of readdirSync(OUT).filter((f) => f.endsWith(".json"))) {
    const e = JSON.parse(readFileSync(join(OUT, f), "utf8")) as Enriched;
    const i = bySlug.get(e.slug);
    if (!i || e.sourceHash !== sourceHash(factsOf(i))) { rmSync(join(OUT, f)); pruned++; }
  }
  console.log(`pruned ${pruned} stale file(s)`);
  process.exit(0);
}
// Only copy that is still current: a stale file is about to be rewritten and must not
// block the sentences that replace it.
for (const f of readdirSync(OUT).filter((f) => f.endsWith(".json"))) {
  const e = JSON.parse(readFileSync(join(OUT, f), "utf8")) as Enriched;
  const i = bySlug.get(e.slug);
  if (i && e.sourceHash === sourceHash(factsOf(i))) remember(e);
}
const queue = pick();
const workers = Array.from({ length: PARALLEL }, async () => {
  for (let i = queue.shift(); i; i = queue.shift()) await one(i);
});
await Promise.all(workers);

console.log(`written ${written}, current ${current}, rejected ${rejected.length}`);
console.log(`ariaseta: ${usage.calls} calls, ${usage.input} input + ${usage.output} output tokens`);
for (const r of rejected) console.log(`  ${r.slug}: ${r.faults.slice(0, 3).join("; ")}`);
