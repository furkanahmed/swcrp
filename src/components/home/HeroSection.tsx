import Image from "next/image";
import Link from "next/link";
import PickupLink from "@/components/home/PickupLink";

export default function HeroSection() {
  return (
    <section id="home" className="bg-surface py-12 md:py-18">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="flex animate-fade-up flex-col gap-6 motion-reduce:animate-none lg:col-span-6">
          <span className="inline-flex items-center gap-2 self-start rounded-full bg-secondary-container px-3 py-1 text-label-md text-on-secondary-container">
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              eco
            </span>
            Community Waste &amp; Recycling Network
          </span>

          <h1 className="text-balance font-display text-display-lg-mobile text-base-content md:text-display-lg">
            Cleaner Neighborhoods Through Responsible Recycling
          </h1>

          <p className="max-w-prose text-pretty text-body-lg text-on-surface-variant">
            Schedule doorstep pickups, follow every request from approval to collection, and
            see how your recyclable and non-recyclable waste is processed.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <PickupLink className="btn btn-primary btn-lg h-12 gap-2 px-6 text-label-lg">
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                local_shipping
              </span>
              Request Waste Pickup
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

        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low">
            <Image
              src="/images/home-hero.jpg"
              alt="A green EcoCollect collection van collecting recycling bins along a tree-lined residential street"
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
  );
}
