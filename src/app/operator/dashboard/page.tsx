"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { apiFetch } from "@/lib/api";
import type { OperatorOverview } from "@/types/operator";

const OperatorDashboardCharts = dynamic(
  () => import("@/components/operator/OperatorDashboardCharts"),
  { ssr: false, loading: DashboardChartsSkeleton }
);

function formatWeight(value: number): string {
  return `${value.toFixed(3)} kg`;
}

function lastSixMonths() {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1)
    );
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    return {
      month: `${date.getUTCFullYear()}-${month}`,
      label: date.toLocaleString("en", { month: "short", timeZone: "UTC" }),
    };
  });
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading operator dashboard" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }, (_, index) => (
          <div key={index} className="card border border-base-300 bg-base-100 p-5">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton mt-4 h-8 w-20" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="card border border-base-300 bg-base-100 p-5">
            <div className="skeleton h-5 w-48" />
            <div className="skeleton mt-5 h-64 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

function DashboardChartsSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className={index === 2 ? "lg:col-span-2" : ""}>
          <div className="card border border-base-300 bg-base-100 shadow-sm">
            <div className="card-body">
              <div className="skeleton h-5 w-48" />
              <div className="skeleton mt-5 h-64 w-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function OperatorDashboardPage() {
  const [overview, setOverview] = useState<OperatorOverview | null>(null);
  const [months, setMonths] = useState<{ month: string; label: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [shouldLoadCharts, setShouldLoadCharts] = useState(false);
  const chartSectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = chartSectionRef.current;
    if (!section) return;

    if (typeof IntersectionObserver === "undefined") {
      const timeoutId = window.setTimeout(() => setShouldLoadCharts(true), 0);
      return () => window.clearTimeout(timeoutId);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShouldLoadCharts(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" }
    );

    observer.observe(section);
    return () => observer.disconnect();
  }, [overview]);

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      setLoading(true);
      setError("");
      try {
        const response = await apiFetch("/api/operator/requests/overview");
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.success) {
          throw new Error(result?.message ?? "Could not load your dashboard.");
        }
        setOverview(result.overview as OperatorOverview);
        setMonths(lastSixMonths());
      } catch (loadError) {
        if (!cancelled) {
          setOverview(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your dashboard."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadOverview();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const cards = overview
    ? [
        { label: "Total Assigned Requests", value: overview.totalAssignedRequests, icon: "assignment" },
        { label: "New Assigned Requests", value: overview.newAssignedRequests, icon: "move_to_inbox" },
        { label: "Scheduled Pickups", value: overview.scheduledPickups, icon: "calendar_month" },
        { label: "Collected Requests", value: overview.collectedRequests, icon: "local_shipping" },
        { label: "Completed Requests", value: overview.completedRequests, icon: "task_alt" },
      ]
    : [];
  return (
    <>
      <DashboardPageHeader
        title="Dashboard Overview"
        description="Collection activity and waste totals for requests assigned to you."
      />
      <div className="space-y-6">
        {error && (
          <div role="alert" className="alert alert-error">
            <span className="flex-1">{error}</span>
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={() => setRefreshKey((key) => key + 1)}
            >
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <DashboardSkeleton />
        ) : overview ? (
          <>
            <section aria-label="Assigned request summary">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {cards.map((card) => (
                  <div
                    key={card.label}
                    className="card border border-base-300 bg-base-100 shadow-sm"
                  >
                    <div className="card-body p-5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium text-base-content/70">{card.label}</p>
                        <span className="material-symbols-outlined text-primary" aria-hidden="true">
                          {card.icon}
                        </span>
                      </div>
                      <p className="mt-3 font-mono text-2xl font-semibold">{card.value}</p>
                      {card.label === "New Assigned Requests" && (
                        <p className="text-xs text-base-content/60">
                          Approved and assigned by Admin
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section
              className="card border border-base-300 bg-base-100 shadow-sm"
              aria-label="Total collected waste"
            >
              <div className="card-body flex-row items-center justify-between gap-4 p-5">
                <div>
                  <p className="text-sm font-medium text-base-content/70">
                    Total Collected Waste Weight
                  </p>
                  <p className="mt-2 font-mono text-3xl font-semibold">
                    {formatWeight(overview.totalCollectedWasteWeight)}
                  </p>
                </div>
                <span className="material-symbols-outlined text-4xl text-primary" aria-hidden="true">
                  recycling
                </span>
              </div>
            </section>

            <section ref={chartSectionRef} aria-label="Collection charts">
              {shouldLoadCharts ? (
                <OperatorDashboardCharts
                  overview={overview}
                  months={months}
                  formatWeight={formatWeight}
                />
              ) : (
                <DashboardChartsSkeleton />
              )}
            </section>
          </>
        ) : null}
      </div>
    </>
  );
}
