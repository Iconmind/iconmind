import type { Metadata } from "next";
import Link from "@/components/link";
import { notFound } from "next/navigation";
import { allIcons, categoryOf, getIcon, iconCount, iconsIn } from "@/lib/icons";
import { hasTagPage, phrase, titleCase } from "@/lib/index-pages";
import { readCells, readSvg, svgBody } from "@/lib/svg";
import { IconStudio } from "@/components/icon-studio";
import { IconTileGrid } from "@/components/icon-tile-grid";
import { PageCta } from "@/components/page-cta";
import { JsonLd, breadcrumbs } from "@/components/json-ld";
import { Badge } from "@/components/ui/badge";
import { ORGANIZATION, SITE_URL } from "@/lib/site";
import { enrichOf } from "@/lib/enrich";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

export function generateStaticParams() {
  return allIcons.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const icon = getIcon(slug);
  if (!icon) return {};
  // Written copy when it is current (lib/enrich.ts), the template otherwise.
  const e = enrichOf(slug);
  return {
    // The query these pages rank for is "<name> icon"; the words that earn the click are
    // the ones a searcher is after next: free, SVG, PNG. Search Console showed pages on
    // the first page with no clicks under the old title, which promised only the brand.
    // Written copy keeps the words that earn the click: the writer's limits leave room.
    title: e ? `${e.title} · free SVG` : `${icon.name} icon · free SVG & PNG`,
    description: e ? `${e.description} Free as SVG or PNG, MIT.` :
      `${icon.description}. Download free as SVG or PNG, or use it as a React, Vue, Svelte or Flutter component. Outline and duotone, MIT.`,
    alternates: { canonical: `/icons/${icon.slug}/` },
  };
}

/**
 * What this page is, in the words a search engine parses. Only what is true.
 *
 * A graph rather than a single node, because the page is two things at once: an image
 * with a licence, and a leaf on a trail. The `BreadcrumbList` is what turns a result's
 * second line from `iconmind.dev › icons › agent` guessed from the URL into the names
 * this site actually calls those levels.
 */
function schema(icon: {
  slug: string; name: string; description: string; category: string; subcategory: string; addedIn: string;
}, categoryName: string, faqs: { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "ImageObject",
        name: `${icon.name} icon`,
        description: icon.description,
        contentUrl: `${SITE_URL}/i/${icon.slug}.svg`,
        thumbnailUrl: `${SITE_URL}/p/${icon.slug}.png`,
        encodingFormat: "image/svg+xml",
        width: { "@type": "QuantitativeValue", value: 24, unitCode: "E37" },
        height: { "@type": "QuantitativeValue", value: 24, unitCode: "E37" },
        // Google's image metadata asks for five fields; the four that name a licence and
        // its owner were here, and Search Console reported the two that were not.
        license: "https://opensource.org/licenses/MIT",
        acquireLicensePage: `${SITE_URL}/docs/license/`,
        creditText: "IconMind",
        copyrightNotice: "IconMind — MIT licensed: commercial use, no attribution required",
        creator: ORGANIZATION,
        copyrightHolder: ORGANIZATION,
        isFamilyFriendly: true,
      },
      breadcrumbs([
        { name: "Icons", path: "/icons/" },
        { name: categoryName, path: `/categories/${icon.category}/` },
        { name: titleCase(icon.subcategory), path: `/categories/${icon.category}/${icon.subcategory}/` },
        { name: icon.name, path: `/icons/${icon.slug}/` },
      ]),
      {
        "@type": "FAQPage",
        mainEntity: faqs.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      },
    ],
  };
}

/**
 * Written copy with its topic words linked: the first mention of one of the icon's tags
 * that has a page, of its group or of its category, each linked once. 4,431 pages sit in
 * Search Console as "discovered, not indexed"; a link in body text is the one Google
 * weighs most when deciding what is worth crawling, and these point at the index pages
 * that list the rest.
 */
type Topic = { phrase: string; href: string };
function topicsOf(icon: { name: string; tags: string[]; category: string; subcategory: string }, categoryName: string): Topic[] {
  const own = new Set(icon.name.toLowerCase().split(/\s+/));
  return [
    ...icon.tags.filter((t) => hasTagPage(t) && !own.has(t)).map((t) => ({ phrase: t.replace(/-/g, " "), href: `/tags/${t}/` })),
    { phrase: phrase(icon.subcategory), href: `/categories/${icon.category}/${icon.subcategory}/` },
    { phrase: categoryName, href: `/categories/${icon.category}/` },
  ];
}
function linked(text: string, topics: Topic[], used: Set<string>) {
  const out: (string | React.ReactElement)[] = [];
  let rest = text;
  for (;;) {
    let best: { at: number; t: Topic; len: number } | null = null;
    for (const t of topics) {
      if (used.has(t.href)) continue;
      const m = new RegExp(`\\b${t.phrase.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").exec(rest);
      if (m && (!best || m.index < best.at)) best = { at: m.index, t, len: m[0].length };
    }
    if (!best) break;
    used.add(best.t.href);
    out.push(rest.slice(0, best.at));
    out.push(<Link key={best.t.href} href={best.t.href} className="text-accent underline-offset-2 hover:underline">{rest.slice(best.at, best.at + best.len)}</Link>);
    rest = rest.slice(best.at + best.len);
  }
  out.push(rest);
  return out;
}

/**
 * The page's questions: two written for this icon when there is current copy, and one that
 * is always true because it is read from the package — the exact export to import. That
 * one is the answer most searchers who land here are after, and no other page has it.
 */
function faqsOf(icon: { name: string; componentName: string }, written: { q: string; a: string }[]) {
  return [
    ...written,
    {
      q: `How do I use the ${icon.name} icon in React?`,
      a: `Install @iconmind/react, then import { ${icon.componentName} } from "@iconmind/react" and render <${icon.componentName} />. The same name is exported by the Vue, Svelte, Solid, Preact, React Native and Astro packages.`,
    },
  ];
}

/**
 * The icon's own page.
 *
 * The drawer is where browsing happens; this exists for what a drawer cannot be — a link
 * somebody can send, and a result a search engine can index. It carries the same
 * customiser, because somebody who arrived here from a search result wants the exact SVG
 * just as much as somebody who got here by clicking a grid cell — and below it the things
 * a drawer has no room for: every cell at once, the spec, and the rest of the category.
 */
export default async function IconPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const icon = getIcon(slug);
  if (!icon) notFound();

  const cells = readCells(icon.category, icon.slug);
  const category = categoryOf(icon.category);
  const categoryName = category?.name ?? icon.category;
  const tile = (i: (typeof allIcons)[number]) => ({
    slug: i.slug,
    name: i.name,
    body: svgBody(readSvg(i.category, i.slug)),
    meta: i.subcategory,
  });

  const related = (icon.related.map(getIcon).filter(Boolean) as typeof allIcons).map(tile);
  // Its neighbours in the same category, for the toolbar and the list — an icon beside five
  // grey boxes proves nothing about whether it holds its own.
  //
  // The eighteen that follow it, group by group, wrapping at the end. It used to be the
  // first eighteen of the category, so those were linked from all 356 DevOps pages and the
  // other 338 from none of them, while Search Console sat on 4,431 pages "discovered,
  // currently not indexed". A sliding window gives every icon the same eighteen links in,
  // mostly from its own group.
  const shelf = [...iconsIn(icon.category)].sort(
    (a, b) => a.subcategory.localeCompare(b.subcategory) || a.slug.localeCompare(b.slug),
  );
  const at = shelf.findIndex((i) => i.slug === icon.slug);
  const rest = shelf.slice(at + 1).concat(shelf.slice(0, at));
  const neighbours = rest.slice(0, 5).map((i) => ({
    slug: i.slug,
    name: i.name,
    body: svgBody(readSvg(i.category, i.slug)),
  }));
  const siblings = rest.slice(0, 18).map(tile);
  const written = enrichOf(icon.slug);
  const faqs = faqsOf(icon, written?.faqs ?? []);
  const topics = topicsOf(icon, categoryName);
  const used = new Set<string>();

  return (
    <article className="px-5 pt-6 pb-20 sm:px-7">
      <JsonLd data={schema(icon, categoryName, faqs)} />

      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/icons/">icons</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={`/categories/${icon.category}/`}>{icon.category}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href={`/categories/${icon.category}/${icon.subcategory}/`}>{icon.subcategory}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{icon.slug}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <header className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex max-w-[62ch] gap-5">
          {/* The icon as an image, not only as inline SVG: an `<img>` with a real URL is
              what Google Images indexes and what a reader sees before the studio hydrates.
              Its source is the build-time PNG the image sitemap lists. */}
          <img
            src={`/p/${icon.slug}.png`}
            alt={`${icon.name} icon — ${icon.description}`}
            width={72}
            height={72}
            className="hidden size-[72px] shrink-0 rounded-xl border border-line bg-panel p-3 sm:block dark:invert"
          />
          <div>
          <h1 className="text-h1 font-semibold">{icon.name}</h1>
          <p className="mt-2 text-lead text-ink-2">{icon.description}</p>
          {/* Every tag is a link. A tag on three or more icons has a page of its own; one
              on fewer goes to the browser with the word typed in — the same list, without
              a thin page for a search engine to index. */}
          <div className="mt-4 flex flex-wrap gap-1.5">
            {icon.tags.map((t) => (
              <Badge key={t} variant="outline" className="px-2.5 transition-colors hover:border-accent" asChild>
                <Link href={hasTagPage(t) ? `/tags/${t}/` : `/icons/?q=${encodeURIComponent(t)}`}>{t}</Link>
              </Badge>
            ))}
          </div>

          {/* The aliases were in the metadata and on no page.
              They are the words somebody types when they do not know what this set calls
              the thing — 255 of the 765 icons have them, and printing them is the only
              unique sentence most of these pages can honestly add. */}
          {icon.aliases.length > 0 && (
            <p className="mt-3 text-meta text-muted">
              Also searched as{" "}
              {icon.aliases.map((a, i) => (
                <span key={a}>
                  {i > 0 && ", "}
                  <span className="font-mono text-ink-2">{a}</span>
                </span>
              ))}
              .
            </p>
          )}
          </div>
        </div>
        <dl className="flex shrink-0 gap-6 sm:gap-8">
          <Fact k="Category" v={categoryName} href={`/categories/${icon.category}/`} />
          <Fact k="Group" v={icon.subcategory} href={`/categories/${icon.category}/${icon.subcategory}/`} />
          <Fact k="Added" v={icon.addedIn} />
          <Fact k="Licence" v="MIT" />
        </dl>
      </header>

      <div className="mt-7">
        <IconStudio
          name={icon.name}
          slug={icon.slug}
          category={icon.category}
          cells={cells}
          neighbours={neighbours}
          spec={{
            category: `${categoryName} / ${icon.subcategory}`,
            elements: icon.elementCount,
            bytes: icon.byteSize,
            added: icon.addedIn,
          }}
        />
      </div>

      <section className="mt-12 max-w-[68ch]">
        {written && (
          <>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em]">About the {icon.name} icon</h2>
            <p className="mt-2 text-ink-2">{linked(written.overview, topics, used)}</p>
            <h3 className="mt-6 text-[14px] font-semibold">Where it fits</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-ink-2">
              {written.useCases.map((u) => <li key={u}>{linked(u, topics, used)}</li>)}
            </ul>
          </>
        )}
        <h3 className={`${written ? "mt-6" : ""} text-[14px] font-semibold`}>Questions</h3>
        <dl className="mt-2 space-y-4">
          {faqs.map(({ q, a }) => (
            <div key={q}>
              <dt className="font-medium text-ink">{q}</dt>
              <dd className="mt-1 text-ink-2">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
                Icons that go with {icon.name}
              </h2>
              <p className="mt-1 text-meta text-muted">
                The concepts this one usually appears beside, not just the ones filed near it.
              </p>
            </div>
            <span className="font-mono text-mono text-muted">{related.length}</span>
          </div>
          {/* Bigger cells than the browse grid, and named.
              Browsing 700 icons wants density; being shown six alternatives to the one
              you already chose wants legibility, and an unlabelled 24px glyph makes you
              hover each one to find out what it is. */}
          <IconTileGrid tiles={related} min={136} size={30} labels fit />
        </section>
      )}

      {siblings.length > 0 && (
        <section className="mt-10">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.01em]">
                More {categoryName} icons
              </h2>
              <p className="mt-1 text-meta text-muted">
                {category?.count ?? rest.length + 1} icons across{" "}
                {category?.subcategories.length ?? 0} groups, drawn to the same grid and the
                same stroke.
              </p>
            </div>
            <Link
              href={`/categories/${icon.category}/`}
              className="shrink-0 text-[13px] text-accent transition-colors hover:text-ink"
            >
              See all {category?.count ?? rest.length + 1} →
            </Link>
          </div>
          <IconTileGrid tiles={siblings} min={136} size={30} labels />
        </section>
      )}

      <a
        className="mt-10 inline-flex items-center gap-1.5 text-meta text-muted underline underline-offset-[3px] transition-colors hover:text-ink"
        href={`https://github.com/iconmind/iconmind/tree/main/packages/icons/icons/${icon.category}/${icon.slug}`}
      >
        Improve this icon on GitHub
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 17 17 7M8.5 7H17v8.5" />
        </svg>
      </a>
      <PageCta heading={`Ship ${icon.name} in your next build`} primary={{ href: `/categories/${icon.category}/`, label: `Browse ${categoryName}` }}>
        {icon.name} is one of {iconCount.toLocaleString("en-GB")} icons compiled from a single
        grid — outline and duotone, three weights, every cell generated rather than redrawn.
        MIT licensed: commercial use, no attribution, no seat count.
      </PageCta>

    </article>
  );
}

function Fact({ k, v, href }: { k: string; v: string; href?: string }) {
  return (
    <div>
      <dt className="label">{k}</dt>
      <dd className="mt-1 text-ui font-medium">
        {href ? (
          <Link href={href} className="transition-colors hover:text-accent">{v}</Link>
        ) : (
          v
        )}
      </dd>
    </div>
  );
}
