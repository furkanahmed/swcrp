import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { dashboardForRole, roles } from "@/lib/auth-permissions";

const protectedPaths = [
  ["/dashboard", "customer"],
  ["/operator", "operator"],
  ["/admin", "admin"],
];

function isPathWithin(pathname, prefix) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function isKnownRole(role) {
  return typeof role === "string" && Object.prototype.hasOwnProperty.call(roles, role);
}

export async function proxy(request) {
  const { pathname } = request.nextUrl;
  const requiredRole = protectedPaths.find(([prefix]) =>
    isPathWithin(pathname, prefix)
  )?.[1];
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const session = await auth.api.getSession({ headers: request.headers });

  if (isAuthPage && session && isKnownRole(session.user.role)) {
    return NextResponse.redirect(
      new URL(dashboardForRole(session.user.role), request.url)
    );
  }

  if (!requiredRole) {
    return NextResponse.next();
  }

  if (!session) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (!isKnownRole(session.user.role)) {
    return NextResponse.redirect(new URL("/access-denied", request.url));
  }

  if (session.user.role !== requiredRole) {
    return NextResponse.redirect(
      new URL(dashboardForRole(session.user.role), request.url)
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/operator/:path*",
    "/admin/:path*",
    "/login",
    "/register",
  ],
};
