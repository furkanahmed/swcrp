"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import SiteLogo from "@/components/layout/SiteLogo";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole, profileForRole } from "@/lib/auth-permissions";
import { siteConfig } from "@/lib/siteConfig";

const ROLE_LABELS: Record<string, string> = {
  customer: "Customer",
  operator: "Operator",
  admin: "Admin",
};

function roleLabel(role?: string | null) {
  return (role && ROLE_LABELS[role]) || "Customer";
}

function initialsFor(name?: string | null) {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function UserAvatar({
  name,
  image,
}: {
  name?: string | null;
  image?: string | null;
}) {
  return (
    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-xs font-semibold text-primary-content">
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt=""
          className="h-full w-full object-cover"
          referrerPolicy="no-referrer"
        />
      ) : (
        initialsFor(name)
      )}
    </span>
  );
}

function ChevronIcon({ open }: { open: boolean }) {
  return (
    <svg
      className={`h-4 w-4 shrink-0 transition-transform duration-150 ${open ? "rotate-180" : ""}`}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg
      className="h-5 w-5"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {open ? (
        <>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </>
      ) : (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </>
      )}
    </svg>
  );
}

function AccountSkeleton() {
  return (
    <div
      className="flex items-center gap-3"
      role="status"
      aria-label="Loading account"
      aria-busy="true"
    >
      <span className="skeleton h-9 w-24" />
      <span className="skeleton h-10 w-32 rounded-full" />
    </div>
  );
}

export default function SiteNavbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const mobileMenuId = useId();
  const profileMenuId = useId();
  const headerRef = useRef<HTMLElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const mobileButtonRef = useRef<HTMLButtonElement>(null);

  const user = session?.user;
  const role = user?.role;

  useEffect(() => {
    if (!profileOpen && !mobileOpen) return;

    function handlePointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (profileOpen && !profileRef.current?.contains(target)) {
        setProfileOpen(false);
      }
      if (mobileOpen && !headerRef.current?.contains(target)) {
        setMobileOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (profileOpen) {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }
      if (mobileOpen) {
        setMobileOpen(false);
        mobileButtonRef.current?.focus();
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen, mobileOpen]);

  function toggleProfile() {
    setLogoutError("");
    setProfileOpen((open) => !open);
    setMobileOpen(false);
  }

  function toggleMobile() {
    setLogoutError("");
    setMobileOpen((open) => !open);
    setProfileOpen(false);
  }

  function closeMenus() {
    setMobileOpen(false);
    setProfileOpen(false);
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLogoutError("");
    setLoggingOut(true);

    try {
      const result = await authClient.signOut();
      if (result.error) {
        setLogoutError(
          result.error.message ?? "Could not log out. Please try again."
        );
        return;
      }
      closeMenus();
      router.push("/");
      router.refresh();
    } catch {
      setLogoutError("Could not log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  const desktopLinkBase =
    "rounded-lg px-3 py-2 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface";
  const mobileLinkBase =
    "flex items-center rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 border-b border-outline-variant bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/90"
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <SiteLogo onClick={closeMenus} />

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-1 lg:flex"
        >
          {siteConfig.navItems.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                aria-current={active ? "page" : undefined}
                className={`${desktopLinkBase} ${
                  active
                    ? "bg-secondary-container/60 text-primary"
                    : "text-on-surface-variant hover:bg-base-200 hover:text-primary"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          {isPending ? (
            <AccountSkeleton />
          ) : session && user ? (
            <>
              <Link
                href={dashboardForRole(role)}
                prefetch={false}
                className="btn btn-primary btn-sm h-10 px-4"
              >
                Dashboard
              </Link>

              <div className="relative" ref={profileRef}>
                <button
                  ref={profileButtonRef}
                  type="button"
                  onClick={toggleProfile}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                  aria-controls={profileMenuId}
                  className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-base-100 py-1 pl-1 pr-3 text-left transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
                >
                  <UserAvatar name={user.name} image={user.image} />
                  <span className="min-w-0">
                    <span className="block max-w-32 truncate text-sm font-semibold leading-5 text-base-content">
                      {user.name}
                    </span>
                    <span className="block text-xs leading-4 text-on-surface-variant">
                      {roleLabel(role)}
                    </span>
                  </span>
                  <ChevronIcon open={profileOpen} />
                </button>

                {profileOpen && (
                  <div
                    id={profileMenuId}
                    role="menu"
                    aria-label="Account menu"
                    className="absolute right-0 top-full z-50 mt-2 w-64 rounded-xl border border-outline-variant bg-base-100 p-2 shadow-lg"
                  >
                    <div className="rounded-lg px-3 py-2">
                      <p className="truncate text-sm font-semibold text-base-content">
                        {user.name}
                      </p>
                      <p className="truncate text-xs text-on-surface-variant">
                        {user.email}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-primary">
                        {roleLabel(role)}
                      </p>
                    </div>
                    <div className="my-1 border-t border-outline-variant" />
                    <Link
                      href={profileForRole(role)}
                      role="menuitem"
                      prefetch={false}
                      onClick={closeMenus}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-base-content transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      Profile
                    </Link>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      disabled={loggingOut}
                      className="mt-0.5 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-semibold text-error transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {loggingOut ? "Logging out..." : "Logout"}
                    </button>
                    {logoutError && (
                      <p role="alert" className="px-3 pb-1 pt-2 text-xs text-error">
                        {logoutError}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link
                href="/login"
                prefetch={false}
                className="btn btn-outline btn-sm h-10 border-outline-variant bg-base-100 px-5 text-primary hover:bg-base-200"
              >
                Login
              </Link>
              <Link
                href="/register"
                prefetch={false}
                className="btn btn-primary btn-sm h-10 px-5"
              >
                Register
              </Link>
            </>
          )}
        </div>

        <button
          ref={mobileButtonRef}
          type="button"
          onClick={toggleMobile}
          aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileOpen}
          aria-controls={mobileMenuId}
          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-base-100 text-base-content transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface lg:hidden"
        >
          <MenuIcon open={mobileOpen} />
        </button>
      </div>

      {mobileOpen && (
        <div
          id={mobileMenuId}
          className="border-t border-outline-variant bg-surface-low px-4 pb-5 pt-3 sm:px-6 lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {siteConfig.navItems.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  prefetch={false}
                  onClick={closeMenus}
                  aria-current={active ? "page" : undefined}
                  className={`${mobileLinkBase} ${
                    active
                      ? "bg-secondary-container text-primary"
                      : "text-on-surface-variant hover:bg-base-200 hover:text-primary"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-outline-variant pt-4">
            {isPending ? (
              <div className="flex flex-col gap-2" role="status" aria-label="Loading account" aria-busy="true">
                <span className="skeleton h-10 w-full" />
                <span className="skeleton h-10 w-full" />
              </div>
            ) : session && user ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3 rounded-xl border border-outline-variant bg-base-100 p-3">
                  <UserAvatar name={user.name} image={user.image} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-base-content">
                      {user.name}
                    </p>
                    <p className="truncate text-xs text-on-surface-variant">
                      {user.email}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-primary">
                      {roleLabel(role)}
                    </p>
                  </div>
                </div>
                <Link
                  href={dashboardForRole(role)}
                  prefetch={false}
                  onClick={closeMenus}
                  className="btn btn-primary btn-block"
                >
                  Dashboard
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href={profileForRole(role)}
                    prefetch={false}
                    onClick={closeMenus}
                    className="btn btn-outline border-outline-variant bg-base-100 text-primary hover:bg-base-200"
                  >
                    Profile
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="btn btn-outline border-error text-error hover:bg-base-100"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </div>
                {logoutError && (
                  <p role="alert" className="text-sm text-error">
                    {logoutError}
                  </p>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  prefetch={false}
                  onClick={closeMenus}
                  className="btn btn-outline border-outline-variant bg-base-100 text-primary hover:bg-base-200"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  prefetch={false}
                  onClick={closeMenus}
                  className="btn btn-primary"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
