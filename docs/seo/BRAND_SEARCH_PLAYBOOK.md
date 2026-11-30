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
| `www.lipapoint.co.ke` → `lipapoint.co.ke` permanent redirect | `next.config.ts` | Two hostnames for one site splits every signal. All canonicals, the sitemap and structured data name the apex. |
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
3. **Get mentions that link back.** A product page on directories and listings the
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
