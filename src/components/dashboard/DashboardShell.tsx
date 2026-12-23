"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import SiteLogo from "@/components/layout/SiteLogo";
import UserAvatar from "@/components/layout/UserAvatar";
import NotificationBell from "@/components/notifications/NotificationBell";
import { authClient } from "@/lib/auth-client";
import {
  dashboardConfigForRole,
  isDashboardNavActive,
  type DashboardRole,
  type DashboardRoleConfig,
} from "@/lib/dashboardNav";

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface DashboardShellProps {
  role: DashboardRole;
  children: ReactNode;
}

interface SidebarUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
}

interface SidebarContentProps {
  config: DashboardRoleConfig;
  pathname: string;
  isPending: boolean;
  user?: SidebarUser | null;
  withCloseButton?: boolean;
  closeButtonRef?: RefObject<HTMLButtonElement | null>;
  onNavigate: () => void;
  onClose?: () => void;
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

function MenuIcon() {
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
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </svg>
  );
}

function CloseIcon() {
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
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

// One sidebar layout shared by the desktop rail and the mobile/tablet drawer.
function SidebarContent({
  config,
  pathname,
  isPending,
  user,
  withCloseButton = false,
  closeButtonRef,
  onNavigate,
  onClose,
}: SidebarContentProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-base-300 px-4">
        <SiteLogo size="sm" onClick={onNavigate} />
        {withCloseButton && (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="btn btn-ghost btn-sm btn-circle shrink-0"
          >
            <CloseIcon />
          </button>
        )}
      </div>

      <p className="shrink-0 px-5 pt-4 text-label-md uppercase tracking-wide text-primary">
        {config.label} dashboard
      </p>

      <nav
        aria-label={`${config.label} dashboard navigation`}
        className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
      >
        <ul className="flex flex-col gap-1">
          {config.navItems.map((item) => {
            const active = isDashboardNavActive(pathname, item);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  prefetch={false}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    active
                      ? "bg-secondary-container text-primary"
                      : "text-on-surface-variant hover:bg-base-200 hover:text-primary"
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-base-300 p-3">
        {isPending ? (
          <div
            className="flex items-center gap-3"
            role="status"
            aria-label="Loading account"
            aria-busy="true"
          >
            <span className="skeleton h-8 w-8 rounded-full" />
            <span className="min-w-0 flex-1 space-y-1.5">
              <span className="skeleton block h-3.5 w-24" />
              <span className="skeleton block h-3 w-32" />
            </span>
          </div>
        ) : user ? (
          <div className="flex min-w-0 items-center gap-3 rounded-xl border border-base-300 bg-base-200/60 p-3">
            <UserAvatar name={user.name} image={user.image} />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-base-content">{user.name}</p>
              <p className="truncate text-xs text-base-content/70">{user.email}</p>
              <p className="mt-0.5 text-xs font-semibold text-primary">{config.label}</p>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// Shared dashboard chrome for Customer, Admin and Operator: fixed 256px sidebar
// on desktop, a drawer below desktop width, sticky top bar, and full-width content.
export default function DashboardShell({ role, children }: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const config = dashboardConfigForRole(role);
  const user = session?.user;

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const drawerId = useId();
  const profileMenuId = useId();
  const drawerRef = useRef<HTMLElement>(null);
  const drawerCloseRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!profileOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setProfileOpen(false);
      profileButtonRef.current?.focus();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!sidebarOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerCloseRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setSidebarOpen(false);
        menuButtonRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = drawerRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
      if (!focusable || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [sidebarOpen]);

  function closeMenus() {
    setSidebarOpen(false);
    setProfileOpen(false);
  }

  function openSidebar() {
    setProfileOpen(false);
    setLogoutError("");
    setSidebarOpen(true);
  }

  function closeSidebar() {
    setSidebarOpen(false);
    menuButtonRef.current?.focus();
  }

  function toggleProfile() {
    setLogoutError("");
    setProfileOpen((open) => !open);
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLogoutError("");
    setLoggingOut(true);

    try {
      const result = await authClient.signOut();
      if (result.error) {
        setLogoutError(result.error.message ?? "Could not log out. Please try again.");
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

  return (
    <div className="min-h-screen bg-base-200">
      <a
        href="#dashboard-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-content"
      >
        Skip to main content
      </a>

      <aside
        aria-label={`${config.label} dashboard sidebar`}
        className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-base-300 bg-base-100 min-[1025px]:block"
      >
        <SidebarContent
          config={config}
          pathname={pathname}
          isPending={isPending}
          user={user}
          onNavigate={closeMenus}
        />
      </aside>

      <div className="flex min-h-screen min-w-0 flex-col min-[1025px]:pl-64">
        <header className="sticky top-0 z-40 border-b border-base-300 bg-base-100/95 backdrop-blur supports-[backdrop-filter]:bg-base-100/90">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2">
              <button
                ref={menuButtonRef}
                type="button"
                onClick={openSidebar}
                aria-label="Open navigation menu"
                aria-haspopup="dialog"
                aria-expanded={sidebarOpen}
                aria-controls={drawerId}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-outline-variant bg-base-100 text-base-content transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 min-[1025px]:hidden"
              >
                <MenuIcon />
              </button>
              <p className="truncate text-sm font-semibold text-base-content">
                {config.label} dashboard
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <NotificationBell />
              <div className="relative" ref={profileRef}>
                {isPending ? (
                  <span
                    className="skeleton block h-10 w-10 rounded-full sm:w-36"
                    role="status"
                    aria-label="Loading account"
                  />
                ) : user ? (
                  <>
                    <button
                      ref={profileButtonRef}
                      type="button"
                      onClick={toggleProfile}
                      aria-label={`Account menu for ${user.name}`}
                      aria-haspopup="menu"
                      aria-expanded={profileOpen}
                      aria-controls={profileMenuId}
                      className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-base-100 p-1 text-left transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:pr-3"
                    >
                      <UserAvatar name={user.name} image={user.image} />
                      <span className="hidden min-w-0 sm:block">
                        <span className="block max-w-32 truncate text-sm font-semibold leading-5 text-base-content">
                          {user.name}
                        </span>
                        <span className="block text-xs leading-4 text-on-surface-variant">
                          {config.label}
                        </span>
                      </span>
                      <span className="hidden sm:inline-flex">
                        <ChevronIcon open={profileOpen} />
                      </span>
                    </button>

                    {profileOpen && (
                      <div
                        id={profileMenuId}
                        role="menu"
                        aria-label="Account menu"
                        className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-outline-variant bg-base-100 p-2 shadow-lg"
                      >
                        <div className="rounded-lg px-3 py-2">
                          <p className="truncate text-sm font-semibold text-base-content">
                            {user.name}
                          </p>
                          <p className="truncate text-xs text-on-surface-variant">{user.email}</p>
                          <p className="mt-1 text-xs font-semibold text-primary">
                            {config.label}
                          </p>
                        </div>
                        <div className="my-1 border-t border-outline-variant" />
                        {config.profileHref && (
                          <Link
                            href={config.profileHref}
                            role="menuitem"
                            prefetch={false}
                            onClick={closeMenus}
                            className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-base-content transition-colors hover:bg-base-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                          >
                            Profile
                          </Link>
                        )}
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
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </header>

        <main
          id="dashboard-main"
          className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8"
        >
          {children}
        </main>
      </div>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 min-[1025px]:hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-base-content/40"
            onClick={closeSidebar}
          />
          <aside
            id={drawerId}
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard navigation menu"
            className="absolute inset-y-0 left-0 w-64 max-w-[85vw] border-r border-base-300 bg-base-100 shadow-xl"
          >
            <SidebarContent
              config={config}
              pathname={pathname}
              isPending={isPending}
              user={user}
              withCloseButton
              closeButtonRef={drawerCloseRef}
              onNavigate={closeMenus}
              onClose={closeSidebar}
            />
          </aside>
        </div>
      )}
    </div>
  );
}
