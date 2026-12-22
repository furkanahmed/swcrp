import type { ReactNode } from "react";
import WasteAssistantChat from "@/components/customer/WasteAssistantChat";
import DashboardShell from "@/components/dashboard/DashboardShell";

// The assistant remains scoped to Customer dashboard routes.
export default function CustomerDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <DashboardShell role="customer">
      {children}
      <WasteAssistantChat />
    </DashboardShell>
  );
}
