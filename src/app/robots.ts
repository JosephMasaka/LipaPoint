import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/login",
          "/register",
          "/forgot-password",
          "/reset-password",
          // App chrome, not content: the offline shell and receipt print view
          // have no standalone meaning to a search result.
          "/offline",
          "/print/",
        ],
      },
    ],
    sitemap: "https://lipapoint.co.ke/sitemap.xml",
    host: "https://lipapoint.co.ke",
  };
}
