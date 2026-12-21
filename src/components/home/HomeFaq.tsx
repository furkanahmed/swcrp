const FAQS = [
  {
    question: "How do I request a waste pickup?",
    answer:
      "Create a free account, then open Request Waste Pickup from your dashboard. Choose one or more waste categories, add estimated weights, select your pickup area, and tell us your preferred date and time slot. After you submit, you get a unique request number to track it with.",
  },
  {
    question: "How is the collection fee calculated?",
    answer:
      "The review step shows an estimated fee using the current price per kilogram for each category. When the operator collects your waste, they record the actual weight, and the final fee is calculated as the actual weight multiplied by the price saved on your request.",
  },
  {
    question: "When do I pay?",
    answer:
      "After the operator records the collected weight, your request moves to Awaiting Payment. Open the request from your dashboard and choose Pay Now to pay securely through Stripe. If a payment fails or is cancelled, you can retry it from the same request.",
  },
  {
    question: "Can I cancel a request?",
    answer:
      "Yes. You can cancel a request while its status is Requested, Approved, or Scheduled — before the operator collects the waste. Once collection has started, the request can no longer be cancelled.",
  },
  {
    question: "How do I know my waste was recycled?",
    answer:
      "Once your payment is confirmed, the operator records the recyclable and non-recyclable weight for every category, along with the recycling center where it was taken. When the request is completed, the recycling summary appears in your request details.",
  },
  {
    question: "Which areas do you serve?",
    answer:
      "Pickup areas are managed by our team and appear in the Request Waste Pickup form only while they are active. If your area is not listed, contact us and we will let you know when it becomes available.",
  },
];

function ChevronIcon() {
  return (
    <svg
      className="h-5 w-5 shrink-0 text-primary transition-transform duration-150 group-open:rotate-180"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

// Additional section 1: Frequently Asked Questions (works without JavaScript).
export default function HomeFaq() {
  return (
    <section id="faq" className="border-t border-outline-variant bg-surface-low py-12 md:py-18">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-4 sm:px-6 lg:px-8">
        <div className="flex max-w-2xl flex-col gap-3">
          <h2 className="text-balance text-headline-lg-mobile text-base-content md:text-headline-lg">
            Frequently Asked Questions
          </h2>
          <p className="text-pretty text-body-md text-on-surface-variant">
            Quick answers about pickups, pricing, payments, and recycling.
          </p>
        </div>

        <div className="max-w-3xl divide-y divide-outline-variant overflow-hidden rounded-xl border border-outline-variant bg-base-100">
          {FAQS.map((item) => (
            <details key={item.question} className="group px-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-sm py-4 text-title-md text-base-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
                <span>{item.question}</span>
                <ChevronIcon />
              </summary>
              <p className="pb-5 pr-8 text-body-md text-on-surface-variant">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
