import { Suspense } from "react";
import RequestDetails from "@/components/customer/RequestDetails";

interface CustomerRequestDetailsPageProps {
  params: Promise<{ id: string }>;
}

async function RequestDetailsRoute({ params }: CustomerRequestDetailsPageProps) {
  const { id } = await params;
  return <RequestDetails key={id} requestId={id} />;
}

export default function CustomerRequestDetailsPage(props: CustomerRequestDetailsPageProps) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6" aria-busy="true">
          <div className="skeleton h-8 w-64" />
          <div className="skeleton h-40 w-full" />
        </main>
      }
    >
      <RequestDetailsRoute {...props} />
    </Suspense>
  );
}
