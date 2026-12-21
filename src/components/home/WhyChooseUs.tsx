const BENEFITS = [
  {
    icon: "fact_check",
    title: "Reviewed by Our Team",
    text: "Every request is checked by our team and assigned to an operator before a pickup is scheduled.",
  },
  {
    icon: "schedule",
    title: "Pickup Windows That Suit You",
    text: "Pick a preferred date and one of five two-hour time slots when you submit your request.",
  },
  {
    icon: "recycling",
    title: "Sorting You Can Follow",
    text: "After a paid pickup, recyclable and non-recyclable weights are recorded for every category and shown in your request details.",
  },
  {
    icon: "payments",
    title: "Pay for What Is Collected",
    text: "See an estimated fee upfront from current per-kg prices. Your final fee is based on the actual weight recorded at pickup.",
  },
];

// Section 3: Why Choose Us.
export default function WhyChooseUs() {
  return (
    <section
      id="why-choose-us"
      className="border-t border-outline-variant bg-surface py-12 md:py-18"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
            Why Choose Us
          </h2>
          <p className="text-pretty text-body-md text-on-surface-variant">
            Built for households and local businesses that want dependable collection and a
            clear record of what happens to their waste.
          </p>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((benefit) => (
            <article
              key={benefit.title}
              className="flex h-full flex-col gap-4 rounded-xl border border-outline-variant bg-base-100 p-6"
            >
              <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
                <span className="material-symbols-outlined text-headline-md" aria-hidden="true">
                  {benefit.icon}
                </span>
              </span>
              <div className="flex flex-col gap-2">
                <h3 className="text-title-lg text-base-content">{benefit.title}</h3>
                <p className="text-pretty text-body-md text-on-surface-variant">{benefit.text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
