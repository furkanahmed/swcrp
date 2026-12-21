import type { Metadata } from "next";
import LegalDocumentPage from "@/components/public/LegalDocumentPage";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Read how EcoCollect collects, uses and shares account, collection request, payment and recycling information.",
};

const SECTIONS = [
  {
    id: "information-we-collect",
    title: "1. Information we collect",
    paragraphs: [
      "When you create an account, we store your name, email address, phone number and account role. If you add a profile image, it is stored through our image hosting provider.",
      "When you request a pickup, we store the selected waste categories, estimated and actual weights, optional descriptions and waste images, pickup address and service area, preferred and confirmed pickup schedule, collection notes, proof images and request status updates.",
      "When you pay, Stripe processes the payment details you enter on its checkout page. EcoCollect stores Stripe session and transaction references, payment amount, payment method, payment status, failure reason and timestamps, but does not store full card details.",
    ],
  },
  {
    id: "how-we-use-information",
    title: "2. How we use information",
    bullets: [
      "Create and manage Customer, Operator and Admin accounts and keep dashboard access limited by role.",
      "Review, approve, schedule, collect and complete waste collection requests.",
      "Calculate estimated and final collection fees from saved per-kilogram prices and recorded weights.",
      "Process payments, record transactions and show payment history and in-app notifications.",
      "Record and display recyclable and non-recyclable weights and recycling summaries.",
      "Operate, maintain and troubleshoot the platform.",
    ],
  },
  {
    id: "service-providers",
    title: "3. Service providers",
    paragraphs: [
      "We rely on third-party providers to run the platform. These include our database and hosting providers, Cloudinary for uploaded images, Stripe for payment processing, and Google Gemini for the optional Customer waste assistant.",
      "Those providers process information on our behalf to deliver their part of the service. We do not list or describe every provider configuration here because hosting and service settings may change as the platform is maintained.",
    ],
  },
  {
    id: "payments",
    title: "4. Payments",
    paragraphs: [
      "Payments are handled through Stripe Checkout. EcoCollect does not receive or store your full card number. A payment is treated as completed only after the backend verifies it with Stripe.",
      "Payment records are linked to the Customer account and collection request so that payment history, receipts and recycling steps can be shown correctly.",
    ],
  },
  {
    id: "waste-assistant",
    title: "5. Waste management assistant",
    paragraphs: [
      "The waste assistant is available only to signed-in Customers. When you send a message, the conversation is sent to our AI provider to generate a reply along with the active waste category information needed to answer your question.",
      "The assistant is used for general waste and recycling guidance. It is not used to invent or share collection records, payment information or platform statistics.",
    ],
  },
  {
    id: "cookies-and-sessions",
    title: "6. Cookies and sessions",
    paragraphs: [
      "EcoCollect uses authentication cookies or session tokens to keep you signed in and to protect your dashboard. We do not use advertising trackers on the platform.",
    ],
  },
  {
    id: "your-choices",
    title: "7. Your choices and questions",
    paragraphs: [
      "You can review your profile and request information in your dashboard and update the profile details the platform allows you to change. Role and email changes are not available from the profile page.",
      "For privacy questions or to ask about information linked to your account, contact us using the details below.",
    ],
  },
  {
    id: "changes",
    title: "8. Changes to this policy",
    paragraphs: [
      "This page explains the platform's current practices in plain language. If the way EcoCollect handles information changes, this page will be updated to reflect the new practice.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalDocumentPage
      eyebrow="Privacy Policy"
      icon="privacy_tip"
      title="How EcoCollect handles your information"
      description="This policy explains what information the platform stores, why it is needed, and which services help run EcoCollect."
      lastUpdated="December 2026"
      intro="EcoCollect uses account, pickup, payment and recycling information to operate the waste collection platform. This page describes those practices in simple terms."
      sections={SECTIONS}
      contactTitle="Questions about privacy?"
      contactDescription="Reach out to the EcoCollect team and we will help with questions about this policy or the information linked to your account."
    />
  );
}
