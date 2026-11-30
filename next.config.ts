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
  // NOTE: no host redirect here. The Vercel project's domain settings own the
  // apex/www decision and run before the app; a `www -> apex` rule in this file
  // fights the platform's `apex -> www` redirect and puts the whole site in an
  // infinite loop. Keep the host choice in the Vercel dashboard only, and keep
  // it identical to SITE_URL in src/lib/seo.ts.
};

export default nextConfig;
