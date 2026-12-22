// One place for the sidebar navigation of the three role dashboards.
export type DashboardRole = "customer" | "admin" | "operator";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: string;
  // Overview links match only their exact path; others also match child pages.
  exact?: boolean;
}

export interface DashboardRoleConfig {
  label: string;
  navItems: DashboardNavItem[];
  profileHref: string | null;
}

export const DASHBOARD_ROLES: Record<DashboardRole, DashboardRoleConfig> = {
  customer: {
    label: "Customer",
    profileHref: "/dashboard/profile",
    navItems: [
      { label: "Overview", href: "/dashboard", icon: "dashboard", exact: true },
      { label: "Request Pickup", href: "/dashboard/request-pickup", icon: "local_shipping" },
      { label: "My Requests", href: "/dashboard/requests", icon: "assignment" },
      { label: "Payment History", href: "/dashboard/payments", icon: "payments" },
      { label: "Profile", href: "/dashboard/profile", icon: "person" },
    ],
  },
  admin: {
    label: "Admin",
    profileHref: "/admin/profile",
    navItems: [
      { label: "Overview", href: "/admin/dashboard", icon: "dashboard", exact: true },
      { label: "Categories", href: "/admin/categories", icon: "category" },
      { label: "Service Areas", href: "/admin/areas", icon: "location_on" },
      { label: "Operators", href: "/admin/operators", icon: "engineering" },
      { label: "Collection Requests", href: "/admin/requests", icon: "assignment" },
      { label: "Profile", href: "/admin/profile", icon: "person" },
    ],
  },
  operator: {
    label: "Operator",
    profileHref: "/operator/profile",
    navItems: [
      { label: "Overview", href: "/operator/dashboard", icon: "dashboard", exact: true },
      { label: "Assigned Requests", href: "/operator/requests", icon: "assignment" },
      { label: "Recycling Queue", href: "/operator/recycling", icon: "recycling" },
      { label: "Profile", href: "/operator/profile", icon: "person" },
    ],
  },
};

export function dashboardConfigForRole(role: DashboardRole): DashboardRoleConfig {
  return DASHBOARD_ROLES[role];
}

export function isDashboardNavActive(pathname: string, item: DashboardNavItem): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}
