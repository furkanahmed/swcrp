"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import PickupLink from "@/components/home/PickupLink";
import { useActiveCategories } from "@/lib/useActiveCategories";
import { formatMoney } from "@/lib/requestValidation";
import { siteConfig } from "@/lib/siteConfig";

// Fixed platform services: what EcoCollect does for every pickup.
// Waste categories themselves are loaded from MongoDB below (no hardcoded categories).
const PLATFORM_SERVICES = [
  {
    icon: "local_shipping",
    title: "Doorstep Waste Collection",
    text: "Request a pickup at your own address, choose a preferred date and a two-hour time slot, and our team assigns an operator to collect it.",
  },
  {
    icon: "home_work",
    title: "Households & Local Businesses",
    text: "Select one or more waste categories in a single request, from everyday household recyclables to a larger load from your business.",
  },
  {
    icon: "sell",
    title: "Per-Kilogram Pricing",
    text: "Every active category shows its current price per kilogram. Your final fee is based on the actual weight recorded at pickup.",
  },
  {
    icon: "recycling",
    title: "Sorting & Recycling Records",
    text: "After payment, the operator records recyclable and non-recyclable weights for each category and shows the recycling summary in your request details.",
  },
];

const SKELETON_CARDS = 3;

function ServiceSkeletons() {
  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label="Loading collection services"
      aria-busy="true"
    >
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl border border-outline-variant bg-base-100"
        >
          <div className="skeleton aspect-[4/3] w-full rounded-none" />
          <div className="flex flex-col gap-3 p-5">
            <span className="skeleton h-5 w-2/3" />
            <span className="skeleton h-4 w-full" />
            <span className="skeleton h-4 w-4/5" />
            <span className="skeleton h-10 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

// T-30: Our Services page. Platform services plus the active waste categories
// from the same public API used by the home page and the Admin dashboard.
export default function ServicesContent() {
  const { categories, loading, failed, retry } = useActiveCategories();
  const reduceMotion = useReducedMotion();

  return (
    <div className="flex flex-col">
      {/* Page header */}
      <section id="services-hero" className="bg-surface py-12 md:py-18">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
          <div className="flex animate-fade-up flex-col gap-6 motion-reduce:animate-none lg:col-span-6">
            <span className="inline-flex items-center gap-2 self-start rounded-full bg-secondary-container px-3 py-1 text-label-md text-on-secondary-container">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                recycling
              </span>
              Our Services
            </span>

            <h1 className="text-balance font-display text-display-lg-mobile text-base-content md:text-display-lg">
              Waste Collection Services for Homes and Businesses
            </h1>

            <p className="max-w-prose text-pretty text-body-lg text-on-surface-variant">
              EcoCollect connects you with reviewed pickup scheduling, transparent per-kilogram
              pricing, secure online payment, and a clear record of how your waste is sorted and
              recycled.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <PickupLink className="btn btn-primary btn-lg h-12 gap-2 px-6 text-label-lg">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  local_shipping
                </span>
                Request Pickup
              </PickupLink>
              <Link
                href="/waste-categories"
                prefetch={false}
                className="btn btn-outline btn-lg h-12 border-outline-variant bg-base-100 px-6 text-label-lg text-primary hover:bg-base-200"
              >
                View Waste Categories
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low">
              <Image
                src="/images/home-recycling.jpg"
                alt="A material recovery facility with organised bales of sorted paper, cardboard and containers ready for recycling"
                width={1200}
                height={896}
                preload
                fetchPriority="high"
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Fixed platform service cards */}
      <section
        id="platform-services"
        className="border-t border-outline-variant bg-surface-low py-12 md:py-18"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
              What Our Service Covers
            </h2>
            <p className="text-pretty text-body-md text-on-surface-variant">
              From the moment you submit a request to the final recycling summary, every pickup
              follows the same simple, transparent process.
            </p>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORM_SERVICES.map((service) => (
              <article
                key={service.title}
                className="flex h-full flex-col gap-4 rounded-xl border border-outline-variant bg-base-100 p-6"
              >
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                  <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                    {service.icon}
                  </span>
                </span>
                <div className="flex flex-col gap-2">
                  <h3 className="text-title-lg text-base-content">{service.title}</h3>
                  <p className="text-pretty text-body-md text-on-surface-variant">
                    {service.text}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Dynamic collection services from active waste categories */}
      <section
        id="collection-services"
        className="border-t border-outline-variant bg-surface py-12 md:py-18"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
              Available Collection Services
            </h2>
            <p className="text-pretty text-body-md text-on-surface-variant">
              Each service below is an active waste category published by our team. Check the
              description and current price per kilogram, then request a pickup for what you need
              collected.
            </p>
          </div>

          {loading ? (
            <ServiceSkeletons />
          ) : failed ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-outline-variant bg-base-100 px-6 py-10 text-center">
              <span className="material-symbols-outlined text-3xl text-error" aria-hidden="true">
                error
              </span>
              <h3 className="text-title-lg text-base-content">
                Collection services are unavailable right now
              </h3>
              <p className="max-w-md text-body-md text-on-surface-variant">
                We couldn&apos;t load the waste categories. Please check your connection and try
                again.
              </p>
              <button
                type="button"
                className="btn btn-outline mt-1 border-outline-variant bg-base-100 text-primary hover:bg-base-200"
                onClick={retry}
              >
                Try again
              </button>
            </div>
          ) : categories.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-outline-variant bg-base-100 px-6 py-10 text-center">
              <span className="material-symbols-outlined text-3xl text-primary" aria-hidden="true">
                recycling
              </span>
              <h3 className="text-title-lg text-base-content">No collection services yet</h3>
              <p className="max-w-md text-body-md text-on-surface-variant">
                Active waste categories will appear here as soon as our team publishes them.
              </p>
            </div>
          ) : (
            <motion.div
              className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3"
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, ease: [0.2, 0, 0, 1] }}
            >
              {categories.map((category) => (
                <article
                  key={category._id}
                  className="flex h-full flex-col justify-between overflow-hidden rounded-xl border border-outline-variant bg-base-100 transition-colors duration-150 hover:border-primary"
                >
                  <div className="flex flex-col">
                    <Image
                      src={category.image}
                      alt={`${category.name} waste collection service`}
                      width={640}
                      height={480}
                      unoptimized
                      className="aspect-[4/3] w-full border-b border-outline-variant object-cover"
                    />
                    <div className="flex flex-col gap-2 p-5">
                      <h3 className="text-title-lg text-base-content">{category.name}</h3>
                      <p className="line-clamp-3 text-pretty text-body-md text-on-surface-variant">
                        {category.description}
                      </p>
                      <p className="pt-1 text-body-md text-on-surface-variant">
                        <span className="font-mono text-title-md tabular-nums text-primary">
                          {formatMoney(category.pricePerKg)}
                        </span>{" "}
                        <span className="text-body-sm">per kg</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3 px-5 pb-5 pt-2">
                    <Link
                      href={`/waste-categories#category-${category._id}`}
                      prefetch={false}
                      className="inline-flex items-center gap-1 rounded-sm text-label-lg text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      Details
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        arrow_forward
                      </span>
                      <span className="sr-only"> about {category.name}</span>
                    </Link>
                    <PickupLink className="btn btn-primary btn-sm h-10 gap-2 px-4 text-label-lg">
                      <span
                        className="material-symbols-outlined text-title-md"
                        aria-hidden="true"
                      >
                        local_shipping
                      </span>
                      Request Pickup
                    </PickupLink>
                  </div>
                </article>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* Closing call-to-action */}
      <section
        id="services-cta"
        className="border-t border-outline-variant bg-primary py-12 text-primary-content md:py-18"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
            <div className="flex max-w-2xl flex-col gap-3">
              <h2 className="text-balance text-headline-lg-mobile md:text-headline-lg">
                Ready to schedule your next pickup?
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
                Request Pickup
              </PickupLink>
              <Link
                href="/waste-categories"
                prefetch={false}
                className="btn btn-outline btn-lg h-12 border-primary-content/50 px-6 text-label-lg text-primary-content hover:border-primary-content hover:bg-primary-container"
              >
                Browse Waste Categories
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
    </div>
  );
}
