"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import DashboardPageHeader from "@/components/dashboard/DashboardPageHeader";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/requestValidation";
import type { AdminOverview } from "@/types/admin";

const AdminDashboardCharts = dynamic(
  () => import("@/components/admin/AdminDashboardCharts"),
  { ssr: false, loading: DashboardChartsSkeleton }
);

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

function DashboardChartsSkeleton() {
  return (
    <div className="grid gap-6 lg:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body">
            <div className="skeleton h-5 w-48" />
            <div className="skeleton mt-5 h-64 w-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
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
        const response = await apiFetch("/api/admin/requests/overview");
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.success) {
          throw new Error(result?.message ?? "Could not load the admin dashboard.");
        }
        setOverview(result.overview as AdminOverview);
        setMonths(lastSixMonths());
      } catch (loadError) {
        if (!cancelled) {
          setOverview(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load the admin dashboard."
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
        { label: "Total Customers", value: overview.totalCustomers, icon: "group" },
        { label: "Total Operators", value: overview.totalOperators, icon: "engineering" },
        { label: "Total Collection Requests", value: overview.totalCollectionRequests, icon: "assignment" },
        { label: "Pending Requests", value: overview.pendingRequests, icon: "pending_actions" },
        { label: "Scheduled Pickups", value: overview.scheduledPickups, icon: "calendar_month" },
        { label: "Completed Requests", value: overview.completedRequests, icon: "task_alt" },
        { label: "Total Waste Collected", value: `${overview.totalWasteCollected.toFixed(3)} kg`, icon: "local_shipping" },
        { label: "Total Recycled Waste", value: `${overview.totalRecycledWaste.toFixed(3)} kg`, icon: "recycling" },
        { label: "Total Revenue", value: formatMoney(overview.totalRevenue), icon: "payments" },
      ]
    : [];

  return (
    <>
      <DashboardPageHeader
        title="Dashboard Overview"
        description="Platform-wide collection, payment and recycling statistics."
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {Array.from({ length: 9 }, (_, index) => (
              <div key={index} className="card border border-base-300 bg-base-100 p-5">
                <div className="skeleton h-4 w-32" />
                <div className="skeleton mt-4 h-8 w-20" />
              </div>
            ))}
          </div>
        ) : overview ? (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Admin summary">
              {cards.map((card) => (
                <div key={card.label} className="card border border-base-300 bg-base-100 shadow-sm">
                  <div className="card-body p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-base-content/70">{card.label}</p>
                      <span className="material-symbols-outlined text-primary" aria-hidden="true">
                        {card.icon}
                      </span>
                    </div>
                    <p className="mt-3 font-mono text-2xl font-semibold">{card.value}</p>
                  </div>
                </div>
              ))}
            </section>

            <section
              ref={chartSectionRef}
              aria-label="Admin dashboard charts"
            >
              {shouldLoadCharts ? (
                <AdminDashboardCharts overview={overview} months={months} />
              ) : (
                <DashboardChartsSkeleton />
              )}
            </section>

            <section className="card border border-base-300 bg-base-100 shadow-sm" aria-label="Recycling center performance">
              <div className="card-body">
                <h2 className="text-lg font-semibold">Recycling Center Performance</h2>
                <p className="text-sm text-base-content/70">Recycled and non-recycled weights from recycling records.</p>
                {overview.recyclingCenterPerformance.length === 0 ? (
                  <p className="mt-6 text-center text-sm text-base-content/70">No recycling center records yet.</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Center</th>
                          <th>Recyclable kg</th>
                          <th>Non-Recyclable kg</th>
                          <th>Records</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overview.recyclingCenterPerformance.map((center) => (
                          <tr key={center.center}>
                            <td>{center.center}</td>
                            <td>{center.recyclableWeight.toFixed(3)}</td>
                            <td>{center.nonRecyclableWeight.toFixed(3)}</td>
                            <td>{center.recordCount}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </>
        ) : null}
      </div>
    </>
  );
}
