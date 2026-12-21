const STEPS = [
  {
    icon: "edit_note",
    title: "Submit a Request",
    text: "Choose your waste categories, add estimated weights, and tell us your pickup address, date and time slot.",
  },
  {
    icon: "fact_check",
    title: "Admin Approves",
    text: "Our team reviews the request, then approves it and assigns an operator to handle your pickup.",
  },
  {
    icon: "local_shipping",
    title: "Operator Collects",
    text: "Your operator confirms the pickup schedule, collects the waste, and records the actual weight for each category.",
  },
  {
    icon: "payments",
    title: "Customer Pays",
    text: "The final fee is calculated from the actual weight and your saved prices. Review it and pay securely online.",
  },
  {
    icon: "compost",
    title: "Sorted & Recycled",
    text: "Recyclable and non-recyclable weights are recorded for every category and shown in your request details.",
  },
];

// Section 4: How It Works — the five collection steps with simple illustrations (icons).
export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      className="border-t border-outline-variant bg-surface-low py-12 md:py-18"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
            How It Works
          </h2>
          <p className="text-pretty text-body-md text-on-surface-variant">
            Five simple steps take your waste from your doorstep to sorting and recycling.
          </p>
        </div>

        <ol className="grid grid-cols-1 items-stretch gap-6 md:grid-cols-3 lg:grid-cols-5">
          {STEPS.map((step, index) => {
            const isLastStep = index === STEPS.length - 1;
            return (
              <li
                key={step.title}
                className="flex h-full flex-col gap-4 rounded-xl border border-outline-variant bg-base-100 p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono text-mono-sm tabular-nums ${
                      isLastStep
                        ? "bg-tertiary text-base-100"
                        : "bg-primary text-primary-content"
                    }`}
                  >
                    {index + 1}
                  </span>
                  <span
                    className={`material-symbols-outlined text-title-lg ${
                      isLastStep ? "text-tertiary" : "text-primary"
                    }`}
                    aria-hidden="true"
                  >
                    {step.icon}
                  </span>
                </div>
                <div className="flex flex-col gap-2">
                  <h3 className="text-title-md text-base-content">{step.title}</h3>
                  <p className="text-pretty text-body-sm text-on-surface-variant">{step.text}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
