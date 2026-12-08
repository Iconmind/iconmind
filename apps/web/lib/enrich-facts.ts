import { createHash } from "node:crypto";

/**
 * The facts an icon page's written copy comes from, and the hash that ties the copy to them.
 *
 * The copy (`content/enrich/<slug>.json`, written by `scripts/enrich/run.ts`) is generated
 * from these facts and nothing else, so it can only say what the metadata says. The hash is
 * stored beside it: when a name, a description, a tag or the prompt changes, the hash moves,
 * the page stops showing the old copy and falls back to its template until the copy is
 * written again. Copy that describes an icon as it used to be is worse than none.
 *
 * `related` is left out on purpose: in the metadata it means "drawn alike" (ink distance),
 * not "used together", and given those names the model invented a link between a debug
 * symbol and a change approval.
 *
 * Pure apart from the hash: the site's build and the writer both import it, so they cannot
 * disagree about what "the same facts" means.
 */
export const PROMPT_VERSION = 2;

export interface Facts {
  slug: string;
  name: string;
  description: string;
  category: string;
  subcategory: string;
  tags: string[];
  aliases: string[];
  keywords: string[];
}

export interface Enriched {
  slug: string;
  sourceHash: string;
  model: string;
  generated: string;
  title: string;
  description: string;
  overview: string;
  useCases: string[];
  faqs: { q: string; a: string }[];
}

export const sourceHash = (f: Facts) =>
  createHash("sha256").update(JSON.stringify([PROMPT_VERSION, f])).digest("hex").slice(0, 16);
