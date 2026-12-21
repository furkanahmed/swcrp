import Link from "next/link";
import PickupLink from "@/components/home/PickupLink";
import { siteConfig } from "@/lib/siteConfig";

// Additional section 2: closing call-to-action with the shared contact details.
export default function HomeCta() {
  return (
    <section className="border-t border-outline-variant bg-primary py-12 text-primary-content md:py-18">
      <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 className="text-balance text-headline-lg-mobile md:text-headline-lg">
              Ready for a cleaner pickup?
            </h2>
            <p className="text-pretty text-body-lg text-on-primary-container">
              Tell us what you need collected and when. We&apos;ll match your request with an
              operator and keep you updated at every step.
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-3 sm:flex-row sm:items-center">
            <PickupLink className="btn btn-lg h-12 gap-2 border-0 bg-base-100 px-6 text-label-lg text-primary hover:bg-secondary-container">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                local_shipping
              </span>
              Request Waste Pickup
            </PickupLink>
            <Link
              href="/services"
              prefetch={false}
              className="btn btn-outline btn-lg h-12 border-primary-content/50 px-6 text-label-lg text-primary-content hover:border-primary-content hover:bg-primary-container"
            >
              Explore Services
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-primary-container pt-6 text-body-sm text-on-primary-container">
          <span className="inline-flex items-center gap-2">
            <span className="material-symbols-outlined text-lg" aria-hidden="true">
              mail
            </span>
            <a
              href={`mailto:${siteConfig.contact.email}`}
              className="rounded-sm underline-offset-2 hover:text-primary-content hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-content"
            >
              {siteConfig.contact.email}
            </a>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="material-symbols-outlined text-lg" aria-hidden="true">
              call
            </span>
            <a
              href={siteConfig.contact.phoneHref}
              className="rounded-sm tabular-nums underline-offset-2 hover:text-primary-content hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-content"
            >
              {siteConfig.contact.phone}
            </a>
          </span>
        </div>
      </div>
    </section>
  );
}
