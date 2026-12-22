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
        <div className="min-w-0 space-y-5" aria-busy="true">
          <div className="skeleton h-8 w-64 max-w-full" />
          <div className="mt-5 skeleton h-48 w-full" />
        </div>
      }
    >
      <OperatorRequestDetailsRoute {...props} />
    </Suspense>
  );
}
