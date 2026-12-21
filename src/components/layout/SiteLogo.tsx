import Link from "next/link";
import { siteConfig } from "@/lib/siteConfig";

interface SiteLogoProps {
  variant?: "dark" | "light";
  size?: "md" | "sm";
  onClick?: () => void;
}

// Shared EcoCollect logo used by the public navbar and footer.
export default function SiteLogo({
  variant = "dark",
  size = "md",
  onClick,
}: SiteLogoProps) {
  const markTone =
    variant === "light"
      ? "bg-base-100 text-primary"
      : "bg-primary text-primary-content";
  const textTone =
    variant === "light" ? "text-primary-content" : "text-base-content";
  const focusTone =
    variant === "light"
      ? "focus-visible:ring-primary-content focus-visible:ring-offset-primary"
      : "focus-visible:ring-primary focus-visible:ring-offset-surface";
  const markSize = size === "sm" ? "h-9 w-9" : "h-10 w-10";
  const iconSize = size === "sm" ? "h-5 w-5" : "h-6 w-6";

  return (
    <Link
      href="/"
      onClick={onClick}
      prefetch={false}
      aria-label={`${siteConfig.name} home`}
      className={`inline-flex shrink-0 items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${focusTone}`}
    >
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded ${markSize} ${markTone}`}
      >
        <svg
          className={iconSize}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M7 19H4.815a1.83 1.83 0 0 1-1.57-.881 1.785 1.785 0 0 1-.004-1.784L7.196 9.5" />
          <path d="M11 19h8.203a1.83 1.83 0 0 0 1.556-.89 1.784 1.784 0 0 0 0-1.775l-1.226-2.12" />
          <path d="m14 16-3 3 3 3" />
          <path d="M8.293 13.596 7.196 9.5 3.1 10.598" />
          <path d="m9.344 5.811 1.093-1.892A1.83 1.83 0 0 1 11.985 3a1.784 1.784 0 0 1 1.546.888l3.943 6.843" />
          <path d="m13.378 9.633 4.096 1.098 1.097-4.096" />
        </svg>
      </span>
      <span
        className={`font-display text-2xl font-semibold leading-7 ${textTone}`}
      >
        {siteConfig.name}
      </span>
    </Link>
  );
}
