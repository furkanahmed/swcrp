import type { Metadata } from "next";
import WasteCategoriesContent from "@/components/categories/WasteCategoriesContent";

export const metadata: Metadata = {
  title: "Waste Categories",
  description:
    "Browse active EcoCollect waste categories, examples of accepted waste and the current price per kilogram, then request a pickup.",
};

export default function WasteCategoriesPage() {
  return <WasteCategoriesContent />;
}
