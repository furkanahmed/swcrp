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
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6" aria-busy="true">
          <div className="skeleton h-8 w-64" />
          <div className="mt-5 skeleton h-48 w-full" />
        </main>
      }
    >
      <AdminRequestDetailsRoute {...props} />
    </Suspense>
  );
}
