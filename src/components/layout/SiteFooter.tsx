"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import SiteLogo from "@/components/layout/SiteLogo";
import { API_BASE_URL } from "@/lib/apiBase";
import { siteConfig } from "@/lib/siteConfig";
import type { Category } from "@/types/category";

const MAX_CATEGORY_LINKS = 6;
const COPYRIGHT_YEAR = 2026;

const footerLinkClass =
  "rounded-sm text-sm text-on-primary-container transition-colors duration-150 hover:text-primary-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-content";

function SocialIcon({ icon }: { icon: string }) {
  if (icon === "x") {
    // Current X logo (not the old Twitter bird).
    return (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    );
  }

  if (icon === "linkedin") {
    return (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    );
  }

  return (
    <svg
      className="h-4 w-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

export default function SiteFooter() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const response = await fetch(`${API_BASE_URL}/api/categories`, {
          signal: controller.signal,
        });
        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          throw new Error("Could not load categories.");
        }

        setCategories(Array.isArray(result.categories) ? result.categories : []);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, []);

  const visibleCategories = categories.slice(0, MAX_CATEGORY_LINKS);

  return (
    <footer className="border-t border-primary-container bg-primary text-primary-content">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-12 lg:px-8">
        <div className="flex flex-col gap-4 lg:col-span-3">
          <SiteLogo variant="light" size="sm" />
          <p className="max-w-xs text-pretty text-sm leading-5 text-on-primary-container">
            {siteConfig.description}
          </p>
        </div>

        <nav aria-labelledby="footer-quick-links" className="flex flex-col gap-3 lg:col-span-3">
          <h2
            id="footer-quick-links"
            className="font-title text-base font-semibold leading-6 text-primary-content"
          >
            Quick links
          </h2>
          <ul className="flex flex-col gap-2">
            {siteConfig.quickLinks.map((item) => (
              <li key={item.href}>
                <Link href={item.href} prefetch={false} className={footerLinkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-categories" className="flex flex-col gap-3 lg:col-span-3">
          <h2
            id="footer-categories"
            className="font-title text-base font-semibold leading-6 text-primary-content"
          >
            Waste Categories
          </h2>
          <ul className="flex flex-col gap-2">
            {loading ? (
              <li role="status" aria-label="Loading waste categories" aria-busy="true">
                <span className="skeleton block h-4 w-32 bg-primary-container" />
                <span className="skeleton mt-2 block h-4 w-40 bg-primary-container" />
                <span className="skeleton mt-2 block h-4 w-28 bg-primary-container" />
              </li>
            ) : visibleCategories.length > 0 && !failed ? (
              <>
                {visibleCategories.map((category) => (
                  <li key={category._id}>
                    <Link
                      href={`/waste-categories#category-${category._id}`}
                      prefetch={false}
                      className={footerLinkClass}
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
                {categories.length > MAX_CATEGORY_LINKS && (
                  <li>
                    <Link href="/waste-categories" prefetch={false} className={footerLinkClass}>
                      View all categories
                    </Link>
                  </li>
                )}
              </>
            ) : (
              <li>
                <Link href="/waste-categories" prefetch={false} className={footerLinkClass}>
                  View all waste categories
                </Link>
              </li>
            )}
          </ul>
        </nav>

        <div className="flex flex-col gap-4 lg:col-span-3">
          <h2 className="font-title text-base font-semibold leading-6 text-primary-content">
            Contact Us
          </h2>
          <div className="flex flex-col gap-2">
            <a
              href={`mailto:${siteConfig.contact.email}`}
              className={`inline-flex items-center gap-2 ${footerLinkClass}`}
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                mail
              </span>
              <span>{siteConfig.contact.email}</span>
            </a>
            <a
              href={siteConfig.contact.phoneHref}
              className={`inline-flex items-center gap-2 tabular-nums ${footerLinkClass}`}
            >
              <span className="material-symbols-outlined text-lg" aria-hidden="true">
                call
              </span>
              <span>{siteConfig.contact.phone}</span>
            </a>
          </div>

          <ul className="flex items-center gap-3 pt-1">
            {siteConfig.socialLinks.map((social) => (
              <li key={social.label}>
                <a
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${siteConfig.name} on ${social.label}`}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-primary-container text-primary-content transition-colors duration-150 hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-content"
                >
                  <SocialIcon icon={social.icon} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-primary-container">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1">
            <p className="text-sm text-on-primary-container">
              © {COPYRIGHT_YEAR} {siteConfig.name}. All rights reserved.
            </p>
            {siteConfig.legalLinks.map((item) => (
              <Link key={item.href} href={item.href} prefetch={false} className={footerLinkClass}>
                {item.label}
              </Link>
            ))}
          </div>
          <p className="text-sm text-on-primary-container">Community Waste &amp; Recycling Platform</p>
        </div>
      </div>
    </footer>
  );
}
