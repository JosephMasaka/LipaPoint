/**
 * Spec §10 — demo tenants as a verification matrix for sub-feature granularity.
 *
 * Standalone and idempotent: it never truncates (unlike `prisma/seed.ts`) and
 * only touches the tenants it owns (slugs starting with `demo-`). Re-running
 * re-materialises each tenant's module/feature rows to the canonical matrix
 * below, so drift from manual toggling in the Apps screen is repaired.
 *
 *   npx tsx prisma/seed.demo-tenants.ts           # seed + assert
 *
 * Each tenant asserts its exact `TenantFeature` set at the end (exit 1 on any
 * mismatch), which is what makes this file the spec §10 acceptance test:
 *
 *   demo-pos-retail       POS only, Retail vertical filter
 *   demo-pos-restaurant   POS only, Restaurant vertical filter
 *   demo-pos-barbershop   POS only, Barbershop vertical filter
 *   demo-finance-hr       Finance + Payroll, zero pos/inventory/assets rows
 *                          (incl. payroll WITHOUT attendance/ATS)
 *   demo-assets-only      Assets only — no general-ledger, so depreciation and
 *                          disposal exercise the soft-dependency fallback
 *   demo-unified          All 8 modules, cross-module links end to end
 *   demo-payroll-only     The client-driven case: payroll runs, but
 *                          attendance/leave/loans/ATS are all OFF
 *   demo-finance-firm     A NEW business vertical (TENANT_TYPE=FINANCE →
 *                          FINANCE category): finance-only, zero POS rows
 *   demo-clinic           TENANT_TYPE=HEALTHCARE → HEALTHCARE_PHARMACY
 *                          category, plus real business data (service
 *                          catalogue, dispensary stock, patients, appointments
 *                          and three completed sales)
 *
 * Every demo owner signs in with password `password123`.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import {
  FEATURE_KEYS,
  FEATURE_REGISTRY,
  MODULE_KEYS,
  featuresForCategory,
  featuresForModule,
} from "../src/lib/module-registry";
import type { FeatureKey, ModuleKey } from "../src/lib/module-registry";
import { getBusinessCategory, TENANT_TYPE_TO_CATEGORY } from "../src/lib/plans";
import { getEffectiveEnabledFeatures } from "../src/lib/features";
import { ensureReportCatalog } from "../src/lib/report-catalog";
import { seedChartOfAccounts } from "../src/lib/coa";

const prisma = new PrismaClient();

type TenantType =
  | "RETAIL"
  | "SUPERMARKET"
  | "RESTAURANT"
  | "BARBERSHOP"
  // The new verticals (see BUSINESS_TYPES / lib/plans).
  | "FINANCE"
  | "HEALTHCARE";

interface DemoDef {
  slug: string;
  name: string;
  type: TenantType;
  tier: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
  /** Modules switched on — everything else stays off. */
  modules: ModuleKey[];
  /** The exact enabled feature set this tenant must resolve to. */
  expected: FeatureKey[];
  /** Seed the default chart of accounts (only meaningful with Finance on). */
  coa: boolean;
  /** Override the 16% tenant default. Clinics bill VAT-exempt consultations, so
   *  a 16% default would inflate every receipt the demo prints. */
  taxRate?: number;
  proves: string;
}

/**
 * Features every tenant resolves to whatever its modules or plan: on 2026-11-04
 * `offline-mode` was made free for every tenant (the write queue is what keeps a
 * till trading offline), so a finance-only tenant still resolves it even though
 * its feature row lives under the pos module. Kept separate from the per-tenant
 * sets below so the "zero pos rows" claims can exempt it deliberately instead of
 * quietly dropping the assertion.
 */
const GLOBAL_FEATURES: FeatureKey[] = ["offline-mode"];

/** The exact set a demo must resolve to: its own matrix plus the global freebies. */
function expectedSetFor(features: FeatureKey[]): FeatureKey[] {
  return [...new Set<FeatureKey>([...features, ...GLOBAL_FEATURES])];
}

/** POS + inventory features, filtered to what the vertical is allowed to see. */
function posFeaturesFor(tenantType: TenantType): FeatureKey[] {
  const applicable = new Set(featuresForCategory(getBusinessCategory(tenantType)));
  return FEATURE_KEYS.filter(
    (key) =>
      (applicable.has(key) || GLOBAL_FEATURES.includes(key)) &&
      (FEATURE_REGISTRY[key].moduleKey === "pos" ||
        FEATURE_REGISTRY[key].moduleKey === "inventory")
  );
}

const POS_MODULES: ModuleKey[] = ["pos", "inventory"];

const FINANCE_HR: FeatureKey[] = [
  "general-ledger",
  "bank-reconciliation",
  "credit-debit-notes",
  "financial-statements",
  "employee-records",
  "payroll",
  "leave-management",
];

const ASSETS_ONLY: FeatureKey[] = [
  "asset-register",
  "depreciation",
  "maintenance-tracking",
  "disposal-management",
];

const PAYROLL_ONLY: FeatureKey[] = ["general-ledger", "employee-records", "payroll"];

const DEMOS: DemoDef[] = [
  {
    slug: "demo-pos-retail",
    name: "Demo — POS Retail",
    type: "RETAIL",
    tier: "STARTER",
    modules: POS_MODULES,
    expected: posFeaturesFor("RETAIL"),
    coa: false,
    proves: "Retail vertical, tier ladder visible, no restaurant/barbershop keys",
  },
  {
    slug: "demo-pos-restaurant",
    name: "Demo — POS Restaurant",
    type: "RESTAURANT",
    tier: "PROFESSIONAL",
    modules: POS_MODULES,
    expected: posFeaturesFor("RESTAURANT"),
    coa: false,
    proves: "Restaurant vertical (tables, menu, KDS, ordering) without barbershop keys",
  },
  {
    slug: "demo-pos-barbershop",
    name: "Demo — POS Barbershop",
    type: "BARBERSHOP",
    tier: "PROFESSIONAL",
    modules: POS_MODULES,
    expected: posFeaturesFor("BARBERSHOP"),
    coa: false,
    proves: "Barbershop vertical (appointments, services, queue) without kitchen keys",
  },
  {
    slug: "demo-finance-hr",
    name: "Demo — Finance & HR Only",
    type: "RETAIL",
    tier: "ENTERPRISE",
    modules: ["finance", "payroll"],
    expected: FINANCE_HR,
    coa: true,
    proves:
      "Back office with NO POS/stock: payroll runs without attendance or ATS (the client-driven case)",
  },
  {
    slug: "demo-assets-only",
    name: "Demo — Assets Only",
    type: "RETAIL",
    tier: "ENTERPRISE",
    modules: ["assets"],
    expected: ASSETS_ONLY,
    coa: false,
    proves:
      "No general-ledger row → depreciation/disposal post nothing to the GL (soft-dependency fallback)",
  },
  {
    slug: "demo-unified",
    name: "Demo — Unified ERP",
    type: "SUPERMARKET",
    tier: "ENTERPRISE",
    modules: [...MODULE_KEYS],
    expected: featuresForCategory(getBusinessCategory("SUPERMARKET")),
    coa: true,
    proves: "All 8 modules: a POS sale posts to GL, payroll shows in Finance, assets cross over",
  },
  {
    slug: "demo-payroll-only",
    name: "Demo — Payroll Only",
    type: "RETAIL",
    tier: "ENTERPRISE",
    // payroll's module-level requires finance, so Finance comes along for the
    // GL floor — but NO payroll sub-feature except `payroll` itself is on.
    modules: ["finance", "payroll"],
    expected: PAYROLL_ONLY,
    coa: true,
    proves:
      "Payroll without Attendance/Leave/Loans/ATS — what the client actually asked for",
  },
  {
    slug: "demo-clinic",
    name: "Demo — Clinic",
    type: "HEALTHCARE",
    tier: "PROFESSIONAL",
    modules: POS_MODULES,
    expected: posFeaturesFor("HEALTHCARE"),
    coa: false,
    taxRate: 0,
    proves:
      "HEALTHCARE vertical: clinic category that books appointments and bills services, with no kitchen keys",
  },
  {
    slug: "demo-finance-firm",
    name: "Demo — Accounting Firm",
    type: "FINANCE",
    tier: "PROFESSIONAL",
    // A new-vertical tenant end to end: TENANT_TYPE=FINANCE resolves to the
    // FINANCE pricing category (plans, limits, register business type) and
    // runs the finance module alone — no POS anywhere.
    modules: ["finance"],
    expected: featuresForModule("finance"),
    coa: true,
    proves:
      "New vertical FINANCE: category wiring + finance-only matrix with zero POS/inventory rows",
  },
];

const dateOnly = (d: Date) => new Date(d.toISOString().slice(0, 10));
const daysFromNow = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d;
};

/**
 * Business data for `demo-clinic`.
 *
 * The matrix above proves which features the tenant sees; this makes the tenant
 * worth opening: a service catalogue a clinic would actually bill, a dispensary
 * with stock on hand, patient records, a day of appointments and three completed
 * sales so the dashboards and reports read as a business rather than an empty
 * table.
 *
 * Creates once, then leaves the rows alone — someone clicking through the demo
 * must not have their booking or sale wiped by the next run of this seeder. (The
 * module/feature rows are still re-materialised every run: those are the spec
 * §10 matrix, the business data is not.)
 */
async function seedClinicSamples({
  tenantId,
  ownerId,
  hash,
}: {
  tenantId: string;
  ownerId: string;
  hash: string;
}) {
  const existing = await prisma.service.count({ where: { tenantId } });
  if (existing > 0) {
    console.log("  · demo-clinic business data already present — left untouched");
    const refs = await loadClinicRefs(tenantId);
    if (refs) {
      await seedClinicAppointments({ tenantId, ...refs });
      await seedClinicHistory({ tenantId, ...refs });
    }
    return;
  }

  const location = await prisma.location.create({
    data: { name: "Main Clinic", address: "Nyali Road, Mombasa", tenantId },
  });
  const register = await prisma.register.create({
    data: { name: "Reception", locationId: location.id },
  });

  const [svcUnit, tabUnit, btlUnit, pcUnit] = await Promise.all([
    prisma.unitOfMeasure.create({ data: { name: "Service", abbreviation: "svc", tenantId } }),
    prisma.unitOfMeasure.create({ data: { name: "Tablet", abbreviation: "tab", tenantId } }),
    prisma.unitOfMeasure.create({ data: { name: "Bottle", abbreviation: "btl", tenantId } }),
    prisma.unitOfMeasure.create({ data: { name: "Piece", abbreviation: "pc", tenantId } }),
  ]);

  const [consultCat, labCat, pharmacyCat, procedureCat] = await Promise.all([
    prisma.category.create({ data: { name: "Consultations", color: "#0ea5e9", tenantId } }),
    prisma.category.create({ data: { name: "Laboratory", color: "#8b5cf6", tenantId } }),
    prisma.category.create({ data: { name: "Pharmacy", color: "#10b981", tenantId } }),
    prisma.category.create({ data: { name: "Procedures", color: "#f59e0b", tenantId } }),
  ]);

  // A clinic bills time and procedures, not just goods — that is what the
  // service catalogue (and the `service-catalog` POS screen) is for.
  const serviceDefs = [
    { name: "General Consultation", description: "GP review, vitals and prescription", price: 500, duration: 15, categoryId: consultCat.id },
    { name: "Paediatric Consultation", description: "Under-12 review with growth chart", price: 700, duration: 20, categoryId: consultCat.id },
    { name: "Antenatal Visit", description: "Routine ANC check and supplements", price: 800, duration: 20, categoryId: consultCat.id },
    { name: "Follow-up Visit", description: "Review within 14 days of treatment", price: 300, duration: 10, categoryId: consultCat.id },
    { name: "Full Haemogram (FBC)", description: "Complete blood count, same-day result", price: 1200, duration: 30, categoryId: labCat.id },
    { name: "Malaria Rapid Test", description: "mRDT antigen screen", price: 400, duration: 15, categoryId: labCat.id },
    { name: "Urinalysis", description: "Dipstick plus microscopy", price: 350, duration: 15, categoryId: labCat.id },
    { name: "Wound Dressing", description: "Clean and re-dress, consumables included", price: 600, duration: 20, categoryId: procedureCat.id },
    { name: "Family Planning Implant", description: "Insertion with counselling", price: 2500, duration: 30, categoryId: procedureCat.id },
  ];
  const services = [];
  for (const s of serviceDefs) {
    services.push(await prisma.service.create({ data: { ...s, tenantId } }));
  }

  const productDefs = [
    { name: "Amoxicillin 500mg", sku: "CL-PH-001", price: 200, cost: 120, unit: tabUnit, qty: 180 },
    { name: "Paracetamol 500mg", sku: "CL-PH-002", price: 100, cost: 50, unit: tabUnit, qty: 420 },
    { name: "ORS Sachet", sku: "CL-PH-003", price: 60, cost: 30, unit: pcUnit, qty: 150 },
    { name: "Metformin 500mg", sku: "CL-PH-004", price: 250, cost: 150, unit: tabUnit, qty: 240 },
    { name: "Amlodipine 5mg", sku: "CL-PH-005", price: 300, cost: 180, unit: tabUnit, qty: 200 },
    { name: "Salbutamol Inhaler", sku: "CL-PH-006", price: 850, cost: 600, unit: btlUnit, qty: 24 },
    { name: "Cotton Wool 500g", sku: "CL-PH-007", price: 180, cost: 100, unit: pcUnit, qty: 40 },
    { name: "Surgical Gloves (Pair)", sku: "CL-PH-008", price: 50, cost: 25, unit: pcUnit, qty: 300 },
  ];
  const products: { id: string; name: string; price: number }[] = [];
  for (const p of productDefs) {
    const product = await prisma.product.create({
      data: {
        name: p.name,
        sku: p.sku,
        price: p.price,
        cost: p.cost,
        baseUnitId: p.unit.id,
        categoryId: pharmacyCat.id,
        tenantId,
        lowStockAlert: 20,
      },
    });
    products.push(product);
    await prisma.stock.create({
      data: { quantity: p.qty, productId: product.id, locationId: location.id },
    });
  }

  const doctor = await prisma.user.upsert({
    where: { email: "doctor+demo-clinic@lipapoint.co.ke" },
    update: { tenantId },
    create: {
      email: "doctor+demo-clinic@lipapoint.co.ke",
      name: "Dr. Aisha Mohamed",
      phone: "+254 722 100 200",
      password: hash,
      role: "MANAGER",
      tenantId,
    },
  });
  const receptionist = await prisma.user.upsert({
    where: { email: "reception+demo-clinic@lipapoint.co.ke" },
    update: { tenantId },
    create: {
      email: "reception+demo-clinic@lipapoint.co.ke",
      name: "Halima Yusuf",
      phone: "+254 733 210 300",
      password: hash,
      role: "CASHIER",
      tenantId,
    },
  });

  // Patients are customer records — the same ledger a pharmacy sells against.
  const patientDefs = [
    { name: "Amina Hassan", phone: "+254 722 100 201", notes: "Hypertension — monthly review" },
    { name: "Joseph Kiplagat", phone: "+254 733 210 301", notes: "Diabetic, on metformin" },
    { name: "Mary Achieng", phone: "+254 711 320 401", notes: "ANC patient, 28 weeks" },
    { name: "Said Abdalla", phone: "+254 745 430 501", notes: "Asthmatic — inhaler repeat" },
    { name: "Grace Wanjiku", phone: "+254 728 540 601", notes: null },
  ];
  const patients = [];
  for (const c of patientDefs) {
    patients.push(await prisma.customer.create({ data: { ...c, tenantId } }));
  }

  const appointmentDefs = [
    { day: 0, start: "09:00", end: "09:15", status: "COMPLETED" as const, clientName: "Amina Hassan", clientPhone: "+254 722 100 201", serviceIdx: 0, notes: "BP 138/88, continue meds" },
    { day: 0, start: "10:00", end: "10:30", status: "COMPLETED" as const, clientName: "Mary Achieng", clientPhone: "+254 711 320 401", serviceIdx: 2, notes: "ANC — haematinics issued" },
    { day: 0, start: "11:30", end: "11:45", status: "IN_PROGRESS" as const, clientName: "Joseph Kiplagat", clientPhone: "+254 733 210 301", serviceIdx: 3, notes: "Fasting sugar review" },
    { day: 1, start: "09:15", end: "09:30", status: "CONFIRMED" as const, clientName: "Said Abdalla", clientPhone: "+254 745 430 501", serviceIdx: 0, notes: "Inhaler technique check" },
    { day: 1, start: "14:00", end: "14:20", status: "SCHEDULED" as const, clientName: "Grace Wanjiku", clientPhone: "+254 728 540 601", serviceIdx: 1, notes: "First paediatric visit" },
    { day: 2, start: "12:00", end: "12:20", status: "CANCELLED" as const, clientName: "Peter Otieno", clientPhone: "+254 700 660 701", serviceIdx: 7, notes: "Rescheduling next week" },
    { day: -1, start: "15:00", end: "15:15", status: "NO_SHOW" as const, clientName: "Fatuma Ali", clientPhone: "+254 701 770 801", serviceIdx: 5, notes: "Did not attend" },
  ];
  for (const a of appointmentDefs) {
    await prisma.appointment.create({
      data: {
        date: dateOnly(daysFromNow(a.day)),
        startTime: a.start,
        endTime: a.end,
        status: a.status,
        clientName: a.clientName,
        clientPhone: a.clientPhone,
        notes: a.notes,
        serviceId: services[a.serviceIdx].id,
        staffId: doctor.id,
        tenantId,
      },
    });
  }

  await seedClinicAppointments({
    tenantId,
    services,
    doctorId: doctor.id,
    patients,
  });
  await seedClinicHistory({
    tenantId,
    locationId: location.id,
    registerId: register.id,
    cashierId: receptionist.id,
    products,
    patients,
  });

  const appointmentCount = await prisma.appointment.count({ where: { tenantId } });
  console.log(
    `  ✓ demo-clinic — ${services.length} services, ${products.length} dispensary items, ${patients.length} patients, ${appointmentCount} appointments (owner ${ownerId.slice(0, 6)}…)`
  );
}

/** The refs `seedClinicHistory` needs, read back when the catalogue already
 * exists (a re-run, or a clinic seeded before the history step existed). */
async function loadClinicRefs(tenantId: string) {
  const [location, products, patients, cashier, services, doctor] = await Promise.all([
    prisma.location.findFirst({ where: { tenantId }, select: { id: true } }),
    prisma.product.findMany({ where: { tenantId }, select: { id: true, name: true, price: true } }),
    prisma.customer.findMany({ where: { tenantId }, select: { id: true, name: true, phone: true } }),
    prisma.user.findUnique({
      where: { email: "reception+demo-clinic@lipapoint.co.ke" },
      select: { id: true },
    }),
    prisma.service.findMany({
      where: { tenantId },
      select: { id: true, name: true, duration: true },
      orderBy: { name: "asc" },
    }),
    prisma.user.findUnique({
      where: { email: "doctor+demo-clinic@lipapoint.co.ke" },
      select: { id: true },
    }),
  ]);
  if (!location || !cashier || !doctor || products.length === 0 || patients.length === 0) return null;
  if (services.length === 0) return null;
  const register = await prisma.register.findFirst({
    where: { locationId: location.id },
    select: { id: true },
  });
  return {
    locationId: location.id,
    registerId: register?.id ?? null,
    cashierId: cashier.id,
    products,
    patients,
    services,
    doctorId: doctor.id,
  };
}

/**
 * Six weeks of clinic appointments behind the seven hand-written ones.
 *
 * Same reason as the sales history: an appointment book that starts today
 * cannot show a no-show rate, a busiest-hour pattern or a returning patient,
 * and the demo is meant to look like a clinic that has been running.
 *
 * Deterministic and keyed by date+start+patient, so it is additive: a re-run
 * fills in only what is missing and never touches a booking a prospect made
 * while clicking around.
 */
async function seedClinicAppointments({
  tenantId,
  services,
  doctorId,
  patients,
}: {
  tenantId: string;
  services: { id: string; name: string; duration: number }[];
  doctorId: string;
  patients: { id: string; name: string; phone: string | null }[];
}) {
  // mulberry32 again (see seedClinicHistory): 32-bit safe, deterministic.
  let rng = 20261203;
  const rand = (n: number) => {
    rng = (rng + 0x6d2b79f5) | 0;
    let t = Math.imul(rng ^ (rng >>> 15), 1 | rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) % n;
  };
  // Past bookings have resolved: mostly seen, a few no-shows and cancellations.
  const outcomes = ["COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED", "COMPLETED", "NO_SHOW", "CANCELLED"] as const;

  const planned: {
    key: string;
    date: Date;
    startTime: string;
    endTime: string;
    status: (typeof outcomes)[number];
    clientName: string;
    clientPhone: string | null;
    notes: string | null;
    serviceId: string;
  }[] = [];

  for (let day = -41; day <= -1; day++) {
    const weekday = daysFromNow(day).getDay();
    // Closed on Sunday; a normal clinic day is 3–6 patients.
    const visits = weekday === 0 ? 0 : 3 + rand(4);
    // Walk the consulting day forward instead of drawing random slots, so two
    // patients never claim the same hour.
    let minutes = 8 * 60 + rand(30);
    for (let n = 0; n < visits; n++) {
      const service = services[rand(services.length)];
      const patient = patients[rand(patients.length)];
      const startTime = `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
      const end = minutes + service.duration;
      const endTime = `${String(Math.floor(end / 60)).padStart(2, "0")}:${String(end % 60).padStart(2, "0")}`;
      planned.push({
        key: `${daysFromNow(day).toISOString().slice(0, 10)}|${startTime}|${patient.name}`,
        date: dateOnly(daysFromNow(day)),
        startTime,
        endTime,
        status: outcomes[rand(outcomes.length)],
        clientName: patient.name,
        clientPhone: patient.phone,
        notes: service.name,
        serviceId: service.id,
      });
      minutes = end + 10 + rand(40);
      if (minutes > 16 * 60 + 30) break;
    }
  }

  const existing = await prisma.appointment.findMany({
    where: { tenantId, date: { lt: dateOnly(daysFromNow(0)) } },
    select: { date: true, startTime: true, clientName: true },
  });
  const seen = new Set(
    existing.map((a) => `${a.date.toISOString().slice(0, 10)}|${a.startTime}|${a.clientName}`)
  );
  const missing = planned.filter((a) => !seen.has(a.key));
  if (missing.length === 0) {
    console.log(`  · demo-clinic appointment book already complete — ${seen.size} past visits left as they are`);
    return;
  }

  await prisma.appointment.createMany({
    data: missing.map((a) => ({
      date: a.date,
      startTime: a.startTime,
      endTime: a.endTime,
      status: a.status,
      clientName: a.clientName,
      clientPhone: a.clientPhone,
      notes: a.notes,
      serviceId: a.serviceId,
      staffId: doctorId,
      tenantId,
    })),
  });

  console.log(
    `  ✓ demo-clinic — ${missing.length} past appointments backfilled (${planned.length} over 6 weeks)`
  );
}

/**
 * Six weeks of dispensary sales.
 *
 * Three days of trade makes every report look broken — a trend chart with two
 * points, "vs last week" against nothing — so the history is generated across a
 * full period instead. The tenant's taxRate is 0 (see DEMOS), so each total is
 * just the sum of its lines.
 *
 * Deterministic and keyed by orderNo, so it is additive: a re-run fills in the
 * sales it is missing, a prospect's own test sale is never touched, and nothing
 * is duplicated.
 */
async function seedClinicHistory({
  tenantId,
  locationId,
  registerId,
  cashierId,
  products,
  patients,
}: {
  tenantId: string;
  locationId: string;
  registerId: string | null;
  cashierId: string;
  products: { id: string; price: number }[];
  patients: { id: string; name: string; phone: string | null }[];
}) {
  // mulberry32: 32-bit safe (a plain LCG loses precision past 2^53 here).
  let rng = 20261202;
  const rand = (n: number) => {
    rng = (rng + 0x6d2b79f5) | 0;
    let t = Math.imul(rng ^ (rng >>> 15), 1 | rng);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (((t ^ (t >>> 14)) >>> 0) % n);
  };
  const saleMethods = ["MPESA_MANUAL", "CASH", "MPESA_STK", "CASH", "CARD", "MPESA_STK"] as const;

  // Plan the whole history in memory first: the seeded DB is remote, and a
  // round trip per order turns six weeks of trade into a ten-minute seed.
  const planned: {
    orderNo: string;
    subtotal: number;
    method: (typeof saleMethods)[number];
    customer: { id: string; name: string; phone: string | null };
    createdAt: Date;
    items: { productId: string; quantity: number; baseQuantity: number; unitPrice: number; total: number }[];
  }[] = [];

  let seq = 0;
  for (let day = -41; day <= 0; day++) {
    const weekday = daysFromNow(day).getDay();
    // Closed-ish on Sunday, a steady trickle the rest of the week.
    const salesToday = weekday === 0 ? 1 + rand(2) : 3 + rand(4);
    for (let n = 0; n < salesToday; n++) {
      seq++;

      // Distinct products without a rejection loop: shuffle the index pool.
      const pool = products.map((_, i) => i);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = rand(i + 1);
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      const items = pool.slice(0, 1 + rand(3)).map((idx) => {
        const product = products[idx];
        const qty = 1 + rand(3);
        return {
          productId: product.id,
          quantity: qty,
          baseQuantity: qty,
          unitPrice: product.price,
          total: product.price * qty,
        };
      });

      // Spread the day's sales over consulting hours (08:00–17:00).
      const createdAt = daysFromNow(day);
      createdAt.setHours(8 + rand(10), rand(60), 0, 0);

      planned.push({
        orderNo: `DEMO-CLN-${String(seq).padStart(4, "0")}`,
        subtotal: items.reduce((sum, it) => sum + it.total, 0),
        method: saleMethods[rand(saleMethods.length)],
        customer: patients[rand(patients.length)],
        createdAt,
        items,
      });
    }
  }

  const existing = new Set(
    (
      await prisma.order.findMany({
        where: { tenantId, orderNo: { startsWith: "DEMO-CLN-" } },
        select: { orderNo: true },
      })
    ).map((o) => o.orderNo)
  );
  const missing = planned.filter((sale) => !existing.has(sale.orderNo));
  if (missing.length === 0) {
    console.log(`  · demo-clinic sales history already complete — ${existing.size} sales left as they are`);
    return;
  }

  await prisma.order.createMany({
    data: missing.map((sale) => ({
      orderNo: sale.orderNo,
      status: "COMPLETED" as const,
      subtotal: sale.subtotal,
      taxAmount: 0,
      discount: 0,
      total: sale.subtotal,
      paymentMethod: sale.method,
      paymentStatus: "COMPLETED" as const,
      customerId: sale.customer.id,
      customerName: sale.customer.name,
      customerPhone: sale.customer.phone,
      tenantId,
      locationId,
      registerId,
      userId: cashierId,
      createdAt: sale.createdAt,
    })),
  });

  const orderIds = new Map(
    (
      await prisma.order.findMany({
        where: { orderNo: { in: missing.map((s) => s.orderNo) } },
        select: { id: true, orderNo: true },
      })
    ).map((o) => [o.orderNo, o.id])
  );

  await prisma.orderItem.createMany({
    data: missing.flatMap((sale) =>
      sale.items.map((item) => ({ ...item, orderId: orderIds.get(sale.orderNo)! }))
    ),
  });

  await prisma.transaction.createMany({
    data: missing
      .filter((sale) => orderIds.has(sale.orderNo))
      .map((sale) => ({
        type: "SALE",
        amount: sale.subtotal,
        method: sale.method,
        status: "COMPLETED" as const,
        reference: `TXN-${sale.orderNo}`,
        description: `Sale ${sale.orderNo}`,
        tenantId,
        orderId: orderIds.get(sale.orderNo)!,
        userId: cashierId,
        createdAt: sale.createdAt,
      })),
  });

  console.log(
    `  ✓ demo-clinic — ${missing.length} sales backfilled (${planned.length} over 6 weeks for the reports)`
  );
}

let failures = 0;
function assertOk(ok: boolean, label: string, detail = "") {
  if (ok) {
    console.log(`  ✓ ${label}`);
  } else {
    failures++;
    console.error(`  ✗ ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

async function main() {
  // `npx tsx prisma/seed.demo-tenants.ts demo-clinic` seeds just that tenant;
  // with no arguments it seeds (and asserts) the whole matrix.
  const only = process.argv.slice(2).filter((arg) => !arg.startsWith("-"));
  const scoped = only.length > 0;
  const selected = scoped ? DEMOS.filter((demo) => only.includes(demo.slug)) : DEMOS;
  const unknown = only.filter((slug) => !DEMOS.some((demo) => demo.slug === slug));
  if (unknown.length) {
    console.error(`Unknown demo slug(s): ${unknown.join(", ")}\nKnown: ${DEMOS.map((d) => d.slug).join(", ")}`);
    process.exit(1);
  }

  console.log(
    scoped
      ? `🎯 Seeding ${selected.map((d) => d.slug).join(", ")}...\n`
      : "🎯 Seeding spec §10 demo tenants (feature-granularity matrix)...\n"
  );
  const hash = await bcrypt.hash("password123", 10);
  const now = new Date();

  for (const demo of selected) {
    const tenant = await prisma.tenant.upsert({
      where: { slug: demo.slug },
      update: {
        name: demo.name,
        type: demo.type,
        tier: demo.tier,
        isActive: true,
        ...(demo.taxRate !== undefined && { taxRate: demo.taxRate }),
      },
      create: {
        name: demo.name,
        slug: demo.slug,
        type: demo.type,
        tier: demo.tier,
        email: `owner+${demo.slug}@lipapoint.co.ke`,
        currency: "KES",
        receiptHeader: demo.name.toUpperCase(),
        ...(demo.taxRate !== undefined && { taxRate: demo.taxRate }),
      },
    });

    const owner = await prisma.user.upsert({
      where: { email: `owner+${demo.slug}@lipapoint.co.ke` },
      update: { tenantId: tenant.id, role: "OWNER", isActive: true },
      create: {
        email: `owner+${demo.slug}@lipapoint.co.ke`,
        name: `${demo.name} Owner`,
        password: hash,
        role: "OWNER",
        tenantId: tenant.id,
      },
    });

    // Canonical re-materialisation: this tenant's rows are owned by this file.
    await prisma.tenantModule.deleteMany({ where: { tenantId: tenant.id } });
    await prisma.tenantFeature.deleteMany({ where: { tenantId: tenant.id } });

    await prisma.tenantModule.createMany({
      data: MODULE_KEYS.map((moduleKey) => ({
        tenantId: tenant.id,
        moduleKey,
        enabled: demo.modules.includes(moduleKey),
        planTier: demo.tier,
        source: "tier",
        enabledAt: demo.modules.includes(moduleKey) ? now : null,
      })),
    });

    const enabledSet = new Set<string>(expectedSetFor(demo.expected));
    await prisma.tenantFeature.createMany({
      data: FEATURE_KEYS.map((featureKey) => {
        const def = FEATURE_REGISTRY[featureKey];
        const enabled = enabledSet.has(featureKey);
        return {
          tenantId: tenant.id,
          moduleKey: def.moduleKey,
          featureKey,
          enabled,
          // Core floors track their module; every billable row is written as
          // "manual" so a later tier re-sync can't reshape the matrix.
          source: def.core ? "core" : "manual",
          planTier: demo.tier,
          enabledAt: enabled ? now : null,
        };
      }),
    });

    if (demo.coa) await seedChartOfAccounts(tenant.id);
    await ensureReportCatalog(tenant.id);
    if (demo.slug === "demo-clinic") {
      await seedClinicSamples({ tenantId: tenant.id, ownerId: owner.id, hash });
    }

    console.log(
      `  ✓ ${demo.slug} — ${demo.modules.length} modules, ${demo.expected.length} features enabled`
    );
  }

  console.log("\n🔍 Asserting each tenant resolves to its exact feature set...\n");

  for (const demo of selected) {
    const tenant = await prisma.tenant.findUnique({ where: { slug: demo.slug } });
    if (!tenant) {
      assertOk(false, `${demo.slug}: tenant exists`);
      continue;
    }

    const effective = await getEffectiveEnabledFeatures(tenant.id);
    const expected = new Set<string>(expectedSetFor(demo.expected));
    const missing = [...expected].filter((k) => !effective.has(k as FeatureKey));
    const extra = [...effective].filter((k) => !expected.has(k));

    assertOk(
      missing.length === 0 && extra.length === 0,
      `${demo.slug} → exactly ${demo.expected.length} features`,
      `missing=[${missing.join(",")}] extra=[${extra.join(",")}]`
    );

    // module rows must agree with the matrix (enabled set == demo.modules)
    const moduleRows = await prisma.tenantModule.findMany({
      where: { tenantId: tenant.id, enabled: true },
      select: { moduleKey: true },
    });
    const enabledModules = moduleRows.map((m) => m.moduleKey).sort();
    const wantModules = [...demo.modules].sort();
    assertOk(
      JSON.stringify(enabledModules) === JSON.stringify(wantModules),
      `${demo.slug} → modules [${wantModules.join(",")}]`,
      `got [${enabledModules.join(",")}]`
    );
  }

  // The claims below compare tenants against each other ("zero POS rows" means
  // none of the matrix's POS tenants), so they only run on a full-matrix seed.
  if (scoped) {
    console.log(
      failures === 0
        ? "\nScoped seed passed — sign in as owner+<slug>@lipapoint.co.ke / password123.\n"
        : `\n${failures} assertion(s) FAILED.\n`
    );
    process.exit(failures === 0 ? 0 : 1);
  }

  // ---- §10's specific claims, stated one by one ----
  console.log("\n📋 Spec §10 claims:\n");
  const bySlug = async (slug: string) => {
    const t = await prisma.tenant.findUnique({ where: { slug } });
    return t ? getEffectiveEnabledFeatures(t.id) : new Set<FeatureKey>();
  };
  const clinicCheck = async () => {
    const t = await prisma.tenant.findUnique({ where: { slug: "demo-clinic" } });
    if (!t) {
      return {
        features: new Set<FeatureKey>(), services: 0, products: 0, patients: 0,
        sales: 0, saleDays: 0, transactions: 0, pastAppointments: 0,
      };
    }
    const [features, services, products, patients, orders, transactions, pastAppointments] = await Promise.all([
      getEffectiveEnabledFeatures(t.id),
      prisma.service.count({ where: { tenantId: t.id } }),
      prisma.product.count({ where: { tenantId: t.id } }),
      prisma.customer.count({ where: { tenantId: t.id } }),
      prisma.order.findMany({ where: { tenantId: t.id }, select: { createdAt: true } }),
      prisma.transaction.count({ where: { tenantId: t.id, type: "SALE" } }),
      prisma.appointment.count({ where: { tenantId: t.id, date: { lt: dateOnly(daysFromNow(0)) } } }),
    ]);
    const saleDays = new Set(orders.map((o) => o.createdAt.toISOString().slice(0, 10))).size;
    return { features, services, products, patients, sales: orders.length, saleDays, transactions, pastAppointments };
  };

  // `offline-mode` is global (see GLOBAL_FEATURES): it is filed under the pos
  // module but every tenant resolves it, so the module claims below skip it.
  const moduleScoped = (keys: Iterable<FeatureKey>) =>
    [...keys].filter((k) => !GLOBAL_FEATURES.includes(k));

  const financeHr = await bySlug("demo-finance-hr");
  assertOk(
    !moduleScoped(financeHr).some((k) => ["pos", "inventory", "assets"].includes(FEATURE_REGISTRY[k].moduleKey)),
    "demo-finance-hr has zero pos/inventory/assets feature rows"
  );
  assertOk(
    financeHr.has("payroll") && financeHr.has("leave-management") && !financeHr.has("attendance") && !financeHr.has("ats-recruitment"),
    "demo-finance-hr runs Payroll WITHOUT Attendance or ATS"
  );

  const assetsOnly = await bySlug("demo-assets-only");
  assertOk(
    !assetsOnly.has("general-ledger"),
    "demo-assets-only has no general-ledger → depreciation/disposal degrade to no-GL posting"
  );

  const payrollOnly = await bySlug("demo-payroll-only");
  assertOk(
    payrollOnly.has("payroll") &&
      !payrollOnly.has("attendance") &&
      !payrollOnly.has("leave-management") &&
      !payrollOnly.has("loans-advances") &&
      !payrollOnly.has("ats-recruitment"),
    "demo-payroll-only: payroll feature only (no attendance/leave/loans/ATS)"
  );

  const financeFirm = await bySlug("demo-finance-firm");
  assertOk(
    TENANT_TYPE_TO_CATEGORY["FINANCE"] === "FINANCE",
    "TENANT_TYPE=FINANCE maps to the FINANCE pricing category"
  );
  assertOk(
    !moduleScoped(financeFirm).some((k) => ["pos", "inventory"].includes(FEATURE_REGISTRY[k].moduleKey)),
    "demo-finance-firm (FINANCE vertical) has zero pos/inventory feature rows"
  );

  const clinic = await clinicCheck();
  assertOk(
    TENANT_TYPE_TO_CATEGORY["HEALTHCARE"] === "HEALTHCARE_PHARMACY",
    "TENANT_TYPE=HEALTHCARE maps to the HEALTHCARE_PHARMACY pricing category"
  );
  assertOk(
    clinic.features.has("core-till") &&
      clinic.features.has("appointments") &&
      clinic.features.has("service-catalog") &&
      clinic.features.has("queue-management") &&
      !clinic.features.has("kitchen-display"),
    "demo-clinic books appointments, bills services and runs a queue — but never kitchen keys"
  );
  assertOk(
    clinic.services >= 9 && clinic.products >= 8 && clinic.patients >= 5,
    "demo-clinic has a service catalogue, dispensary stock and patients",
    `services=${clinic.services} products=${clinic.products} patients=${clinic.patients}`
  );
  // A demo whose reports have two days of data reads as broken, so the six-week
  // trade history is an asserted property, not just seed decoration.
  assertOk(
    clinic.saleDays >= 30 && clinic.transactions >= clinic.sales,
    "demo-clinic has weeks of sales history for its reports",
    `sales=${clinic.sales} across ${clinic.saleDays} days, transactions=${clinic.transactions}`
  );
  // The appointment book needs a past too, otherwise the day view opens empty
  // and "no-show rate" has no sample to mean anything.
  assertOk(
    clinic.pastAppointments >= 30,
    "demo-clinic has weeks of past appointments behind today's schedule",
    `past appointments=${clinic.pastAppointments}`
  );

  const unified = await bySlug("demo-unified");
  const allCores = FEATURE_KEYS.filter((k) => FEATURE_REGISTRY[k].core);
  assertOk(
    allCores.every((k) => unified.has(k)),
    "demo-unified has every core feature enabled"
  );

  const retail = await bySlug("demo-pos-retail");
  assertOk(!retail.has("kitchen-display") && !retail.has("appointments"), "demo-pos-retail sees neither Kitchen Display nor Appointments");
  const restaurant = await bySlug("demo-pos-restaurant");
  assertOk(restaurant.has("kitchen-display") && !restaurant.has("appointments"), "demo-pos-restaurant sees Kitchen Display, not Appointments");
  const barber = await bySlug("demo-pos-barbershop");
  assertOk(barber.has("appointments") && !barber.has("kitchen-display"), "demo-pos-barbershop sees Appointments, not Kitchen Display");

  console.log(
    failures === 0
      ? "\nAll §10 demo-tenant assertions passed — sign in as owner+<slug>@lipapoint.co.ke / password123.\n"
      : `\n${failures} assertion(s) FAILED.\n`
  );
  process.exit(failures === 0 ? 0 : 1);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());