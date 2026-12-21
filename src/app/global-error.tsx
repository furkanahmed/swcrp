"use client";

import "./globals.css";
import StatusPage from "@/components/ui/StatusPage";

export default function GlobalError({
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  return (
    <html lang="en" data-theme="ecocollect">
      <body className="min-h-full bg-base-100 font-body text-base-content antialiased">
        <StatusPage
          code="500"
          icon="error"
          eyebrow="Server error"
          title="Something went wrong"
          description="An unexpected error stopped the app from loading. Please try again. If the problem continues, return to the home page."
          onRetry={retry}
          actions={[{ href: "/", label: "Back to home" }]}
        />
      </body>
    </html>
  );
}
