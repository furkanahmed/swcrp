import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements } from "better-auth/plugins/admin/access";

// Exactly three roles exist in this platform. Customers and operators get no
// user-management permissions; only admin can create/manage accounts.
const statement = { ...defaultStatements } as const;

export const ac = createAccessControl(statement);

export const roles = {
  customer: ac.newRole({}),
  operator: ac.newRole({}),
  admin: ac.newRole({ ...adminAc.statements }),
};

const DASHBOARD_BY_ROLE: Record<string, string> = {
  customer: "/dashboard",
  operator: "/operator/dashboard",
  admin: "/admin/dashboard",
};

const PROFILE_BY_ROLE: Record<string, string> = {
  customer: "/dashboard/profile",
  operator: "/operator/profile",
  admin: "/admin/profile",
};

export function dashboardForRole(role?: string | null): string {
  return (role && DASHBOARD_BY_ROLE[role]) || "/dashboard";
}

export function profileForRole(role?: string | null): string {
  return (role && PROFILE_BY_ROLE[role]) || "/dashboard/profile";
}
