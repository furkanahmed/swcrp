// One place for EcoCollect brand, navigation, and placeholder contact details.
// Replace the placeholder contact email, phone, and social URLs with real ones
// when they are available.
export const siteConfig = {
  name: "EcoCollect",
  description:
    "Connecting neighborhoods and local businesses with verified waste collection and local recycling facilities.",
  contact: {
    email: "hello@ecocollect.org",
    phone: "+1 (555) 234-8910",
    phoneHref: "tel:+15552348910",
  },
  navItems: [
    { label: "Home", href: "/" },
    { label: "About Us", href: "/about" },
    { label: "Services", href: "/services" },
    { label: "Categories", href: "/waste-categories" },
  ],
  legalLinks: [
    { label: "Privacy Policy", href: "/privacy-policy" },
    { label: "Terms and Conditions", href: "/terms" },
  ],
  quickLinks: [
    { label: "Home", href: "/" },
    { label: "About Us", href: "/about" },
    { label: "Services", href: "/services" },
    { label: "Categories", href: "/waste-categories" },
    { label: "Login", href: "/login" },
    { label: "Register", href: "/register" },
  ],
  socialLinks: [
    {
      label: "X",
      href: "https://x.com/ecocollect",
      icon: "x",
    },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/company/ecocollect",
      icon: "linkedin",
    },
    {
      label: "Instagram",
      href: "https://www.instagram.com/ecocollect",
      icon: "instagram",
    },
  ],
} as const;
