# Ranking for the brand query "lipapoint"

Typing `lipapoint` into Google currently returns a US national-park viewpoint that
shares the brand's letters in a different order of importance. A brand query is
the easiest search to win and the one most likely to bring paying customers, so
this document records what the site now does about it and what only the owner can
do.

## Why on-page work alone cannot win it

Google resolves "lipapoint" to an entity, not to a string. It has evidence that
"Lipa Point" (Grand Canyon) is a place: park-service pages, maps, travel writing,
photos. It has almost no evidence that "LipaPoint" is a product, because that
evidence lives off-site — profiles, listings, mentions, links. Nothing in
`src/app` can create that evidence. What the site can do is make the entity
unambiguous and trivially machine-readable, which is what the changes below do.

Google also has no obligation to rank a site first for its own name if a more
established entity matches the query better. Expect movement over weeks, not days,
and expect the first signal of progress to be the site ranking for
"lipapoint erp" and "lipapoint kenya" before the bare brand.

## Measured on 30 November 2026: the site is not in the index

Before tuning anything, three checks, because they change the order of work:

| Check | Result | Meaning |
|---|---|---|
| `site:lipapoint.co.ke` on Google | **0 results** | Not one page is indexed. |
| `"lipapoint.co.ke"` as a phrase | **0 results** | No page anywhere on the web links to or mentions the site. |
| `curl` as Googlebot and Bingbot on `/`, `/pricing`, `/features`, `/about`, `/sitemap.xml` | **200, no redirect** | Nothing is blocking the crawler. `robots.txt` says `Allow: /`, the home page sends `index, follow` with a self-referential canonical, and the sitemap lists 20 URLs. |

So the markup is fine and the crawler is not blocked — **the site has simply never been crawled.**
Ranking is a later stage of a pipeline that has not started: a page cannot rank for
"lipa point", or for anything else, until it is fetched, indexed, and has enough
evidence behind it to be preferred over the pages already answering that query.
No on-page change moves this. The order of work is indexing, then links, then content.

### The query is more contested than it looks

The results Google returns today for "lipa point" are other products with almost the
same name: **LipaPOS** (`lipapos.co.ke`), LipaSpot (`lipaspot.co.ke`), LipanaPOS
(`lipana.app`), LipaPay and Lipa Later. LipaPOS even publishes the near-identical
claim "Run your whole business on one POS & ERP". A searcher typing the brand is
therefore being handed lookalike competitors, and those domains are established
enough to be chosen over a site with no links at all. This is a disambiguation
problem first and a ranking problem second — which is what `/about`, `alternateName`
and the off-site work below exist to solve.

### Order of work

1. Index (owner: Search Console verification + sitemap submission — the single
   highest-value action available, and nothing else matters until it is done).
2. Links and consistent profiles (owner: see the off-site section below).
3. Content depth (the marketing pages already cover the modules).

## Shipped (on-page)

| Change | File | Why it matters |
|---|---|---|
| Home `<h1>` now reads "LipaPoint runs your whole business from one system" | `src/app/(marketing)/page.tsx` | The H1 was the only major on-page element that never said the brand. Headings are among the strongest textual brand signals. |
| Brand definition paragraph under the hero | `src/app/(marketing)/page.tsx` | Puts the exact phrase "LipaPoint is a Kenyan business management system" in visible body text near the top. |
| `/about` page: what LipaPoint is, the name, the product, FAQ | `src/app/(marketing)/about/page.tsx` | An entity page is what search engines read to answer "what is this thing?"; it also gives the brand a stable URL to link to and cite. |
| `Organization.name` is now `LipaPoint`, with `alternateName` variants ("LipaPoint ERP", "Lipa Point", "LipaPoint Kenya", …) | `src/lib/seo.ts` | `name` was "LipaPoint ERP", so the entity was described by a phrase rather than the brand. Alternate names tell Google the spellings are one entity — including the misspelling "Lipa Point". |
| `Organization.logo` is now a 512×512 PNG (`/icons/icon-512.png`) instead of an SVG | `src/lib/seo.ts`, `public/icons/` | Google's logo guidance requires raster ≥112×112; an SVG reference is ignored, which left the knowledge-panel logo slot empty. |
| `address` (Nairobi, KE), `slogan`, `knowsAbout` (POS, eTIMS, payroll …) on `Organization` | `src/lib/seo.ts` | Extra corroborating attributes; `knowsAbout` ties the entity to the topics it is expected to answer for. |
| `AboutPage`, `BreadcrumbList` and `FAQPage` markup | `/about` | `FAQPage` on the page that answers brand questions; breadcrumbs make the site structure legible. |
| `FAQPage` on the home page, answers rendered on the page | `src/app/(marketing)/page.tsx` | Same rule as above: markup without visible answers is discarded. |
| "About" in the nav and footer, `/about` in the sitemap | `layout.tsx`, `sitemap.ts` | An unlinked page earns no internal links. |
| Canonical host read from `NEXT_PUBLIC_SITE_URL` instead of a hardcoded apex | `src/lib/seo.ts`, `layout.tsx`, `sitemap.ts`, `robots.ts` | The code said apex while the deployment served www, so every canonical and sitemap URL was a redirect. One env var now moves canonicals, JSON-LD `@id`s, `robots.txt` and the sitemap together. **Set it in Vercel to match the project's primary domain.** |
| `lastmod` removed from the sitemap | `src/app/sitemap.ts` | It was `new Date()` at build time, so every deploy re-stamped all URLs as "changed" — the fastest way to get `lastmod` ignored. |
| Sitemap lists every marketing page, and a test enforces it | `src/app/sitemap.ts`, `tests/seo/sitemap.test.ts` | A page added without a sitemap entry is a page with no discovery path. The test also fails on a hardcoded host or a missing OG image. |
| All 15 marketing pages now derive their canonical and `og:url` from `canonical()` | `src/app/(marketing)/**/page.tsx` | Every page had a literal apex canonical while production served www, so each declared its canonical to be a different URL than the one a crawler reached — the textbook cause of "Page is not indexed". |
| `/about` added to the middleware allowlist | `src/middleware.ts` | Every single-segment path is treated as a tenant slug, so `/about` redirected to `/login` in production. Any future one-segment public page needs the same entry — local dev never shows this, because the middleware only redirects when a session is expected. |
| `robots.txt`: `/offline` and `/print/` disallowed, `host` declared | `src/app/robots.ts` | Keeps crawl budget on pages that can rank. |

## Still needs the owner (off-site, cannot be done from the repo)

1. **Verify Search Console and submit the sitemap.** Set `GOOGLE_SITE_VERIFICATION`
   in the deployment environment (`src/app/layout.tsx` renders the meta tag only
   when it is set), then submit `https://lipapoint.co.ke/sitemap.xml`. Without
   this there is no way to see which queries already surface the site, and
   "lipapoint" impressions are the metric that must go up.
2. **Make every profile say the same thing.** The `sameAs` list in `src/lib/seo.ts`
   points at `facebook.com/lipapoint`, `twitter.com/lipapoint` and
   `instagram.com/lipapoint`. Every one of those must exist, be active, and use
   the identical name "LipaPoint" plus the URL `lipapoint.co.ke`. A `sameAs` entry
   pointing at a dead profile actively weakens the entity. Remove any that will
   not be maintained.
3. **Get mentions that link back.** Start with the profile that already ranks:
   the `@lipapoint` Instagram account appears in Google's results for the brand,
   so its bio link is both the fastest crawl path to the site and the first real
   backlink. Then a product page on directories and listings the
   brand is eligible for (Google Business Profile for the Nairobi office, Kenyan
   business and tech directories, the KRA eTIMS integrator listing if applicable),
   plus any press, podcast or customer-site mention. A handful of real links that
   say "LipaPoint" beats any amount of on-page tuning for a brand query.
4. **Ask customers to name the product.** Testimonials and case studies that say
   "we run on LipaPoint" create the kind of independent mention search engines
   trust most.
5. **Consider Wikidata** once there are a few independent sources to cite (a
   registered business record, press coverage). A Wikidata item with the official
   URL is the strongest single disambiguation signal available for a brand name
   that collides with a place.

## Deployment checks that outrank any other SEO work

These were found by fetching the live site, not by reading the code. Repeat them
after every deploy:

```bash
# 1. One hop, then 200. Two 308s pointing at each other means the host redirect
#    in next.config.ts is fighting the platform's domain setting.
curl -sSL -o /dev/null -w '%{http_code} hops=%{num_redirects}\n' https://lipapoint.co.ke/

# 2. Every marketing page must answer 200, never a redirect to /login.
for p in about features pricing industries contact demo-request; do
  curl -sS -o /dev/null -w "$p %{http_code} %{redirect_url}\n" https://www.lipapoint.co.ke/$p
done

# 3. The sitemap must name the host that actually serves 200, not a redirect.
curl -sS https://www.lipapoint.co.ke/sitemap.xml | grep -o 'https://[^<]*\.co\.ke[^<]*' | head -3
```

On 30 November a `www -> apex` rule in `next.config.ts` was added alongside the
SEO changes; the Vercel project already redirected apex to www, so the two rules
bounced every request between hosts and the site was unreachable until the rule
was removed. That is why the host decision now lives only in the platform's domain
settings, mirrored by `NEXT_PUBLIC_SITE_URL`.

The same audit found `/about` returning `307 → /login?callbackUrl=%2Fabout`,
because `src/middleware.ts` reads any single-segment path as a tenant slug. Every
public one-segment page must be in `PUBLIC_PATHS`; without it the page is invisible
to crawlers no matter how good its markup is.

## What not to do

- **Do not** stuff "Lipa Point" into body copy, or write pages about Lipan Point /
  Lipa Point the place. A page about a Grand Canyon viewpoint on this domain would
  confuse the entity further, and the phrase already appears legitimately where it
  belongs: in the `alternateName` list and in the "The name" section of `/about`.
- **Do not** add keyword meta tags per page hoping for movement; Google ignores
  `keywords` entirely (it is kept in the codebase for completeness only).
- **Do not** buy links or use doorway pages for the brand query.

## How to tell whether it worked

In Search Console, watch three things over 4–8 weeks:

1. Queries containing "lipapoint" — impressions should climb, and the average
   position should move from unranked into the top few.
2. The `/about` page's own impressions: an entity page getting impressions means
   the brand is being resolved to this site.
3. Enhanced results: FAQ and logo eligibility appearing under "Enhancements" is
   proof the structured data parses.

Also check `site:lipapoint.co.ke` returns the marketing pages rather than dashboard
or authentication URLs — if it does not, the crawl rules need revisiting before
anything else.
