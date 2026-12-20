"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import TablePagination from "@/components/ui/TablePagination";
import { apiFetch } from "@/lib/api";
import {
  REQUEST_STATUS_OPTIONS,
  requestStatusBadgeClass,
  requestStatusLabel,
} from "@/lib/requestStatus";
import { formatDateOnly, formatMoney } from "@/lib/requestValidation";
import type { Pagination } from "@/types/pagination";
import type { AdminRequestListItem } from "@/types/request";

const PAGE_SIZE = 10;
const PAYMENT_OPTIONS = ["UNPAID", "PENDING", "PAID", "FAILED"];
const EMPTY_PAGINATION: Pagination = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
};

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<AdminRequestListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
          sort,
        });
        if (search.trim()) params.set("search", search.trim());
        if (status !== "all") params.set("status", status);
        if (paymentStatus !== "all") params.set("paymentStatus", paymentStatus);

        const response = await apiFetch(`/api/admin/requests?${params.toString()}`);
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.success) {
          throw new Error(result?.message ?? "Could not load collection requests.");
        }
        setRequests(result.requests as AdminRequestListItem[]);
        setPagination(result.pagination as Pagination);
      } catch (loadError) {
        if (!cancelled) {
          setRequests([]);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load collection requests."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [page, search, status, paymentStatus, sort, refreshKey]);

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setPaymentStatus("all");
    setSort("newest");
    setPage(1);
  }

  const hasFilters =
    search.trim() !== "" || status !== "all" || paymentStatus !== "all";

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-7xl items-start justify-between gap-3 px-4 py-5 sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Admin
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Collection Requests</h1>
            <p className="mt-1 text-sm text-base-content/70">
              Review, approve, reject, reassign, and cancel collection requests.
            </p>
          </div>
          <NotificationBell />
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div role="alert" className="alert alert-error mb-4">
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

        <section className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body p-0">
            <div className="flex flex-col gap-4 border-b border-base-300 p-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <h2 className="text-lg font-semibold">All requests</h2>
                <p className="text-sm text-base-content/70">
                  {pagination.total} {pagination.total === 1 ? "request" : "requests"} found
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label htmlFor="admin-request-search" className="mb-1 block text-sm font-medium">
                    Search
                  </label>
                  <input
                    id="admin-request-search"
                    type="search"
                    className="input w-full"
                    placeholder="Request no. or customer"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="admin-request-status" className="mb-1 block text-sm font-medium">
                    Request status
                  </label>
                  <select
                    id="admin-request-status"
                    className="select w-full"
                    value={status}
                    onChange={(event) => {
                      setStatus(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All statuses</option>
                    {REQUEST_STATUS_OPTIONS.map((value) => (
                      <option key={value} value={value}>
                        {requestStatusLabel(value)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="admin-payment-status" className="mb-1 block text-sm font-medium">
                    Payment status
                  </label>
                  <select
                    id="admin-payment-status"
                    className="select w-full"
                    value={paymentStatus}
                    onChange={(event) => {
                      setPaymentStatus(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All payments</option>
                    {PAYMENT_OPTIONS.map((value) => (
                      <option key={value} value={value}>
                        {value}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="admin-request-sort" className="mb-1 block text-sm font-medium">
                    Sort
                  </label>
                  <select
                    id="admin-request-sort"
                    className="select w-full"
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>
                </div>
              </div>
            </div>

            {hasFilters && (
              <div className="flex justify-end border-b border-base-300 px-4 py-2">
                <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            )}

            {loading ? (
              <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading collection requests">
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={index} className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                    {Array.from({ length: 6 }, (_, cell) => (
                      <div key={cell} className="skeleton h-6 w-full" />
                    ))}
                  </div>
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-semibold">No collection requests found.</p>
                {hasFilters && (
                  <button type="button" className="btn btn-outline btn-sm mt-3" onClick={clearFilters}>
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Request</th>
                      <th>Customer</th>
                      <th>Pickup</th>
                      <th>Operator</th>
                      <th>Status</th>
                      <th>Fee</th>
                      <th className="text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr key={request._id}>
                        <td>
                          <div className="font-mono text-sm font-semibold">{request.requestNumber}</div>
                          <div className="text-xs text-base-content/60">
                            {formatDateOnly(request.createdAt)}
                          </div>
                        </td>
                        <td>
                          <div className="font-medium">{request.customer?.name ?? "Unknown customer"}</div>
                          <div className="text-xs text-base-content/60">{request.customer?.email ?? ""}</div>
                        </td>
                        <td>
                          <div>{request.areaName}</div>
                          <div className="text-xs text-base-content/60">
                            {formatDateOnly(request.preferredDate)}
                          </div>
                        </td>
                        <td>{request.assignedOperator?.name ?? "Unassigned"}</td>
                        <td>
                          <span className={`badge ${requestStatusBadgeClass(request.status)} whitespace-nowrap`}>
                            {requestStatusLabel(request.status)}
                          </span>
                          <div className="mt-1 text-xs text-base-content/60">
                            Payment: {request.paymentStatus}
                          </div>
                        </td>
                        <td>{formatMoney(request.finalFee ?? request.estimatedFee)}</td>
                        <td className="text-right">
                          <Link
                            href={`/admin/requests/${request._id}`}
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

            <TablePagination
              page={pagination.page}
              limit={pagination.limit}
              total={pagination.total}
              totalPages={pagination.totalPages}
              itemLabel="requests"
              loading={loading}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
