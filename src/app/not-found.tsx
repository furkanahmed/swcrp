import type { Metadata } from "next";
import StatusPage from "@/components/ui/StatusPage";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you are looking for does not exist or may have moved.",
};

export default function NotFound() {
  return (
    <StatusPage
      code="404"
      icon="search_off"
      eyebrow="Page not found"
      title="We couldn't find that page"
      description="The link may be broken or the page may have moved. Check the address or head back to a familiar page."
      actions={[
        { href: "/", label: "Back to home", primary: true },
        { href: "/services", label: "Explore services" },
        { href: "/waste-categories", label: "View waste categories" },
      ]}
    />
  );
}
