"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import { apiFetch } from "@/lib/api";
import { requestStatusBadgeClass, requestStatusLabel } from "@/lib/requestStatus";
import { formatDateOnly, formatMoney } from "@/lib/requestValidation";

interface StatusOverviewItem {
  status: string;
  count: number;
}

interface RecentRequest {
  _id: string;
  requestNumber: string;
  status: string;
  paymentStatus: string;
  areaName: string;
  preferredDate: string;
  finalFee: number | null;
  estimatedFee: number;
  totalActualWeight: number | null;
  createdAt: string;
}

interface CustomerOverview {
  totalRequests: number;
  pendingRequests: number;
  scheduledPickups: number;
  completedCollections: number;
  totalWasteCollected: number;
  totalAmountPaid: number;
  statusOverview: StatusOverviewItem[];
  recentRequests: RecentRequest[];
}

function OverviewSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading dashboard" aria-busy="true">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="card border border-base-300 bg-base-100 p-5">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton mt-4 h-8 w-20" />
          </div>
        ))}
      </div>
      <div className="skeleton h-72 w-full" />
    </div>
  );
}

export default function CustomerDashboardPage() {
  const [overview, setOverview] = useState<CustomerOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadOverview() {
      setLoading(true);
      setLoadError("");
      try {
        const response = await apiFetch("/api/requests/overview");
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.success) {
          throw new Error(result?.message ?? "Could not load your dashboard.");
        }
        setOverview(result.overview as CustomerOverview);
      } catch (error) {
        if (!cancelled) {
          setOverview(null);
          setLoadError(
            error instanceof Error ? error.message : "Could not load your dashboard."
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
        { label: "Total Requests", value: String(overview.totalRequests), icon: "assignment" },
        { label: "Pending Requests", value: String(overview.pendingRequests), icon: "pending_actions" },
        { label: "Scheduled Pickups", value: String(overview.scheduledPickups), icon: "calendar_month" },
        { label: "Completed Collections", value: String(overview.completedCollections), icon: "task_alt" },
        { label: "Total Waste Collected", value: `${overview.totalWasteCollected.toFixed(3)} kg`, icon: "recycling" },
        { label: "Total Amount Paid", value: formatMoney(overview.totalAmountPaid), icon: "payments" },
      ]
    : [];
  const statusTotal = overview?.statusOverview.reduce((sum, item) => sum + item.count, 0) ?? 0;

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Customer
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Dashboard Overview</h1>
            <p className="mt-1 text-sm text-base-content/70">
              Track your collection requests, payments, and recycling activity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:self-start">
            <Link href="/dashboard/request-pickup" prefetch={false} className="btn btn-primary btn-sm">
              Request pickup
            </Link>
            <Link href="/dashboard/requests" prefetch={false} className="btn btn-outline btn-sm">
              My requests
            </Link>
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loadError && (
          <div role="alert" className="alert alert-error mb-4">
            <span className="flex-1">{loadError}</span>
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
          <OverviewSkeleton />
        ) : overview ? (
          <div className="space-y-6">
            <section aria-label="Collection summary">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {cards.map((card) => (
                  <div
                    key={card.label}
                    className="card border border-base-300 bg-base-100 shadow-sm"
                  >
                    <div className="card-body p-5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-medium text-base-content/70">{card.label}</p>
                        <span className="material-symbols-outlined text-primary" aria-hidden="true">
                          {card.icon}
                        </span>
                      </div>
                      <p className="mt-3 font-mono text-2xl font-semibold">{card.value}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-[1.4fr_0.6fr]">
              <section className="card border border-base-300 bg-base-100 shadow-sm">
                <div className="card-body p-0">
                  <div className="border-b border-base-300 p-4">
                    <h2 className="text-lg font-semibold">Recent collection requests</h2>
                    <p className="text-sm text-base-content/70">Your latest five requests</p>
                  </div>
                  {overview.recentRequests.length === 0 ? (
                    <div className="p-8 text-center">
                      <p className="font-medium">No collection requests yet</p>
                      <Link
                        href="/dashboard/request-pickup"
                        prefetch={false}
                        className="btn btn-primary btn-sm mt-4"
                      >
                        Create a request
                      </Link>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="table">
                        <thead>
                          <tr>
                            <th>Request</th>
                            <th>Status</th>
                            <th>Pickup area</th>
                            <th>Created</th>
                            <th>Amount</th>
                            <th className="text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {overview.recentRequests.map((request) => (
                            <tr key={request._id}>
                              <td className="font-mono text-sm font-semibold">{request.requestNumber}</td>
                              <td>
                                <span className={`badge ${requestStatusBadgeClass(request.status)}`}>
                                  {requestStatusLabel(request.status)}
                                </span>
                              </td>
                              <td>{request.areaName}</td>
                              <td>{formatDateOnly(request.createdAt)}</td>
                              <td>
                                {formatMoney(
                                  request.finalFee !== null
                                    ? request.finalFee
                                    : request.estimatedFee
                                )}
                              </td>
                              <td className="text-right">
                                <Link
                                  href={`/dashboard/requests/${request._id}`}
                                  prefetch={false}
                                  className="btn btn-ghost btn-sm"
                                >
                                  View
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </section>

              <section className="card border border-base-300 bg-base-100 shadow-sm">
                <div className="card-body">
                  <h2 className="text-lg font-semibold">Request status overview</h2>
                  {statusTotal === 0 ? (
                    <p className="mt-4 text-center text-sm text-base-content/70">
                      No request status data yet.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {overview.statusOverview.map((item) => {
                        const percentage = statusTotal === 0 ? 0 : (item.count / statusTotal) * 100;
                        return (
                          <div key={item.status}>
                            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                              <span>{requestStatusLabel(item.status)}</span>
                              <span className="font-mono font-semibold">{item.count}</span>
                            </div>
                            <progress
                              className="progress progress-primary h-2 w-full"
                              value={percentage}
                              max="100"
                              aria-label={`${requestStatusLabel(item.status)} ${item.count}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
