import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { PWAProvider } from "@/components/pwa-provider";
import { LoadingBar } from "@/components/loading-bar";
import { OfflineIndicator } from "@/components/offline-indicator";
import { Toaster } from "@/components/ui/toast";
// The canonical host is a deploy-time value (see src/lib/seo.ts): hardcoding it
// here is what let the metadata and the platform's redirect disagree.
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#d4a843",
};


/**
 * Search Console. Set GOOGLE_SITE_VERIFICATION to the token Search Console
 * gives you for the "HTML tag" method (or BING_SITE_VERIFICATION for Bing);
 * when unset no meta tag is rendered, rather than shipping a placeholder that
 * silently fails verification.
 */
const GOOGLE_SITE_VERIFICATION = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const BING_SITE_VERIFICATION = process.env.BING_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "LipaPoint ERP — All-in-One Business Management System for Kenya",
    template: "%s | LipaPoint ERP Kenya",
  },
  description:
    "Kenya's all-in-one ERP system. Point of sale, inventory, M-Pesa payments, statutory payroll, accounting, fixed assets and KRA eTIMS invoicing — in one platform. No setup fees.",
  keywords: [
    "ERP system Kenya",
    "ERP software Kenya",
    "business management system Kenya",
    "POS system Kenya",
    "point of sale Kenya",
    "M-Pesa POS",
    "restaurant POS Kenya",
    "retail POS system",
    "bar POS system",
    "supermarket POS",
    "pharmacy POS Kenya",
    "inventory management Kenya",
    "sales tracking software Kenya",
    "KRA compliant POS",
    "best POS system Nairobi",
    "affordable POS Kenya",
    "cloud POS Kenya",
    "POS software Kenya",
    "till system Kenya",
    "EPOS Kenya",
    "mfumo wa mauzo",
  ],
  authors: [{ name: "LipaPoint", url: SITE_URL }],
  creator: "LipaPoint",
  publisher: "LipaPoint",
  manifest: "/manifest.json",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    type: "website",
    locale: "en_KE",
    url: SITE_URL,
    siteName: "LipaPoint",
    title: "LipaPoint ERP — Run Your Whole Business From One System",
    description:
      "All-in-one ERP with POS, M-Pesa, inventory, payroll, accounting & KRA eTIMS. Built for restaurants, bars, retail, supermarkets & pharmacies in Kenya.",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "LipaPoint ERP System - Run Your Business Smarter",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "LipaPoint ERP — Run Your Whole Business From One System",
    description:
      "All-in-one ERP with POS, M-Pesa, inventory, payroll & KRA eTIMS. No setup fees. Cancel anytime.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "LipaPoint",
  },
  verification: {
    ...(GOOGLE_SITE_VERIFICATION && { google: GOOGLE_SITE_VERIFICATION }),
    ...(BING_SITE_VERIFICATION && { other: { "msvalidate.01": BING_SITE_VERIFICATION } }),
  },
  category: "business",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head>
        <link rel="icon" type="image/svg+xml" href="/icons/icon-192.svg" />
        <link rel="icon" type="image/png" sizes="192x192" href="/icons/icon-192.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="geo.region" content="KE" />
        <meta name="geo.placename" content="Nairobi" />
        <meta name="geo.position" content="-1.2921;36.8219" />
        <meta name="ICBM" content="-1.2921, 36.8219" />
      </head>
      <body className="min-h-screen bg-surface text-text-primary antialiased">
        <ThemeProvider>
          <PWAProvider>
            <LoadingBar />
            {children}
            <OfflineIndicator />
          </PWAProvider>
        </ThemeProvider>
        <Toaster />
        <script
          dangerouslySetInnerHTML={{
            __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>{navigator.serviceWorker.register('/sw.js',{scope:'/'}).then(r=>{r.update();setInterval(()=>r.update(),60*60*1000)})})}`,
          }}
        />
      </body>
    </html>
  );
}
