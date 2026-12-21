export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-base-200 px-4 py-12">
      <div
        className="card w-full max-w-md border border-outline-variant bg-base-100 shadow-sm"
        role="status"
        aria-live="polite"
        aria-busy="true"
        aria-label="Loading EcoCollect"
      >
        <div className="card-body items-center gap-4 text-center">
          <span className="loading loading-spinner loading-lg text-primary" aria-hidden="true" />
          <p className="font-medium text-base-content">Loading EcoCollect...</p>
          <div className="w-full space-y-2" aria-hidden="true">
            <div className="skeleton mx-auto h-3 w-3/4" />
            <div className="skeleton mx-auto h-3 w-1/2" />
          </div>
        </div>
      </div>
    </div>
  );
}
