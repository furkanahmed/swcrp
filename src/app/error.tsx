"use client";

import StatusPage from "@/components/ui/StatusPage";

export default function ErrorPage({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <StatusPage
      code="500"
      icon="error"
      eyebrow="Server error"
      title="Something went wrong"
      description="An unexpected error stopped this page from loading. Please try again. If the problem continues, return to the home page."
      onRetry={retry}
      actions={[{ href: "/", label: "Back to home" }]}
    />
  );
}
