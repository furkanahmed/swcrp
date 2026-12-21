import type { Metadata } from "next";
import StatusPage from "@/components/ui/StatusPage";

export const metadata: Metadata = {
  title: "Access denied",
  description: "Your account role does not have permission to view this page.",
};

export default function AccessDeniedPage() {
  return (
    <StatusPage
      code="403"
      icon="block"
      eyebrow="Access denied"
      title="You don't have permission to view this page"
      description="Your account role does not have access to this area. Go back to the home page, or sign in with an account that has the required permission."
      actions={[
        { href: "/", label: "Back to home", primary: true },
        { href: "/login", label: "Sign in" },
      ]}
    />
  );
}
