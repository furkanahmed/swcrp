"use client";

import { useState } from "react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import RequestPickupForm from "@/components/customer/RequestPickupForm";

export default function RequestPickupPage() {
  // Remounting the form gives "Create another request" a completely clean
  // wizard and reloads the latest active categories and service areas.
  const [formKey, setFormKey] = useState(0);

  return (
    <>
      <DashboardPageHeader
        title="Request Waste Pickup"
        description="Create a waste collection request in five simple steps."
      />
      <RequestPickupForm
        key={formKey}
        onCreateAnother={() => setFormKey((key) => key + 1)}
      />
    </>
  );
}
