"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { dashboardForRole } from "@/lib/auth-permissions";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    let active = true;

    async function redirectByRole() {
      const { data, error } = await authClient.getSession();
      if (!active) return;

      if (error || !data?.user) {
        router.replace("/login");
        return;
      }

      router.replace(dashboardForRole(data.user.role));
    }

    void redirectByRole();
    return () => {
      active = false;
    };
  }, [router]);

  return (
    <main
      className="flex min-h-screen items-center justify-center bg-base-200 p-4"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <p className="flex items-center gap-2 text-base-content/70">
        <span className="loading loading-spinner loading-sm" aria-hidden="true" />
        Signing you in...
      </p>
    </main>
  );
}
