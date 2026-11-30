# Profile copy for the brand's social accounts

Ready-to-paste text for `facebook.com/lipapoint`, `x.com/lipapoint` and
`instagram.com/lipapoint` — the three URLs `sameAs` in `src/lib/seo.ts` claims are
the brand. Copy them verbatim.

Why it matters: search engines build the "LipaPoint" entity from what independent
pages say about it. If a profile calls the product "Lipa Point POS" while the site
says "LipaPoint ERP", the signals disagree and the entity stays fuzzy — which is
how an unrelated place keeps winning the brand query.

## Rules (apply to every profile)

1. **Display name is exactly `LipaPoint`.** No "Lipa Point", no "LipaPoint ERP",
   no emoji-only name. Descriptor goes in the bio, never the name field.
2. **Website field is exactly `https://lipapoint.co.ke`** (or the platform's
   primary host if that ever becomes `www` — it must match `SITE_URL`).
3. **Logo:** `public/icons/icon-512.png` (square, 512×512). Same file everywhere.
4. **Bio first line** must contain the phrase "Kenyan business management system"
   — the same words the site and its structured data use.
5. **Location:** Nairobi, Kenya. Category: Software Company / Business Service.
6. Never claim a customer count, a rating or an award the business cannot document.

## Name and handle

| Field | Value |
|---|---|
| Display name | `LipaPoint` |
| Handle (all platforms) | `@lipapoint` |
| Category | Software company · Business management software |
| Location | Nairobi, Kenya |

## Facebook

**Short description (≤255 characters)**

```
LipaPoint is a Kenyan business management system: point of sale with M-Pesa, inventory, purchasing, accounting, statutory payroll and KRA eTIMS invoicing on one platform. Built for restaurants, bars, shops, supermarkets and pharmacies.
```

**Long description / About**

```
LipaPoint is a business management system (ERP) built in Nairobi for Kenyan businesses.

One login covers what a business actually runs on: point of sale with M-Pesa, cash, card and split payments; inventory, transfers and expiry tracking; purchase orders and suppliers; accounting with bank and VAT reconciliation; statutory payroll for PAYE, NSSF, SHIF and the Housing Levy; a fixed asset register; customer loyalty and online ordering; KRA eTIMS invoicing (OSCU and VSCU); and an AI assistant that answers questions from the business's own figures.

Who it is for: restaurants and bars, retail shops and supermarkets, pharmacies, barbershops and salons, wholesalers, schools and professional practices.

How it is sold: a monthly subscription in Kenyan shillings, from KES 999, with no setup fees. It works offline — a till keeps selling and syncs when the connection returns.

Website: https://lipapoint.co.ke
Phone: +254 791 298 382
Email: lipapoint@lipapoint.co.ke
WhatsApp: +254 793 973 146
```

## X (Twitter)

**Name** `LipaPoint` · **Bio (≤160 characters)**

```
Kenyan business management system: POS with M-Pesa, inventory, accounting, statutory payroll and KRA eTIMS invoicing in one platform. lipapoint.co.ke
```

**Location** `Nairobi, Kenya` · **Website** `https://lipapoint.co.ke`

## Instagram

**Name field** `LipaPoint` · **Username** `@lipapoint`

**Bio (≤150 characters, first line is the searchable part)**

```
Kenyan business management system
POS · M-Pesa · Stock · Payroll · eTIMS
lipapoint.co.ke
```

**Category** Software company · **Contact** +254 791 298 382 · lipapoint@lipapoint.co.ke

## First post (all three platforms)

The launch post should name the product and link to the site, because that link is
the profile's only crawlable path back to the entity.

```
LipaPoint is a business management system for Kenyan businesses — point of sale, M-Pesa payments, stock, payroll, the books and KRA eTIMS in one place.

No setup fees. Monthly plans from KES 999. Works offline.

See how it fits your business: https://lipapoint.co.ke
```

## Pinned post

```
What is LipaPoint?

A Kenyan business management system. One login for the till, stock, payments, staff and the books:

· POS with M-Pesa, cash, card and split payments
· Inventory, transfers and expiry tracking
· Payroll with PAYE, NSSF, SHIF and Housing Levy
· Accounting and VAT reconciliation
· KRA eTIMS invoices (OSCU & VSCU)
· Works offline

Built in Nairobi → https://lipapoint.co.ke/about
```

## After the profiles exist

1. Confirm each URL in `sameAs` (`src/lib/seo.ts`) resolves and is the account
   being kept. A dead profile there weakens the entity — delete the entry instead.
2. Add `rel="me"` from each profile back to the site where the platform allows a
   website field (Facebook About, X profile, Instagram bio link).
3. Wait a few days, then re-check in Search Console: the entity improves when the
   profile pages themselves are indexed and name the brand consistently.
