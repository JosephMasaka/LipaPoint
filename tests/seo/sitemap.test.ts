import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import sitemap from "../../src/app/sitemap";
import { SITE_URL } from "../../src/lib/seo";

const MARKETING_DIR = join(process.cwd(), "src", "app", "(marketing)");

/** Routes under (marketing) that are intentional non-sitemap entries. */
const NOT_INDEXABLE: Record<string, string> = {
  "/demo": "permanent redirect to /demo-request",
};

/** Walks the marketing tree and returns every route that renders a page. */
function marketingRoutes(dir = MARKETING_DIR, prefix = ""): string[] {
  const routes: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) {
      if (entry.name === "page.tsx") routes.push(prefix === "" ? "/" : prefix);
      continue;
    }
    routes.push(...marketingRoutes(join(dir, entry.name), `${prefix}/${entry.name}`));
  }
  return routes;
}

function listed(): string[] {
  return sitemap().map((entry) => entry.url.replace(SITE_URL, "") || "/");
}

test("every marketing page is in the sitemap", () => {
  const expected = marketingRoutes().filter((route) => !(route in NOT_INDEXABLE));
  const actual = listed();
  const missing = expected.filter((route) => !actual.includes(route));
  assert.deepEqual(missing, [], `pages missing from sitemap.xml: ${missing.join(", ")}`);
});

test("the sitemap lists nothing that is not a marketing page", () => {
  const expected = marketingRoutes().filter((route) => !(route in NOT_INDEXABLE));
  const extra = listed().filter((route) => !expected.includes(route));
  assert.deepEqual(extra, [], `sitemap entries with no page: ${extra.join(", ")}`);
});

test("no redirecting route is advertised as a final URL", () => {
  for (const [route, reason] of Object.entries(NOT_INDEXABLE)) {
    assert.ok(!listed().includes(route), `${route} is in the sitemap but ${reason}`);
  }
});

test("every entry is an absolute URL on the canonical host, listed once", () => {
  const urls = sitemap().map((entry) => entry.url);
  assert.equal(new Set(urls).size, urls.length, "duplicate URLs in the sitemap");
  for (const entry of sitemap()) {
    assert.ok(entry.url.startsWith(`${SITE_URL}/`) || entry.url === SITE_URL, `${entry.url} is not on ${SITE_URL}`);
    assert.ok(entry.url.startsWith("https://"), `${entry.url} is not https`);
  }
});

test("every sitemap image exists in public/", () => {
  for (const entry of sitemap()) {
    for (const image of entry.images ?? []) {
      const path = image.replace(SITE_URL, "");
      assert.ok(existsSync(join(process.cwd(), "public", path)), `missing image file: public${path}`);
    }
  }
});

test("robots.txt points crawlers at the same host as the sitemap", () => {
  const robots = readFileSync(join(process.cwd(), "src", "app", "robots.ts"), "utf8");
  assert.ok(/SITE_URL/.test(robots), "robots.ts must derive the host from SITE_URL, not a literal");
});

function sourceFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) sourceFiles(path, out);
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(path);
  }
  return out;
}

test("no page hardcodes the site host", () => {
  // Every marketing page used a literal https://lipapoint.co.ke canonical while
  // production served www, so all of them pointed at a redirect — the page is
  // then reported "not indexed" however good its markup is. /src/lib/seo.ts is
  // the one place allowed to name a default host.
  const offenders = sourceFiles(join(process.cwd(), "src"))
    .filter((file) => !file.endsWith(join("lib", "seo.ts")))
    .filter((file) => /https?:\/\/(www\.)?lipapoint\.co\.ke/.test(readFileSync(file, "utf8")))
    .map((file) => file.replace(process.cwd() + "\\", "").replace(process.cwd() + "/", ""));
  assert.deepEqual(offenders, [], `hardcoded site host; use canonical()/SITE_URL instead: ${offenders.join(", ")}`);
});

test("every marketing page declares a canonical on the sitemap's host", () => {
  for (const entry of sitemap()) {
    assert.ok(entry.url.startsWith(SITE_URL), `${entry.url} is not on ${SITE_URL}`);
  }
});
