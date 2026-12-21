import Link from "next/link";

export interface StatusAction {
  href: string;
  label: string;
  primary?: boolean;
}

interface StatusPageProps {
  code: string;
  icon: string;
  eyebrow: string;
  title: string;
  description: string;
  actions?: StatusAction[];
  onRetry?: () => void;
  retryLabel?: string;
}

// Shared full-page message for error and access pages (401, 403, 404, 500).
export default function StatusPage({
  code,
  icon,
  eyebrow,
  title,
  description,
  actions = [],
  onRetry,
  retryLabel = "Try again",
}: StatusPageProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-base-200 px-4 py-12">
      <section className="card w-full max-w-lg border border-outline-variant bg-base-100 shadow-sm">
        <div className="card-body items-center gap-4 p-6 text-center sm:p-8">
          <span
            className="flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-content"
            aria-hidden="true"
          >
            <span className="material-symbols-outlined size-[32px]" aria-hidden="true">
              {icon}
            </span>
          </span>

          <p className="font-mono text-mono-sm uppercase tracking-wide text-primary">
            {code} · {eyebrow}
          </p>

          <h1 className="text-balance font-display text-headline-lg-mobile text-base-content md:text-headline-lg">
            {title}
          </h1>

          <p className="max-w-prose text-pretty text-body-md text-on-surface-variant">
            {description}
          </p>

          {(onRetry || actions.length > 0) && (
            <div className="mt-2 flex w-full flex-col justify-center gap-2 sm:flex-row sm:flex-wrap">
              {onRetry && (
                <button type="button" className="btn btn-primary" onClick={onRetry}>
                  {retryLabel}
                </button>
              )}
              {actions.map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className={action.primary ? "btn btn-primary" : "btn btn-outline"}
                >
                  {action.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
