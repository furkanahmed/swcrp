import { Suspense } from "react";
import OperatorRequestDetailsContent from "./OperatorRequestDetailsContent";

interface OperatorRequestDetailsPageProps {
  params: Promise<{ id: string }>;
}

async function OperatorRequestDetailsRoute({
  params,
}: OperatorRequestDetailsPageProps) {
  const { id } = await params;
  return <OperatorRequestDetailsContent key={id} requestId={id} />;
}

export default function OperatorRequestDetailsPage(
  props: OperatorRequestDetailsPageProps
) {
  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-busy="true">
          <div className="skeleton h-8 w-64" />
          <div className="mt-5 skeleton h-48 w-full" />
        </main>
      }
    >
      <OperatorRequestDetailsRoute {...props} />
    </Suspense>
  );
}
