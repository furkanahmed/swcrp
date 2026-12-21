import type { Metadata } from "next";
import ServicesContent from "@/components/services/ServicesContent";

export const metadata: Metadata = {
  title: "Our Services",
  description:
    "Explore EcoCollect waste collection services: doorstep pickups, per-kilogram pricing, sorting and recycling records, and secure online payment.",
};

export default function ServicesPage() {
  return <ServicesContent />;
}
