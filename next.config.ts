import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  // One canonical host. Serving the site on both www and apex splits every
  // ranking signal across two URLs; the apex is what canonicals, the sitemap
  // and structured data all name, so www redirects to it permanently.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.lipapoint.co.ke" }],
        destination: "https://lipapoint.co.ke/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
