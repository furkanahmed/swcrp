import type { ReactNode } from "react";
import WasteAssistantChat from "@/components/customer/WasteAssistantChat";

// Every /dashboard/* route is Customer-only (enforced in proxy.js), so the
// floating assistant lives here and never shows on public, Admin, or Operator
// pages.
export default function CustomerDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <WasteAssistantChat />
    </>
  );
}
