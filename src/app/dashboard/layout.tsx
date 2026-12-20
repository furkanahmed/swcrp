import type { ReactNode } from "react";
import WasteAssistantChat from "@/components/customer/WasteAssistantChat";

// The assistant remains scoped to Customer dashboard routes.
export default function CustomerDashboardLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <WasteAssistantChat />
    </>
  );
}
