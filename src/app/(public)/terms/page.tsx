import type { Metadata } from "next";
import LegalDocumentPage from "@/components/public/LegalDocumentPage";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description:
    "Read the plain-language terms for using EcoCollect accounts, waste collection requests, payments and recycling records.",
};

const SECTIONS = [
  {
    id: "using-ecocollect",
    title: "1. Using EcoCollect",
    paragraphs: [
      "These terms describe how the EcoCollect platform works and what is expected from people who use it. By creating an account or using the platform, you agree to use it lawfully and provide accurate information.",
      "You are responsible for keeping your login details secure and for activity carried out through your account. Contact us if you believe someone else has accessed your account.",
    ],
  },
  {
    id: "accounts-and-roles",
    title: "2. Accounts and roles",
    bullets: [
      "Public registration creates Customer accounts only.",
      "Operator accounts are created by an Admin, and Admin accounts are created through the platform's secure setup process.",
      "Customers, Operators and Admins see different dashboards based on their role.",
      "Users must not attempt to access another role's dashboard or another user's records, change their own role, or share their account with others.",
    ],
  },
  {
    id: "collection-requests",
    title: "3. Collection requests and scheduling",
    paragraphs: [
      "A Customer submits a request by selecting active waste categories, entering estimated weights, choosing an active service area and providing pickup details. Submitting a request does not mean it has been approved.",
      "An Admin reviews the request and may approve it and assign an Operator, reject it with a reason, or cancel it before collection starts. An assigned Operator confirms the pickup schedule, collects the waste, and records actual weights, optional collection notes and optional proof images.",
      "Customers can cancel a request only while it is REQUESTED, APPROVED or SCHEDULED. After collection starts, cancellation is no longer available from the Customer dashboard.",
    ],
  },
  {
    id: "pricing-and-payment",
    title: "4. Pricing, fees and payment",
    bullets: [
      "Each active waste category shows its current price per kilogram.",
      "The estimated fee uses the current price at submission and the Customer's estimated weights.",
      "The final fee is calculated by the backend as the sum of actual collected weight multiplied by the saved unit price for each category.",
      "Payment is requested only after the final fee is confirmed. Payments are processed through Stripe Checkout, and a request becomes PAID only after server-side verification.",
      "If a payment fails or is cancelled, it does not mark the request as paid, and the Customer can retry payment.",
      "Operators cannot change unit prices or enter a manual final fee.",
    ],
  },
  {
    id: "recycling-and-completion",
    title: "5. Recycling records and completion",
    paragraphs: [
      "After successful payment, an Operator records how each category was processed, including recyclable weight, non-recyclable weight, an optional active recycling center and processing notes.",
      "Recyclable weight plus non-recyclable weight must equal the actual collected weight for that category. A request can be marked COMPLETED only after every selected category has a processed recycling record.",
    ],
  },
  {
    id: "acceptable-use",
    title: "6. Acceptable use",
    bullets: [
      "Request only waste that fits an active category and follow reasonable instructions from the collection team.",
      "Do not misuse the platform, submit false or misleading information, upload harmful content, or interfere with the service.",
      "Do not attempt to access dashboards, requests, payments or notifications that belong to another account.",
    ],
  },
  {
    id: "changes-and-contact",
    title: "7. Changes and contact",
    paragraphs: [
      "EcoCollect may update features and these terms as the platform changes. The latest version will be shown on this page.",
      "For questions about these terms or your account, contact us using the details below.",
    ],
  },
];

export default function TermsPage() {
  return (
    <LegalDocumentPage
      eyebrow="Terms and Conditions"
      icon="description"
      title="Terms for using EcoCollect"
      description="A plain-language summary of how accounts, collection requests, fees, payments and recycling records work on the platform."
      lastUpdated="December 2026"
      intro="These terms explain the current rules of the EcoCollect platform, including the collection workflow, fee calculation and payment steps."
      sections={SECTIONS}
      contactTitle="Questions about these terms?"
      contactDescription="Contact the EcoCollect team if anything on this page is unclear or if you need help with a request."
    />
  );
}
