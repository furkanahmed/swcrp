import type { ReactNode } from "react";

interface PublicPageHeroProps {
  icon: string;
  eyebrow: string;
  title: string;
  description: string;
  children?: ReactNode;
}

// Shared header for simple public pages so spacing, badge and type scale stay consistent.
export default function PublicPageHero({
  icon,
  eyebrow,
  title,
  description,
  children,
}: PublicPageHeroProps) {
  return (
    <section className="bg-surface py-12 md:py-18">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
        <div className="flex max-w-3xl flex-col gap-6">
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-secondary-container px-3 py-1 text-label-md text-on-secondary-container">
            <span
              className="material-symbols-outlined size-[1em] shrink-0 text-title-md"
              aria-hidden="true"
            >
              {icon}
            </span>
            {eyebrow}
          </span>

          <h1 className="text-balance font-display text-display-lg-mobile text-base-content md:text-display-lg">
            {title}
          </h1>

          <p className="max-w-prose text-pretty text-body-lg text-on-surface-variant">
            {description}
          </p>

          {children}
        </div>
      </div>
    </section>
  );
}
