"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import TablePagination from "@/components/ui/TablePagination";
import { apiFetch } from "@/lib/api";
import { formatDateOnly } from "@/lib/requestValidation";
import {
  REQUEST_STATUS_OPTIONS,
  requestStatusBadgeClass,
  requestStatusLabel,
} from "@/lib/requestStatus";
import type { OperatorRequestListItem } from "@/types/operator";
import type { Pagination } from "@/types/pagination";

const PAGE_SIZE = 10;
const EMPTY_PAGINATION: Pagination = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
};

export default function OperatorRequestsPage() {
  const [requests, setRequests] = useState<OperatorRequestListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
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

        const response = await apiFetch(
          `/api/operator/requests?${params.toString()}`
        );
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.success) {
          throw new Error(
            result?.message ?? "Could not load assigned collection requests."
          );
        }
        setRequests(result.requests as OperatorRequestListItem[]);
        setPagination(result.pagination as Pagination);
      } catch (loadError) {
        if (!cancelled) {
          setRequests([]);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load assigned collection requests."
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
  }, [page, search, status, sort]);

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setSort("newest");
    setPage(1);
  }

  const hasFilters = search.trim() !== "" || status !== "all";

  return (
    <main className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Operator
            </p>
            <NotificationBell />
          </div>
          <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
            <h1 className="text-2xl font-semibold">My Assigned Requests</h1>
            <Link className="link text-sm" href="/operator/recycling">
              Recycling queue →
            </Link>
          </div>
          <p className="mt-1 text-sm text-base-content/70">
            Schedule and collect only the requests assigned to you.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div role="alert" className="alert alert-error mb-4">
            <span>{error}</span>
          </div>
        )}

        <section className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body p-0">
            <div className="flex flex-col gap-4 border-b border-base-300 p-4 xl:flex-row xl:items-end xl:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Assigned requests</h2>
                <p className="text-sm text-base-content/70">
                  {pagination.total} {pagination.total === 1 ? "request" : "requests"}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="operator-request-search" className="mb-1 block text-sm font-medium">
                    Search
                  </label>
                  <input
                    id="operator-request-search"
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
                  <label htmlFor="operator-request-status" className="mb-1 block text-sm font-medium">
                    Status
                  </label>
                  <select
                    id="operator-request-status"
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
                  <label htmlFor="operator-request-sort" className="mb-1 block text-sm font-medium">
                    Sort
                  </label>
                  <select
                    id="operator-request-sort"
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
              <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading assigned requests">
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={index} className="h-12 skeleton" />
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <h3 className="font-semibold">No assigned requests found</h3>
                <p className="mt-1 text-sm text-base-content/70">
                  Requests assigned to you will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Request</th>
                        <th>Customer</th>
                        <th>Pickup</th>
                        <th>Categories / weight</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {requests.map((request) => (
                        <tr key={request._id}>
                          <td>
                            <span className="font-mono font-semibold">{request.requestNumber}</span>
                            <p className="text-xs text-base-content/60">
                              {formatDateOnly(request.createdAt)}
                            </p>
                          </td>
                          <td>
                            <p className="font-medium">{request.customer?.name ?? "Unknown"}</p>
                            <p className="text-xs text-base-content/60">
                              {request.customer?.phone || "No phone"}
                            </p>
                          </td>
                          <td>
                            <p className="max-w-48">{request.pickupAddress}</p>
                            <p className="text-xs text-base-content/60">
                              {formatDateOnly(request.preferredDate)} · {request.preferredTimeSlot}
                            </p>
                          </td>
                          <td>
                            <p className="font-medium">{request.totalEstimatedWeight} kg estimated</p>
                            {request.totalActualWeight !== null && (
                              <p className="text-xs text-base-content/60">
                                {request.totalActualWeight} kg collected
                              </p>
                            )}
                          </td>
                          <td>
                            <span className={`badge ${requestStatusBadgeClass(request.status)}`}>
                              {requestStatusLabel(request.status)}
                            </span>
                          </td>
                          <td>
                            <Link
                              className="btn btn-sm btn-primary"
                              href={`/operator/requests/${request._id}`}
                            >
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <TablePagination
                  page={pagination.page}
                  limit={pagination.limit}
                  total={pagination.total}
                  totalPages={pagination.totalPages}
                  itemLabel="assigned requests"
                  loading={loading}
                  onPageChange={setPage}
                />
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
