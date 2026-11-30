import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

const INDUSTRY_SLUGS = [
  "retail",
  "restaurant",
  "bar",
  "barbershop",
  "pharmacy",
  "hr-payroll",
  "finance",
  "asset-management",
  "logistics-warehousing",
  "procurement-wholesale",
  "education-training",
  "professional-services",
] as const;

/**
 * Every indexable marketing page. `/demo` is deliberately absent: it is a
 * permanent redirect to `/demo-request`, and a sitemap must contain final 200
 * URLs only. `tests/seo/sitemap.test.ts` walks `src/app/(marketing)` and fails
 * if a page is added here and not listed, so the two cannot drift.
 *
 * `lastModified` is omitted rather than set to the build time: every deploy used
 * to re-stamp all URLs with "now", which is the fastest way to teach a crawler
 * that the value is meaningless.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const url = (path: string) => `${SITE_URL}${path === "/" ? "" : path}`;

  return [
    { url: url("/"), changeFrequency: "weekly", priority: 1, images: [`${SITE_URL}/og-image.png`] },
    { url: url("/features"), changeFrequency: "monthly", priority: 0.9, images: [`${SITE_URL}/images/og/features.png`] },
    { url: url("/pricing"), changeFrequency: "monthly", priority: 0.9, images: [`${SITE_URL}/images/og/pricing.png`] },
    { url: url("/pricing/features"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/industries"), changeFrequency: "monthly", priority: 0.9, images: [`${SITE_URL}/images/og/industries.png`] },
    ...INDUSTRY_SLUGS.map((slug) => ({
      url: url(`/industries/${slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
      images: [`${SITE_URL}/images/og/${slug}.png`],
    })),
    { url: url("/about"), changeFrequency: "monthly", priority: 0.8 },
    { url: url("/contact"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/demo-request"), changeFrequency: "monthly", priority: 0.8 },
  ];
}
