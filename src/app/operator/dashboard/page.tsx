"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import NotificationBell from "@/components/notifications/NotificationBell";
import { apiFetch } from "@/lib/api";
import type { OperatorOverview } from "@/types/operator";

const CHART_COLORS = ["#003629", "#50625B", "#D97736", "#8ABDA9", "#753400"];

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

function ChartCard({
  title,
  description,
  empty,
  children,
}: {
  title: string;
  description: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="card border border-base-300 bg-base-100 shadow-sm">
      <div className="card-body">
        <div>
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-base-content/70">{description}</p>
        </div>
        {empty ? (
          <div className="flex min-h-64 items-center justify-center text-center text-sm text-base-content/70">
            Not enough collection data to display this chart yet.
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export default function OperatorDashboardPage() {
  const [overview, setOverview] = useState<OperatorOverview | null>(null);
  const [months, setMonths] = useState<{ month: string; label: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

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

  const collectionStatsByMonth = new Map(
    (overview?.monthlyCollectionStats ?? []).map((item) => [item.month, item])
  );
  const collectionChartData = months.map(({ month, label }) => {
    const stats = collectionStatsByMonth.get(month);
    return {
      month: label,
      collected: stats?.collectedRequests ?? 0,
      completed: stats?.completedRequests ?? 0,
    };
  });
  const weightByMonth = new Map(
    (overview?.monthlyWasteWeight ?? []).map((item) => [item.month, item.totalWeight])
  );
  const wasteChartData = months.map(({ month, label }) => ({
    month: label,
    totalWeight: weightByMonth.get(month) ?? 0,
  }));

  const cards = overview
    ? [
        { label: "Total Assigned Requests", value: overview.totalAssignedRequests, icon: "assignment" },
        { label: "New Assigned Requests", value: overview.newAssignedRequests, icon: "move_to_inbox" },
        { label: "Scheduled Pickups", value: overview.scheduledPickups, icon: "calendar_month" },
        { label: "Collected Requests", value: overview.collectedRequests, icon: "local_shipping" },
        { label: "Completed Requests", value: overview.completedRequests, icon: "task_alt" },
      ]
    : [];
  const hasCollectionStats = collectionChartData.some(
    (item) => item.collected > 0 || item.completed > 0
  );
  const hasWasteStats = wasteChartData.some((item) => item.totalWeight > 0);

  return (
    <main className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Operator
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Link className="btn btn-outline btn-sm" href="/operator/requests">
                Assigned requests
              </Link>
              <Link className="btn btn-outline btn-sm" href="/operator/recycling">
                Recycling queue
              </Link>
              <NotificationBell />
            </div>
          </div>
          <h1 className="mt-2 text-2xl font-semibold">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-base-content/70">
            Collection activity and waste totals for requests assigned to you.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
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

            <section className="grid gap-6 lg:grid-cols-2" aria-label="Collection charts">
              <ChartCard
                title="Collection Statistics"
                description="Collected and completed assigned requests by collection month"
                empty={!hasCollectionStats}
              >
                <div className="h-72 min-w-0" role="img" aria-label="Monthly collection statistics bar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={collectionChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
                      <XAxis dataKey="month" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="collected" name="Collected" fill="#003629" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="completed" name="Completed" fill="#D97736" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard
                title="Waste Category Distribution"
                description="Actual collected weight by waste category"
                empty={overview.categoryDistribution.length === 0}
              >
                <div className="h-72 min-w-0" role="img" aria-label="Collected waste weight by category pie chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={overview.categoryDistribution}
                        dataKey="totalWeight"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        outerRadius="72%"
                      >
                        {overview.categoryDistribution.map((item, index) => (
                          <Cell
                            key={item.category}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatWeight(Number(value))} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <div className="lg:col-span-2">
                <ChartCard
                  title="Collected Waste Weight"
                  description="Actual waste collected each month over the last six months"
                  empty={!hasWasteStats}
                >
                  <div className="h-72 min-w-0" role="img" aria-label="Monthly collected waste weight bar chart">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={wasteChartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
                        <XAxis dataKey="month" />
                        <YAxis />
                        <Tooltip formatter={(value) => formatWeight(Number(value))} />
                        <Bar
                          dataKey="totalWeight"
                          name="Collected weight"
                          fill="#50625B"
                          radius={[4, 4, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </ChartCard>
              </div>
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}
