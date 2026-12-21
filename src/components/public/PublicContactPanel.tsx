import { siteConfig } from "@/lib/siteConfig";

interface PublicContactPanelProps {
  title: string;
  description: string;
}

const linkClass =
  "rounded-sm text-primary-content underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-content focus-visible:ring-offset-2 focus-visible:ring-offset-primary";

// Uses the single contact/social config in siteConfig so pages never hardcode
// duplicate email, phone or social URLs.
export default function PublicContactPanel({
  title,
  description,
}: PublicContactPanelProps) {
  return (
    <section className="border-t border-outline-variant bg-primary py-12 text-primary-content md:py-16">
      <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className="text-balance text-headline-lg-mobile md:text-headline-lg">{title}</h2>
          <p className="text-pretty text-body-lg text-on-primary-container">{description}</p>
        </div>

        <div className="flex shrink-0 flex-col gap-4 lg:items-end">
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-6">
            <a
              href={`mailto:${siteConfig.contact.email}`}
              className={`inline-flex items-center gap-2 text-label-lg ${linkClass}`}
            >
              <span className="material-symbols-outlined size-[1em] shrink-0 text-lg" aria-hidden="true">
                mail
              </span>
              {siteConfig.contact.email}
            </a>
            <a
              href={siteConfig.contact.phoneHref}
              className={`inline-flex items-center gap-2 text-label-lg tabular-nums ${linkClass}`}
            >
              <span className="material-symbols-outlined size-[1em] shrink-0 text-lg" aria-hidden="true">
                call
              </span>
              {siteConfig.contact.phone}
            </a>
          </div>

          <ul aria-label={`${siteConfig.name} social media`} className="flex flex-wrap gap-x-5 gap-y-2">
            {siteConfig.socialLinks.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${siteConfig.name} on ${social.label}`}
                  className={`inline-flex items-center gap-1 text-body-sm ${linkClass}`}
                >
                  {social.label}
                  <span className="material-symbols-outlined size-[1em] shrink-0 text-base" aria-hidden="true">
                    open_in_new
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
