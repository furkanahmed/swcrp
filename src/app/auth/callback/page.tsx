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
    <main className="flex min-h-screen items-center justify-center bg-base-200 p-4">
      <p className="text-base-content/70" role="status">
        Signing you in...
      </p>
    </main>
  );
}
