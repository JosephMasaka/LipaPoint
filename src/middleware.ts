import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "lipapoint-session";

const PUBLIC_PATHS = [
  "/",
  "/pricing",
  "/features",
  "/contact",
  "/demo-request",
  "/demo",
  // Anything public whose URL is a single segment MUST be listed here: every
  // one-segment path is otherwise read as a tenant slug and sent to /login,
  // which is invisible in local dev (no redirect there) and fatal for SEO in
  // production — crawlers only ever saw the login page. /about was missing.
  "/about",
  // Marketing industry pages: the first segment ("industries") would
  // otherwise pattern-match as a tenant slug and bounce logged-out
  // visitors to /login. Listing it here also covers /industries/*. Same
  // for the offline fallback and the auth utility pages — they must stay
  // reachable without a session.
  "/industries",
  "/offline",
  "/forgot-password",
  "/reset-password",
  "/login",
  "/register",
  "/onboard",
];

const ROUTE_PERMISSIONS: Record<string, string[]> = {
  admin: ["SUPER_ADMIN"],
  pos: ["OWNER", "ADMIN", "MANAGER", "CASHIER"],
  orders: ["OWNER", "ADMIN", "MANAGER", "CASHIER", "KITCHEN"],
  tabs: ["OWNER", "ADMIN", "MANAGER", "CASHIER"],
  inventory: ["OWNER", "ADMIN", "MANAGER", "STOCK_KEEPER"],
  analytics: ["OWNER", "ADMIN", "MANAGER"],
  users: ["OWNER", "ADMIN", "MANAGER"],
  settings: ["OWNER", "ADMIN"],
  locations: ["OWNER", "ADMIN"],
  expenses: ["OWNER", "ADMIN", "MANAGER", "STOCK_KEEPER"],
  customers: ["OWNER", "ADMIN", "MANAGER", "CASHIER"],
  discounts: ["OWNER", "ADMIN", "MANAGER"],
  kitchen: ["OWNER", "ADMIN", "MANAGER", "KITCHEN"],
  tables: ["OWNER", "ADMIN", "MANAGER", "CASHIER"],
  menu: ["OWNER", "ADMIN", "MANAGER"],
  "online-ordering": ["OWNER", "ADMIN", "MANAGER"],
  delivery: ["OWNER", "ADMIN", "MANAGER"],
  appointments: ["OWNER", "ADMIN", "MANAGER", "CASHIER"],
  services: ["OWNER", "ADMIN", "MANAGER"],
  queue: ["OWNER", "ADMIN", "MANAGER", "CASHIER"],
  scheduling: ["OWNER", "ADMIN", "MANAGER"],
};

function isPublicPath(pathname: string): boolean {
  if (PUBLIC_PATHS.includes(pathname)) return true;
  if (pathname.startsWith("/api")) return true;
  if (pathname.startsWith("/_next") || pathname.startsWith("/favicon") || pathname.includes(".")) return true;
  return false;
}

function isTenantPath(pathname: string): boolean {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length < 1) return false;
  const slug = segments[0];
  const slugPattern = /^[a-z0-9][a-z0-9-]*[a-z0-9]$|^[a-z0-9]$/;
  return slugPattern.test(slug) && !PUBLIC_PATHS.includes(`/${slug}`);
}

const AUTH_PAGES = ["/login", "/register"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (AUTH_PAGES.includes(pathname)) {
    const token = request.cookies.get(COOKIE_NAME)?.value;
    if (token) {
      try {
        const secret = new TextEncoder().encode(process.env.JWT_SECRET);
        const { payload } = await jwtVerify(token, secret);
        const role = payload.role as string;
        if (role === "SUPER_ADMIN") {
          return NextResponse.redirect(new URL("/admin", request.url));
        }
        if (role === "RESELLER") {
          return NextResponse.redirect(new URL("/reseller", request.url));
        }
        const slug = payload.tenantSlug as string;
        if (slug) {
          return NextResponse.redirect(new URL(`/${slug}/dashboard`, request.url));
        }
      } catch {
        // invalid token — let them through to login
      }
    }
    return NextResponse.next();
  }

  if (isPublicPath(pathname)) {
    return NextResponse.next();
  }

  // Admin panel routes - require SUPER_ADMIN role
  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET);
      const { payload } = await jwtVerify(token, secret);
      const userRole = (payload.role as string) || "";

      if (userRole !== "SUPER_ADMIN") {
        return NextResponse.redirect(new URL("/login", request.url));
      }

      return NextResponse.next();
    } catch {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // Reseller portal routes - require RESELLER role
  if (pathname.startsWith("/reseller")) {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET);
      const { payload } = await jwtVerify(token, secret);
      const userRole = (payload.role as string) || "";

      if (userRole !== "RESELLER") {
        return NextResponse.redirect(new URL("/login", request.url));
      }

      return NextResponse.next();
    } catch {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  if (isTenantPath(pathname)) {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }

    try {
      const secret = new TextEncoder().encode(process.env.JWT_SECRET);
      const { payload } = await jwtVerify(token, secret);

      const segments = pathname.split("/").filter(Boolean);
      const route = segments[1];

      // Demo tenants carry demoMode in the token: their staff roles must not
      // bounce a reviewer off Settings/Users/Locations/Analytics. Real tenants
      // never set it, so the allow-list stays in force for them.
      if (route && ROUTE_PERMISSIONS[route] && payload.demoMode !== true) {
        const userRole = (payload.role as string) || "CASHIER";
        const allowedRoles = ROUTE_PERMISSIONS[route];
        if (!allowedRoles.includes(userRole)) {
          const dashUrl = new URL(`/${segments[0]}/pos`, request.url);
          return NextResponse.redirect(dashUrl);
        }
      }

      return NextResponse.next();
    } catch {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};
