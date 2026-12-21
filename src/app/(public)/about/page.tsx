import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import HowItWorks from "@/components/home/HowItWorks";
import HomeCta from "@/components/home/HomeCta";
import PickupLink from "@/components/home/PickupLink";
import PublicPageHero from "@/components/public/PublicPageHero";
import { siteConfig } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about EcoCollect's mission to make waste collection easier to request, understand and follow from pickup to recycling.",
};

const FOCUS_AREAS = [
  {
    icon: "edit_note",
    title: "Simple pickup requests",
    text: "Customers choose active waste categories, enter estimated weights and select a pickup address, service area, date and time slot.",
  },
  {
    icon: "local_shipping",
    title: "Coordinated collection",
    text: "Admin reviews each request and assigns an operator. The operator confirms the schedule, collects the waste and records actual weights.",
  },
  {
    icon: "recycling",
    title: "Clear fees and recycling records",
    text: "Final fees use actual collected weight and saved per-kilogram prices. After payment, recyclable and non-recyclable weights are recorded for each category.",
  },
];

export default function AboutPage() {
  return (
    <div className="flex flex-col">
      <PublicPageHero
        icon="eco"
        eyebrow="About Us"
        title={`${siteConfig.name} makes responsible waste collection easier to follow`}
        description="We connect households and local businesses with a clear waste collection process, from the first pickup request to the final sorting and recycling record."
      >
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <PickupLink className="btn btn-primary btn-lg h-12 gap-2 px-6 text-label-lg">
            <span className="material-symbols-outlined size-[1em] shrink-0 text-title-md" aria-hidden="true">
              local_shipping
            </span>
            Request Pickup
          </PickupLink>
          <Link
            href="/services"
            prefetch={false}
            className="btn btn-outline btn-lg h-12 border-outline-variant bg-base-100 px-6 text-label-lg text-primary hover:bg-base-200"
          >
            Explore Services
          </Link>
        </div>
      </PublicPageHero>

      <section
        id="mission"
        className="border-t border-outline-variant bg-surface-low py-12 md:py-18"
      >
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
          <div className="flex flex-col gap-5">
            <span className="text-label-md uppercase tracking-wide text-primary">Our mission</span>
            <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
              Making waste collection clearer for every customer
            </h2>
            <p className="text-justify text-pretty text-body-lg text-on-surface-variant">
              {siteConfig.name} is a waste collection and recycling platform for households and
              local businesses. Our mission is to make requesting a pickup simple, keep fees
              transparent, and give customers a visible record of how their waste is handled.
            </p>
            <p className="text-justify text-pretty text-body-md text-on-surface-variant">
              Instead of guessing what happens after waste leaves a home or business, customers
              can track each request in their dashboard, see the final fee based on actual
              collected weight, and read the recycling summary once processing is complete.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-base-100">
            <Image
              src="/images/home-recycling.jpg"
              alt="Sorted paper, cardboard and containers prepared for recycling"
              width={1200}
              height={896}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section
        id="what-we-do"
        className="border-t border-outline-variant bg-surface py-12 md:py-18"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
              What we do
            </h2>
            <p className="text-pretty text-body-md text-on-surface-variant">
              EcoCollect brings request tracking, pickup scheduling, payment and recycling records
              into one shared platform for customers, operators and administrators.
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3">
            {FOCUS_AREAS.map((area) => (
              <article
                key={area.title}
                className="flex h-full flex-col gap-4 rounded-xl border border-outline-variant bg-base-100 p-6"
              >
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    {area.icon}
                  </span>
                </span>
                <div className="flex flex-col gap-2">
                  <h3 className="text-title-lg text-base-content">{area.title}</h3>
                  <p className="text-pretty text-body-md text-on-surface-variant">{area.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <HowItWorks />
      <HomeCta />
    </div>
  );
}
