import type { ReactNode } from "react";

interface DashboardPageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  titleClassName?: string;
}

// Shared page title block inside the dashboard shell so every dashboard page
// uses the same heading style, description spacing, and action row.
export default function DashboardPageHeader({
  title,
  description,
  actions,
  titleClassName = "",
}: DashboardPageHeaderProps) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div className="min-w-0">
        <h1
          className={`break-words font-display text-headline-md text-balance text-base-content ${titleClassName}`}
        >
          {title}
        </h1>
        {description && (
          <div className="mt-1 max-w-3xl text-pretty text-body-md text-on-surface-variant">
            {description}
          </div>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">{actions}</div>
      )}
    </div>
  );
}
