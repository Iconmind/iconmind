import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { categoryOf, getIcon, type IconMeta } from "@/lib/icons";
import { sourceHash, type Enriched, type Facts } from "@/lib/enrich-facts";

/**
 * An icon page's written copy, when there is current copy for it.
 *
 * `scripts/enrich/run.ts` writes it; this only reads it at build. "Current" means written
 * from the facts the page has now: the hash stored with the copy has to match the hash of
 * today's metadata, or the page keeps its template. A renamed icon must not keep a title
 * that names what it used to be.
 */
const DIR = join(process.cwd(), "content/enrich");

const factsOf = (i: IconMeta & { keywords?: string[] }): Facts => ({
  slug: i.slug,
  name: i.name,
  description: i.description,
  category: categoryOf(i.category)?.name ?? i.category,
  subcategory: i.subcategory,
  tags: i.tags,
  aliases: i.aliases ?? [],
  keywords: i.keywords ?? [],
});

export function enrichOf(slug: string): Enriched | null {
  const icon = getIcon(slug);
  const file = join(DIR, `${slug}.json`);
  if (!icon || !existsSync(file)) return null;
  const e = JSON.parse(readFileSync(file, "utf8")) as Enriched;
  return e.sourceHash === sourceHash(factsOf(icon)) ? e : null;
}
