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
        <div className="space-y-4" aria-busy="true">
          <div className="skeleton h-9 w-64 max-w-full" />
          <div className="skeleton h-40 w-full" />
        </div>
      }
    >
      <RequestDetailsRoute {...props} />
    </Suspense>
  );
}
