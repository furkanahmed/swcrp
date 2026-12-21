"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { useActiveCategories } from "@/lib/useActiveCategories";

const SKELETON_CARDS = 4;

function CategorySkeletons() {
  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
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
            <span className="skeleton h-5 w-2/3" />
            <span className="skeleton h-4 w-full" />
            <span className="skeleton h-4 w-4/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

// Section 2: active waste categories loaded from MongoDB through GET /api/categories.
export default function HomeCategories() {
  const { categories, loading, failed, retry } = useActiveCategories();
  const reduceMotion = useReducedMotion();

  return (
    <section
      id="categories"
      className="border-t border-outline-variant bg-surface-low py-12 md:py-18"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
            Waste Categories We Collect
          </h2>
          <p className="text-pretty text-body-md text-on-surface-variant">
            Choose from the waste categories currently open for collection. Each category shows
            the price per kilogram set by our team, so you can estimate your pickup before you
            submit a request.
          </p>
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
            <button type="button" className="btn btn-outline mt-1 border-outline-variant bg-base-100 text-primary hover:bg-base-200" onClick={retry}>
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
          <>
            <motion.div
              className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4"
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
                      alt={`${category.name} waste category`}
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
                    </div>
                  </div>
                  <div className="px-5 pb-5 pt-2">
                    <Link
                      href={`/waste-categories#category-${category._id}`}
                      prefetch={false}
                      className="inline-flex items-center gap-1 rounded-sm text-label-lg text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                    >
                      Learn More
                      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                        arrow_forward
                      </span>
                      <span className="sr-only"> about {category.name}</span>
                    </Link>
                  </div>
                </article>
              ))}
            </motion.div>

            <div>
              <Link
                href="/waste-categories"
                prefetch={false}
                className="inline-flex items-center gap-1 rounded-sm text-label-lg text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                View all waste categories
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  arrow_forward
                </span>
              </Link>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
