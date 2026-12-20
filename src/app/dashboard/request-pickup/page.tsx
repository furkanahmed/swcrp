"use client";

import { useState } from "react";
import Link from "next/link";
import RequestPickupForm from "@/components/customer/RequestPickupForm";
import NotificationBell from "@/components/notifications/NotificationBell";

export default function RequestPickupPage() {
  // Remounting the form gives "Create another request" a completely clean
  // wizard and reloads the latest active categories and service areas.
  const [formKey, setFormKey] = useState(0);

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Customer
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Request Waste Pickup</h1>
            <p className="mt-1 text-sm text-base-content/70">
              Create a waste collection request in five simple steps.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:self-start">
            <Link href="/dashboard" prefetch={false} className="btn btn-outline btn-sm">
              Back to dashboard
            </Link>
            <Link href="/dashboard/requests" prefetch={false} className="btn btn-outline btn-sm">
              My requests
            </Link>
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <RequestPickupForm
          key={formKey}
          onCreateAnother={() => setFormKey((key) => key + 1)}
        />
      </main>
    </div>
  );
}
