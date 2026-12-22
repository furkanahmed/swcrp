import type { ReactNode } from "react";
import DashboardShell from "@/components/dashboard/DashboardShell";

export default function OperatorDashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="operator">{children}</DashboardShell>;
}
