import Image from "next/image";

const TIPS = [
  {
    icon: "water_drop",
    title: "Rinse containers before binning",
    text: "A quick rinse keeps food residue from spoiling cleaner materials that are collected in the same pickup.",
  },
  {
    icon: "bolt",
    title: "Give aluminium a second life",
    text: "Recycling aluminium uses far less energy than refining new metal from raw ore, so keep cans and foil clean and separate.",
  },
  {
    icon: "inventory_2",
    title: "Flatten cardboard boxes",
    text: "Broken-down boxes take up less room in the collection load and are quicker to sort at the recycling stage.",
  },
];

// Section 5: Recycling Awareness.
export default function RecyclingAwareness() {
  return (
    <section
      id="awareness"
      className="border-t border-outline-variant bg-surface py-12 md:py-18"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-low">
            <Image
              src="/images/home-recycling.jpg"
              alt="A material recovery facility with organised bales of sorted paper, cardboard and containers ready for recycling"
              width={1200}
              height={896}
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-6">
          <div className="flex flex-col gap-3">
            <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
              Recycling Awareness
            </h2>
            <p className="text-pretty text-body-md text-on-surface-variant">
              Small sorting habits at home make a big difference to how much material can
              actually be recycled.
            </p>
          </div>

          <ul className="flex flex-col gap-4">
            {TIPS.map((tip) => (
              <li
                key={tip.title}
                className="flex items-start gap-4 rounded-xl border border-outline-variant bg-surface-low p-4"
              >
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-tertiary-container text-on-tertiary-container">
                  <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                    {tip.icon}
                  </span>
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="text-title-md text-base-content">{tip.title}</h3>
                  <p className="text-pretty text-body-sm text-on-surface-variant">{tip.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
