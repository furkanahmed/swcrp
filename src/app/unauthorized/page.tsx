import type { Metadata } from "next";
import StatusPage from "@/components/ui/StatusPage";

export const metadata: Metadata = {
  title: "Unauthorized access",
  description: "Sign in to your EcoCollect account to continue.",
};

export default function UnauthorizedPage() {
  return (
    <StatusPage
      code="401"
      icon="lock"
      eyebrow="Sign in required"
      title="Please sign in to continue"
      description="This page requires a signed-in EcoCollect account. Sign in with your existing account or create a customer account to get started."
      actions={[
        { href: "/login", label: "Sign in", primary: true },
        { href: "/register", label: "Register as customer" },
        { href: "/", label: "Back to home" },
      ]}
    />
  );
}
