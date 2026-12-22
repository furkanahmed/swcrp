import { Suspense } from "react";
import AdminRequestDetailsContent from "./AdminRequestDetailsContent";

interface AdminRequestDetailsPageProps {
  params: Promise<{ id: string }>;
}

async function AdminRequestDetailsRoute({ params }: AdminRequestDetailsPageProps) {
  const { id } = await params;
  return <AdminRequestDetailsContent key={id} requestId={id} />;
}

export default function AdminRequestDetailsPage(props: AdminRequestDetailsPageProps) {
  return (
    <Suspense
      fallback={
        <div className="min-w-0 space-y-5" aria-busy="true">
          <div className="skeleton h-8 w-64 max-w-full" />
          <div className="mt-5 skeleton h-48 w-full" />
        </div>
      }
    >
      <AdminRequestDetailsRoute {...props} />
    </Suspense>
  );
}
