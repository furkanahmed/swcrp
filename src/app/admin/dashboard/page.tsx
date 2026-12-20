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
import { formatMoney } from "@/lib/requestValidation";
import type { AdminOverview } from "@/types/admin";

const CHART_COLORS = ["#003629", "#50625B", "#D97736", "#8ABDA9", "#753400"];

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
            Not enough data to display this chart yet.
          </div>
        ) : (
          children
        )}
      </div>
    </section>
  );
}

export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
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

  const requestMap = new Map(
    (overview?.monthlyCollectionRequests ?? []).map((item) => [item.month, item.value])
  );
  const revenueMap = new Map(
    (overview?.monthlyRevenue ?? []).map((item) => [item.month, item.value])
  );
  const monthlyRequestData = months.map(({ month, label }) => ({
    month: label,
    requests: requestMap.get(month) ?? 0,
  }));
  const monthlyRevenueData = months.map(({ month, label }) => ({
    month: label,
    revenue: revenueMap.get(month) ?? 0,
  }));
  const recycledData = overview
    ? [
        { name: "Recyclable", value: overview.recycledVsNonRecycled.recyclableWeight },
        { name: "Non-Recyclable", value: overview.recycledVsNonRecycled.nonRecyclableWeight },
      ]
    : [];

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

  const hasMonthlyRequests = monthlyRequestData.some((item) => item.requests > 0);
  const hasMonthlyRevenue = monthlyRevenueData.some((item) => item.revenue > 0);
  const hasRecycledData = recycledData.some((item) => item.value > 0);

  return (
    <main className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Admin
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Link className="btn btn-outline btn-sm" href="/admin/requests">
                Collection requests
              </Link>
              <Link className="btn btn-outline btn-sm" href="/admin/operators">
                Operators
              </Link>
              <NotificationBell />
            </div>
          </div>
          <h1 className="mt-2 text-2xl font-semibold">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-base-content/70">
            Platform-wide collection, payment and recycling statistics.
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

            <section className="grid gap-6 lg:grid-cols-2" aria-label="Admin dashboard charts">
              <ChartCard title="Monthly Collection Requests" description="New requests submitted over the last six months" empty={!hasMonthlyRequests}>
                <div className="h-72" role="img" aria-label="Monthly collection requests bar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyRequestData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
                      <XAxis dataKey="month" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="requests" name="Requests" fill="#003629" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard title="Monthly Revenue" description="Paid Stripe revenue over the last six months" empty={!hasMonthlyRevenue}>
                <div className="h-72" role="img" aria-label="Monthly revenue bar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyRevenueData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
                      <XAxis dataKey="month" />
                      <YAxis />
                      <Tooltip formatter={(value) => formatMoney(Number(value))} />
                      <Bar dataKey="revenue" name="Revenue" fill="#50625B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard title="Waste Category Distribution" description="Collected weight by saved category name" empty={overview.categoryDistribution.length === 0}>
                <div className="h-72" role="img" aria-label="Waste category distribution pie chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={overview.categoryDistribution} dataKey="totalWeight" nameKey="category" cx="50%" cy="50%" outerRadius="72%">
                        {overview.categoryDistribution.map((item, index) => (
                          <Cell key={item.category} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => `${Number(value).toFixed(3)} kg`} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard title="Recycled vs Non-Recycled Waste" description="Recycling record weight totals" empty={!hasRecycledData}>
                <div className="h-72" role="img" aria-label="Recycled and non-recycled waste pie chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={recycledData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="72%">
                        <Cell fill="#1B4D3E" />
                        <Cell fill="#D97736" />
                      </Pie>
                      <Tooltip formatter={(value) => `${Number(value).toFixed(3)} kg`} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard title="Collection Request Status Distribution" description="All requests grouped by current workflow status" empty={overview.statusDistribution.length === 0}>
                <div className="h-72" role="img" aria-label="Collection request status distribution bar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.statusDistribution} layout="vertical" margin={{ left: 18 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
                      <XAxis type="number" allowDecimals={false} />
                      <YAxis type="category" dataKey="status" width={130} />
                      <Tooltip />
                      <Bar dataKey="value" name="Requests" fill="#003629" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>

              <ChartCard title="Area-wise Collection Statistics" description="Actual collected weight and request count by pickup area" empty={overview.areaStats.length === 0}>
                <div className="h-72" role="img" aria-label="Area-wise collection statistics bar chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={overview.areaStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#C0C9C3" />
                      <XAxis dataKey="area" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="totalWeight" name="Collected kg" fill="#50625B" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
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
    </main>
  );
}
