/**
 * What an icon page's copy is asked for, and the checks it has to pass before it is kept.
 *
 * The method is HostedMCP's (its `seo-meta` and enrichment jobs): the model writes only from
 * the facts it is given, gives three versions of the title and description because it
 * cannot count characters, and a page whose answer fails the checks keeps its template
 * rather than shipping copy nobody vetted. The checks are the part that matters. Five
 * thousand pages written from one prompt read like one page five thousand times unless
 * something refuses the sentences that give them away, and Google's guidance on scaled
 * content is aimed at exactly that.
 *
 * Pure: no file or network access.
 */
import type { Facts } from "../../apps/web/lib/enrich-facts.ts";

export interface Answer {
  titles: string[];
  descriptions: string[];
  overview: string;
  use_cases: string[];
  faqs: { q: string; a: string }[];
}

/**
 * The page adds " · free SVG" to the title and " Free as SVG or PNG, MIT." to the
 * description (the words Search Console showed earn the click), and the layout adds
 * " — IconMind" to the title. These limits leave room for both and keep the whole title
 * near 70 characters and the description under 160.
 */
const TITLE: [number, number] = [24, 46];
const DESC: [number, number] = [100, 134];
const OVERVIEW: [number, number] = [180, 520];
const USE_CASE: [number, number] = [28, 110];
const QUESTION: [number, number] = [15, 90];
const ANSWER: [number, number] = [60, 240];

/** HostedMCP's list, plus the words icon copy reaches for. */
const MARKETING = [
  "unlock", "seamless", "seamlessly", "powerful", "effortless", "effortlessly", "ultimate", "supercharge",
  "revolutionize", "cutting-edge", "game-changing", "robust", "elevate", "empower", "leverage", "perfect",
  "perfectly", "stunning", "sleek", "crisp", "pixel-perfect", "beautiful", "beautifully", "elegant", "intuitive",
  "versatile", "must-have", "enhance", "delve", "vibrant", "eye-catching", "visually",
];
/** Openings that make a set of pages read as a template. */
const OPENERS = ["perfect for", "ideal for", "whether you", "in today's", "looking for", "use this icon"];
/** Other icon sets: the copy is about this icon, and a comparison it cannot measure is a claim. */
const OTHER_SETS = ["lucide", "tabler", "heroicons", "phosphor", "font awesome", "fontawesome", "material", "feather", "bootstrap icons", "ionicons"];

export function systemPrompt(): string {
  return [
    "You write the copy for one icon's page on IconMind (iconmind.dev), an open-source set of 24px line icons for software teams. The page already shows the icon, its download buttons and the code to use it. Your copy helps a developer or designer who searched for this icon decide it is the right one and see where it belongs.",
    "Write only from the facts in the input. The icon is a single-colour line drawing; do not describe colours, animation, sizes or features it does not have, and do not describe the drawing itself beyond what the line \"What it shows\" says. Do not invent numbers, products, brands or comparisons with other icon sets.",
    'Answer with JSON only: {"titles":["…","…","…"],"descriptions":["…","…","…"],"overview":"…","use_cases":["…","…","…"],"faqs":[{"q":"…","a":"…"},{"q":"…","a":"…"}]}.',
    `titles: three versions, longest first, each clearly shorter than the one before, all ${TITLE[0]} to ${TITLE[1]} characters. Each starts with the icon's name followed by the word "icon", then a short phrase naming what the concept is about in the words people search for, for example "Debug symbol icon for crash reports". The site adds "· free SVG" after it, so write no site name, no "free", "SVG" or "PNG", no question and no quotes.`,
    `descriptions: three versions, longest first, the longest about 22 words and the shortest about 15, all ${DESC[0]} to ${DESC[1]} characters, each ending with a full stop: one or two full sentences saying what the icon stands for and where it is used in an interface. Put the name and the word "icon" in the first sentence, but vary how the sentence opens: lead with the task or the screen as often as with the name.`,
    `overview: two or three sentences, ${OVERVIEW[0]} to ${OVERVIEW[1]} characters: what the concept means for someone building a product, and where in a product it shows up. Do not mention other icons. When the input gives "Also searched as" phrases, work one of them in naturally, here or in a question's answer.`,
    `use_cases: exactly three concrete places in a real interface where this icon belongs, each ${USE_CASE[0]} to ${USE_CASE[1]} characters, each naming a specific screen, control or state, for example "The symbol upload step of a crash reporting dashboard". Do not start them all with the same word. No full stop at the end.`,
    `faqs: exactly two questions a searcher would really ask about this icon's meaning or use, not about licence, price, file formats or how to install it. Each question ${QUESTION[0]} to ${QUESTION[1]} characters and ending with a question mark; each answer ${ANSWER[0]} to ${ANSWER[1]} characters, taken from the facts.`,
    `Style: plain, specific, natural English, the way a careful technical writer writes. No marketing words (${MARKETING.slice(0, 16).join(", ")} and the like). No exclamation marks, no emoji, no em dashes or en dashes: use commas, colons or full stops. Do not begin the overview or a description with "This icon", "The <name> icon" or "<name> is". Never write "perfect for", "ideal for", "whether you" or "in today's". Say each thing once: do not repeat a phrase across the overview, the use cases and the answers.`,
  ].join("\n\n");
}

export function userMessage(f: Facts): string {
  const line = (k: string, v: string | string[]) =>
    (Array.isArray(v) ? v.length : v) ? `${k}: ${Array.isArray(v) ? v.join(", ") : v}` : "";
  return [
    line("Name", f.name),
    line("What it shows", f.description),
    line("Category", `${f.category} / ${f.subcategory}`),
    line("Tags", f.tags),
    line("Also searched as", [...f.aliases, ...f.keywords]),
  ].filter(Boolean).join("\n");
}

const len = (s: string, [lo, hi]: [number, number]) => s.length >= lo && s.length <= hi;
const lower = (s: string) => s.toLowerCase();

/** Faults common to every piece of prose; empty when it is clean. */
function prose(s: string, where: string): string[] {
  const bad: string[] = [];
  const l = lower(s);
  if (/[—–]/.test(s)) bad.push(`${where}: dash`);
  if (/!/.test(s)) bad.push(`${where}: exclamation mark`);
  if (/\p{Extended_Pictographic}/u.test(s)) bad.push(`${where}: emoji`);
  for (const w of MARKETING) if (new RegExp(`\\b${w}\\b`).test(l)) bad.push(`${where}: "${w}"`);
  for (const o of OPENERS) if (l.includes(o)) bad.push(`${where}: "${o}"`);
  for (const o of OTHER_SETS) if (l.includes(o)) bad.push(`${where}: names another set ("${o}")`);
  return bad;
}

/** An opening that reads as the template: "This icon…", "The X icon…", "X is…". */
function templated(s: string, f: Facts, strict = true): boolean {
  const l = lower(s).trim();
  const n = lower(f.name);
  return l.startsWith("this icon") || l.startsWith(`${n} is `) || l.startsWith(`${n} icon is`) ||
    (strict && l.startsWith(`the ${n} icon`));
}

export interface Checked {
  ok: boolean;
  faults: string[];
  title?: string;
  description?: string;
  overview?: string;
  useCases?: string[];
  faqs?: { q: string; a: string }[];
}

export function check(f: Facts, a: Answer, seen?: Map<string, string>): Checked {
  const faults: string[] = [];
  const n = lower(f.name);

  const title = (a.titles ?? []).find((t) =>
    len(t, TITLE) && lower(t).startsWith(`${n} icon`) && !/iconmind|free|svg|png|\?|"/i.test(t) && !prose(t, "t").length);
  if (!title) faults.push(`no title passes (${(a.titles ?? []).map((t) => `${t.length}:${t}`).join(" | ")})`);

  const description = (a.descriptions ?? []).find((d) =>
    len(d, DESC) && d.trim().endsWith(".") && lower(d).includes(n) && lower(d).includes("icon") && !templated(d, f, false) && !prose(d, "d").length);
  if (!description) faults.push(`no description passes (${(a.descriptions ?? []).map((d) => d.length).join(", ")})`);

  const overview = (a.overview ?? "").trim();
  if (!len(overview, OVERVIEW)) faults.push(`overview length ${overview.length}`);
  if (templated(overview, f)) faults.push("overview opens like the template");
  faults.push(...prose(overview, "overview"));

  const useCases = (a.use_cases ?? []).map((u) => u.trim().replace(/\.$/, ""));
  if (useCases.length !== 3) faults.push(`${useCases.length} use cases`);
  for (const u of useCases) {
    if (!len(u, USE_CASE)) faults.push(`use case length ${u.length}: ${u}`);
    faults.push(...prose(u, "use case"));
  }
  // The first word that is not an article: "The upload step…" and "The build list…" differ.
  const firsts = useCases.map((u) => lower(u).split(/\s+/).find((w) => !["the", "a", "an"].includes(w)) ?? "");
  if (new Set(firsts).size !== firsts.length) faults.push("use cases start with the same word");

  const faqs = (a.faqs ?? []).map((q) => ({ q: q.q.trim(), a: q.a.trim() }));
  if (faqs.length !== 2) faults.push(`${faqs.length} faqs`);
  for (const q of faqs) {
    if (!len(q.q, QUESTION) || !q.q.endsWith("?")) faults.push(`question: ${q.q}`);
    if (!len(q.a, ANSWER)) faults.push(`answer length ${q.a.length}`);
    if (/licen[cs]e|pric(e|ing)|\bfree\b|download|install|\bsvg\b|\bpng\b/i.test(q.q)) faults.push(`question off topic: ${q.q}`);
    faults.push(...prose(q.q, "question"), ...prose(q.a, "answer"));
  }

  faults.push(...repeated([overview, ...useCases, ...faqs.map((q) => q.a)], f));
  if (seen) {
    for (const s of sentencesOf(f, [overview, ...useCases, ...faqs.map((q) => q.a)])) {
      const other = seen.get(s);
      if (other && other !== f.slug) faults.push(`sentence also on ${other}: ${s}`);
    }
  }

  return faults.length
    ? { ok: false, faults }
    : { ok: true, faults, title, description, overview, useCases, faqs };
}

const words = (s: string) => lower(s).replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter(Boolean);

/**
 * A six-word run said three times on one page, or twice in one field. The pilot's agent
 * page said "without step-by-step prompts" four times: the description's one fact,
 * restated in every field. Saying it once in the overview and once in an answer is
 * normal, since an answer has to stand on its own; the meta description is not body text
 * and is left out. Runs that contain a word of the icon's name are allowed, since the
 * name has to recur.
 */
function repeated(parts: string[], f: Facts): string[] {
  const own = new Set([...words(f.name), "icon", "icons"]);
  const across = new Map<string, number>();
  const bad = new Set<string>();
  for (const p of parts) {
    const w = words(p);
    const local = new Map<string, number>();
    for (let i = 0; i + 6 <= w.length; i++) {
      const run = w.slice(i, i + 6);
      if (run.some((x) => own.has(x))) continue;
      const r = run.join(" ");
      local.set(r, (local.get(r) ?? 0) + 1);
    }
    for (const [r, n] of local) {
      if (n > 1) bad.add(r);
      across.set(r, (across.get(r) ?? 0) + 1);
    }
  }
  for (const [r, n] of across) if (n > 2) bad.add(r);
  return [...bad].map((r) => `repeats "${r}"`);
}

/**
 * The page's sentences of eight words or more, with the icon's name taken out, for the
 * cross-page check: the same sentence on two pages with only the name swapped is the
 * template showing through, and the run refuses it.
 */
export function sentencesOf(f: Facts, parts: string[]): string[] {
  const name = new RegExp(f.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return parts
    .flatMap((p) => p.split(/(?<=[.?])\s+/))
    .map((s) => words(s.replace(name, "x")).join(" "))
    .filter((s) => s.split(" ").length >= 8);
}
