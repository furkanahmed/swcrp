"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

interface PickupLinkProps {
  className?: string;
  children: ReactNode;
}

// "Request Waste Pickup" link shared by the hero and the closing call-to-action.
// Logged-out visitors go to Login; logged-in customers go to the request page.
// Non-customer roles are redirected to their own dashboard by the route guard.
export default function PickupLink({ className, children }: PickupLinkProps) {
  const { data: session } = authClient.useSession();
  const href = session?.user ? "/dashboard/request-pickup" : "/login";

  return (
    <Link href={href} prefetch={false} className={className}>
      {children}
    </Link>
  );
}
