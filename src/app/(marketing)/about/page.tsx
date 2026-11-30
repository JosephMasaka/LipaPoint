import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import {
  BRAND_ALTERNATE_NAMES,
  BRAND_NAME,
  SITE_NAME,
  breadcrumbJsonLd,
  canonical,
  faqJsonLd,
  jsonLdGraph,
  keywords,
  serializeJsonLd,
} from "@/lib/seo";
import type { FaqEntry } from "@/lib/seo";

export const metadata: Metadata = {
  title: "About LipaPoint — Kenyan Business Management System",
  description:
    "LipaPoint is a Kenyan business management system: POS with M-Pesa, inventory, accounting, statutory payroll and KRA eTIMS invoicing for restaurants, bars, shops, supermarkets and pharmacies. Learn what LipaPoint is and how it is spelled.",
  keywords: keywords("pos", "industries"),
  alternates: { canonical: canonical("/about") },
  openGraph: {
    title: "About LipaPoint — Kenyan Business Management System",
    description:
      "What LipaPoint is, who it is for, and why Kenyan businesses run sales, stock, staff and the books on it.",
    url: canonical("/about"),
    type: "website",
  },
};

/**
 * The answers are rendered on the page from the same array the FAQ schema is
 * built from, because Google discards markup whose answers are not visible.
 */
const FAQS: readonly FaqEntry[] = [
  {
    question: "What is LipaPoint?",
    answer:
      "LipaPoint is a business management system (ERP) built for Kenyan businesses. One login covers point of sale, M-Pesa and card payments, inventory, purchasing, accounting, statutory payroll, fixed assets, customer loyalty, KRA eTIMS invoicing and an AI business assistant.",
  },
  {
    question: "Is LipaPoint the same as Lipa Point or LipaPoint ERP?",
    answer:
      "Yes — Lipa Point, LipaPoint ERP and LipaPoint ERP Kenya are the same product. The single word LipaPoint is the official spelling and lipapoint.co.ke is the only official website.",
  },
  {
    question: "Who is LipaPoint for?",
    answer:
      "Restaurants, bars and lodges, retail shops and supermarkets, pharmacies, barbershops and salons, wholesalers, schools, and professional services firms — anywhere in Kenya that sells to customers, holds stock and employs staff.",
  },
  {
    question: "How much does LipaPoint cost?",
    answer:
      "LipaPoint is billed monthly in Kenyan shillings and starts from KES 999 per month, with no setup fees. Current plans and what each one includes are on the pricing page.",
  },
  {
    question: "Does LipaPoint work without internet?",
    answer:
      "Yes. LipaPoint keeps selling when the connection drops: sales are recorded on the device and synchronise with the server once the connection returns, so a till never has to stop.",
  },
  {
    question: "Is LipaPoint eTIMS compliant?",
    answer:
      "Yes. LipaPoint issues KRA eTIMS invoices (OSCU and VSCU), signs them with the tenant's own device credentials, and keeps the submitted invoices on record for audit.",
  },
  {
    question: "Where is LipaPoint based?",
    answer:
      "LipaPoint is built and supported from Nairobi, Kenya, for Kenyan businesses. Support is available in English and Swahili by phone, WhatsApp and email.",
  },
];

const PILLARS = [
  {
    title: "One record of the business",
    body: "A sale, the stock it moved, the payment it took, the receipt it produced and the ledger entry it created are the same event — not four exports that have to be reconciled at month end.",
  },
  {
    title: "Built for Kenyan rules",
    body: "PAYE, NSSF, SHIF and the Housing Levy; VAT; KRA eTIMS fiscal invoices; M-Pesa as a first-class payment method rather than a bolt-on.",
  },
  {
    title: "Runs when the network does not",
    body: "Offline mode keeps tills selling and syncs afterwards, because a shop cannot close because the internet did.",
  },
];

export default function AboutPage() {
  const structuredData = serializeJsonLd(
    jsonLdGraph(
      {
        "@type": "AboutPage",
        "@id": canonical("/about"),
        url: canonical("/about"),
        name: `About ${BRAND_NAME}`,
        description: `${BRAND_NAME} is a Kenyan business management system for point of sale, inventory, payments, payroll, accounting and KRA eTIMS invoicing.`,
        inLanguage: "en-KE",
        isPartOf: { "@id": "https://lipapoint.co.ke/#website" },
        about: { "@id": "https://lipapoint.co.ke/#organization" },
        publisher: { "@id": "https://lipapoint.co.ke/#organization" },
      },
      breadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "About", path: "/about" },
      ])
    )
  );

  return (
    <div className="py-20 px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: structuredData }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqJsonLd(FAQS, "/about")) }}
      />

      <div className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm text-text-muted">
          <Link href="/" className="hover:text-text-secondary">
            Home
          </Link>
          <span className="px-2">/</span>
          <span className="text-text-secondary">About</span>
        </nav>

        <h1 className="text-4xl font-bold text-text-primary">
          About {BRAND_NAME}
        </h1>
        <p className="mt-6 text-lg text-text-secondary">
          {BRAND_NAME} is a Kenyan business management system — the single place
          where a business records what it sold, what it still has in stock, what
          it is owed, what it owes the tax authority and what it pays its staff.
          It is used by restaurants, bars, shops, supermarkets, pharmacies,
          salons, wholesalers and professional practices across Kenya, and it is
          made and supported in Nairobi.
        </p>
        <p className="mt-4 text-text-secondary">
          {SITE_NAME} is the same product described at greater length elsewhere on
          this site: it bundles point of sale, M-Pesa and card payments,
          inventory and purchasing, accounting, statutory payroll, fixed assets,
          customer loyalty, KRA eTIMS invoicing and an AI assistant that answers
          from your own figures. It is sold as a monthly subscription in Kenyan
          shillings with no setup fees.
        </p>

        <h2 className="mt-14 text-2xl font-semibold text-text-primary">
          The name
        </h2>
        <p className="mt-4 text-text-secondary">
          {BRAND_NAME} is written as one word, capital L, capital P:{" "}
          <strong className="text-text-primary">{BRAND_NAME}</strong>. It is
          frequently typed as{" "}
          {BRAND_ALTERNATE_NAMES.slice(0, 2).join(" or ")} — all of these refer to
          this same product, and <strong className="text-text-primary">lipapoint.co.ke</strong>{" "}
          is its only official website. The name comes from{" "}
          <em>lipa</em> (Swahili for “pay”) and <em>point</em> (the till, the
          point of sale): the point where a customer pays.
        </p>

        <h2 className="mt-14 text-2xl font-semibold text-text-primary">
          What it does differently
        </h2>
        <div className="mt-6 space-y-6">
          {PILLARS.map((pillar) => (
            <div key={pillar.title} className="rounded-xl border border-border p-5">
              <h3 className="font-semibold text-text-primary">{pillar.title}</h3>
              <p className="mt-2 text-sm text-text-secondary">{pillar.body}</p>
            </div>
          ))}
        </div>

        <h2 className="mt-14 text-2xl font-semibold text-text-primary">
          Common questions
        </h2>
        <dl className="mt-6 space-y-6">
          {FAQS.map((faq) => (
            <div key={faq.question}>
              <dt className="font-semibold text-text-primary">{faq.question}</dt>
              <dd className="mt-2 text-sm text-text-secondary">{faq.answer}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-14 flex flex-col gap-4 sm:flex-row">
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center gap-2 rounded-full bg-gold px-8 py-3.5 text-sm font-semibold text-black transition-colors hover:bg-gold/90"
          >
            See plans &amp; pricing
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex items-center justify-center rounded-full border border-border px-8 py-3.5 text-sm font-semibold text-text-primary transition-colors hover:bg-surface-elevated"
          >
            Talk to us
          </Link>
        </div>
      </div>
    </div>
  );
}
