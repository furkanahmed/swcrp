"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import PickupLink from "@/components/home/PickupLink";
import Modal from "@/components/ui/Modal";
import { formatMoney } from "@/lib/requestValidation";
import { useActiveCategories } from "@/lib/useActiveCategories";
import type { Category } from "@/types/category";

const SKELETON_CARDS = 6;

function hasPrice(category: Category): boolean {
  return typeof category.pricePerKg === "number" && Number.isFinite(category.pricePerKg);
}

function PriceLabel({ category }: { category: Category }) {
  if (!hasPrice(category)) {
    return <p className="text-body-md text-on-surface-variant">Price unavailable</p>;
  }

  return (
    <p className="flex flex-wrap items-baseline gap-x-1.5">
      <span className="font-mono text-title-lg tabular-nums text-primary">
        {formatMoney(category.pricePerKg)}
      </span>
      <span className="text-body-sm text-on-surface-variant">per kg</span>
    </p>
  );
}

function ExampleList({ category }: { category: Category }) {
  if (category.examples.length === 0) {
    return (
      <p className="text-body-sm text-on-surface-variant">
        No accepted waste examples have been listed for this category yet.
      </p>
    );
  }

  return (
    <ul
      className="flex flex-wrap gap-2"
      aria-label={`Examples of accepted ${category.name} waste`}
    >
      {category.examples.map((example) => (
        <li
          key={example}
          className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-low px-3 py-1 text-body-sm text-on-surface-variant"
        >
          <span className="material-symbols-outlined text-base text-primary" aria-hidden="true">
            check
          </span>
          <span>{example}</span>
        </li>
      ))}
    </ul>
  );
}

function CategorySkeletons() {
  return (
    <div
      className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3"
      role="status"
      aria-label="Loading waste categories"
      aria-busy="true"
    >
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-xl border border-outline-variant bg-base-100"
        >
          <div className="skeleton aspect-[4/3] w-full rounded-none" />
          <div className="flex flex-col gap-3 p-5">
            <span className="skeleton h-6 w-1/2" />
            <span className="skeleton h-4 w-full" />
            <span className="skeleton h-4 w-5/6" />
            <div className="flex gap-2 pt-1">
              <span className="skeleton h-7 w-20 rounded-full" />
              <span className="skeleton h-7 w-24 rounded-full" />
            </div>
            <span className="skeleton mt-2 h-10 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

// T-31: public waste categories page. Loads active categories from the same
// backend collection used by the Admin dashboard (GET /api/categories).
export default function WasteCategoriesContent() {
  const { categories, loading, failed, retry } = useActiveCategories();
  const reduceMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);

  // Home and Services link to /waste-categories#category-<id>. The target card
  // only exists after the categories finish loading, so scroll once it renders.
  useEffect(() => {
    if (loading || failed || categories.length === 0) return;

    const prefix = "#category-";

    const scrollToHashTarget = () => {
      if (!window.location.hash.startsWith(prefix)) return;
      const id = window.location.hash.slice(prefix.length);
      const target = document.getElementById(`category-${id}`);
      if (target) target.scrollIntoView({ block: "start" });
    };

    const frame = window.requestAnimationFrame(scrollToHashTarget);
    window.addEventListener("hashchange", scrollToHashTarget);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", scrollToHashTarget);
    };
  }, [loading, failed, categories]);

  return (
    <div className="flex flex-col">
      {/* Page header */}
      <section id="waste-categories-hero" className="bg-surface py-12 md:py-18">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 px-4 sm:px-6 lg:px-8">
          <div className="flex max-w-3xl animate-fade-up flex-col gap-6 motion-reduce:animate-none">
            <span className="inline-flex items-center gap-2 self-start rounded-full bg-secondary-container px-3 py-1 text-label-md text-on-secondary-container">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                category
              </span>
              Waste Categories
            </span>

            <h1 className="text-balance font-display text-display-lg-mobile text-base-content md:text-display-lg">
              Waste Categories Available for Collection
            </h1>

            <p className="max-w-prose text-pretty text-body-lg text-on-surface-variant">
              Browse the waste categories currently open for pickup. Every card shows the
              accepted waste examples and current price per kilogram so you can plan your
              request before collection day.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <PickupLink className="btn btn-primary btn-lg h-12 gap-2 px-6 text-label-lg">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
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
          </div>
        </div>
      </section>

      {/* Active waste categories from MongoDB */}
      <section
        id="waste-category-list"
        className="border-t border-outline-variant bg-surface-low py-12 md:py-18"
      >
        <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
              Active Waste Categories
            </h2>
            <p className="text-pretty text-body-md text-on-surface-variant">
              Only categories currently active for collection are listed here. Open the details
              view to read more about a category and the waste it accepts.
            </p>
            {!loading && !failed && categories.length > 0 && (
              <p className="text-body-sm text-on-surface-variant" aria-live="polite">
                {categories.length} active {categories.length === 1 ? "category" : "categories"}{" "}
                available
              </p>
            )}
          </div>

          {loading ? (
            <CategorySkeletons />
          ) : failed ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-outline-variant bg-base-100 px-6 py-10 text-center">
              <span className="material-symbols-outlined text-3xl text-error" aria-hidden="true">
                error
              </span>
              <h3 className="text-title-lg text-base-content">
                Waste categories are unavailable right now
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
              <h3 className="text-title-lg text-base-content">No waste categories yet</h3>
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
                  id={`category-${category._id}`}
                  className="flex h-full scroll-mt-28 flex-col overflow-hidden rounded-xl border border-outline-variant bg-base-100 transition-colors duration-150 hover:border-primary"
                >
                  <Image
                    src={category.image}
                    alt={`${category.name} waste category`}
                    width={640}
                    height={480}
                    unoptimized
                    className="aspect-[4/3] w-full border-b border-outline-variant object-cover"
                  />

                  <div className="flex flex-1 flex-col gap-4 p-5">
                    <div className="flex flex-col gap-2">
                      <h3 className="text-title-lg text-base-content">{category.name}</h3>
                      <p className="whitespace-pre-line text-pretty text-body-md text-on-surface-variant">
                        {category.description}
                      </p>
                    </div>

                    <div className="flex flex-col gap-2">
                      <h4 className="text-label-lg text-base-content">
                        Examples of accepted waste
                      </h4>
                      <ExampleList category={category} />
                    </div>

                    <div className="mt-auto flex flex-col gap-4 border-t border-outline-variant pt-4">
                      <div className="flex items-end justify-between gap-3">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-label-md text-on-surface-variant">
                            Price per kg
                          </span>
                          <PriceLabel category={category} />
                        </div>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm h-10 shrink-0 border-outline-variant bg-base-100 px-4 text-label-lg text-primary hover:bg-base-200"
                          onClick={() => setSelectedCategory(category)}
                        >
                          View Details
                          <span className="sr-only"> for {category.name}</span>
                        </button>
                      </div>

                      <PickupLink className="btn btn-primary h-11 w-full gap-2 text-label-lg">
                        <span
                          className="material-symbols-outlined text-title-md"
                          aria-hidden="true"
                        >
                          local_shipping
                        </span>
                        Request Pickup
                        <span className="sr-only"> for {category.name}</span>
                      </PickupLink>
                    </div>
                  </div>
                </article>
              ))}
            </motion.div>
          )}
        </div>
      </section>

      {/* Closing call-to-action */}
      <section
        id="waste-categories-cta"
        className="border-t border-outline-variant bg-primary py-12 text-primary-content md:py-18"
      >
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="flex max-w-2xl flex-col gap-3">
            <h2 className="text-balance text-headline-lg-mobile md:text-headline-lg">
              Found the category you need?
            </h2>
            <p className="text-pretty text-body-lg text-on-primary-container">
              Select one or more accepted categories, enter an estimated weight, and choose your
              preferred pickup date and time slot.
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
              href="/services"
              prefetch={false}
              className="btn btn-outline btn-lg h-12 border-primary-content/50 px-6 text-label-lg text-primary-content hover:border-primary-content hover:bg-primary-container"
            >
              Explore Services
            </Link>
          </div>
        </div>
      </section>

      {selectedCategory && (
        <Modal
          title={selectedCategory.name}
          onClose={() => setSelectedCategory(null)}
        >
          <div className="flex flex-col gap-5">
            <div className="overflow-hidden rounded-xl border border-outline-variant bg-surface-low">
              <Image
                src={selectedCategory.image}
                alt={`${selectedCategory.name} waste category`}
                width={640}
                height={480}
                unoptimized
                className="aspect-[4/3] w-full object-cover"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-low px-4 py-3">
              <span className="text-label-lg text-base-content">Price per kg</span>
              <PriceLabel category={selectedCategory} />
            </div>

            <div className="flex flex-col gap-1.5">
              <h4 className="text-title-md text-base-content">Description</h4>
              <p className="whitespace-pre-line text-pretty text-body-md text-on-surface-variant">
                {selectedCategory.description}
              </p>
            </div>

            <div className="flex flex-col gap-2">
              <h4 className="text-title-md text-base-content">Examples of accepted waste</h4>
              <ExampleList category={selectedCategory} />
            </div>

            <div className="modal-action flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-outline border-outline-variant bg-base-100 text-primary hover:bg-base-200"
                onClick={() => setSelectedCategory(null)}
              >
                Close
              </button>
              <PickupLink className="btn btn-primary gap-2">
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  local_shipping
                </span>
                Request Pickup
                <span className="sr-only"> for {selectedCategory.name}</span>
              </PickupLink>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
