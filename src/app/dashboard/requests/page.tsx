"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import NotificationBell from "@/components/notifications/NotificationBell";
import TablePagination from "@/components/ui/TablePagination";
import { apiFetch } from "@/lib/api";
import {
  REQUEST_STATUS_OPTIONS,
  requestStatusBadgeClass,
  requestStatusLabel,
} from "@/lib/requestStatus";
import {
  formatDateOnly,
  formatMoney,
  timeSlotLabel,
} from "@/lib/requestValidation";
import type { Pagination } from "@/types/pagination";
import type { RequestListItem } from "@/types/request";

const PAGE_SIZE = 10;

const EMPTY_PAGINATION: Pagination = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
};

function RequestTableSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-label="Loading collection requests" aria-busy="true">
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {Array.from({ length: 7 }, (_, cell) => (
            <div key={cell} className="skeleton h-6 w-full" />
          ))}
        </div>
      ))}
    </div>
  );
}

export default function CustomerRequestsPage() {
  const [requests, setRequests] = useState<RequestListItem[]>([]);
  const [pagination, setPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      setLoadError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
          sort,
        });
        if (search.trim()) params.set("search", search.trim());
        if (status !== "all") params.set("status", status);

        const response = await apiFetch(`/api/requests?${params.toString()}`);
        const result = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok || !result?.success) {
          throw new Error(result?.message ?? "Could not load your requests. Please try again.");
        }

        setRequests(result.requests as RequestListItem[]);
        setPagination(result.pagination as Pagination);
      } catch (error) {
        if (cancelled) return;
        setRequests([]);
        setLoadError(
          error instanceof Error ? error.message : "Could not load your requests. Please try again."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [page, search, status, sort, refreshKey]);

  function retry() {
    setRefreshKey((key) => key + 1);
  }

  function clearFilters() {
    setSearch("");
    setStatus("all");
    setSort("newest");
    setPage(1);
  }

  const hasFilters = search.trim() !== "" || status !== "all";

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Customer
            </p>
            <h1 className="mt-1 text-2xl font-semibold">My Collection Requests</h1>
            <p className="mt-1 text-sm text-base-content/70">
              Review request progress, pickup details, and payment status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:self-start">
            <Link href="/dashboard" prefetch={false} className="btn btn-outline btn-sm">
              Back to dashboard
            </Link>
            <Link href="/dashboard/payments" prefetch={false} className="btn btn-outline btn-sm">
              Payment history
            </Link>
            <Link href="/dashboard/request-pickup" prefetch={false} className="btn btn-primary btn-sm">
              Request pickup
            </Link>
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {loadError && (
          <div role="alert" className="alert alert-error mb-4">
            <span className="flex-1">{loadError}</span>
            <button type="button" className="btn btn-sm btn-outline" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        <section className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body p-0">
            <div className="flex flex-col gap-4 border-b border-base-300 p-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Your requests</h2>
                <p className="text-sm text-base-content/70">
                  {pagination.total} {pagination.total === 1 ? "request" : "requests"} found
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="request-search" className="mb-1 block text-sm font-medium">
                    Request number
                  </label>
                  <input
                    id="request-search"
                    type="search"
                    className="input w-full"
                    value={search}
                    placeholder="Search request number"
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <div>
                  <label htmlFor="request-status" className="mb-1 block text-sm font-medium">
                    Request status
                  </label>
                  <select
                    id="request-status"
                    className="select w-full"
                    value={status}
                    onChange={(event) => {
                      setStatus(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All statuses</option>
                    {REQUEST_STATUS_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {requestStatusLabel(option)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="request-sort" className="mb-1 block text-sm font-medium">
                    Request date
                  </label>
                  <select
                    id="request-sort"
                    className="select w-full"
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value as "newest" | "oldest");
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
              <div className="flex items-center justify-between gap-3 border-b border-base-300 px-4 py-2">
                <p className="text-sm text-base-content/70">Filters are applied to your request list.</p>
                <button type="button" className="btn btn-ghost btn-xs" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            )}

            {loading ? (
              <RequestTableSkeleton />
            ) : loadError ? null : requests.length === 0 ? (
              <div className="px-4 py-14 text-center">
                <h3 className="text-lg font-semibold">
                  {hasFilters ? "No requests match those filters" : "No collection requests yet"}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-base-content/70">
                  {hasFilters
                    ? "Try changing the request number or status filter."
                    : "Start by requesting a waste pickup. Your requests and their progress will appear here."}
                </p>
                {hasFilters ? (
                  <button type="button" className="btn btn-outline btn-sm mt-4" onClick={clearFilters}>
                    Clear filters
                  </button>
                ) : (
                  <Link href="/dashboard/request-pickup" className="btn btn-primary btn-sm mt-4">
                    Request pickup
                  </Link>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <caption className="sr-only">Your waste collection requests</caption>
                  <thead>
                    <tr>
                      <th scope="col">Request</th>
                      <th scope="col">Categories</th>
                      <th scope="col">Pickup date</th>
                      <th scope="col">Fee</th>
                      <th scope="col">Request status</th>
                      <th scope="col">Payment</th>
                      <th scope="col">Created</th>
                      <th scope="col">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requests.map((request) => (
                      <tr key={request._id}>
                        <th scope="row" className="font-mono text-sm">
                          {request.requestNumber}
                        </th>
                        <td>
                          <ul className="min-w-36 space-y-1">
                            {request.categories.map((category) => (
                              <li key={category.category}>{category.name}</li>
                            ))}
                          </ul>
                        </td>
                        <td className="min-w-36">
                          {formatDateOnly(request.scheduledDate ?? request.preferredDate)}
                          <span className="block text-xs text-base-content/70">
                            {timeSlotLabel(
                              request.scheduledDate
                                ? request.scheduledTimeSlot
                                : request.preferredTimeSlot
                            )}
                          </span>
                        </td>
                        <td className="whitespace-nowrap">
                          {request.finalFee !== null
                            ? `Final: ${formatMoney(request.finalFee)}`
                            : `Estimated: ${formatMoney(request.estimatedFee)}`}
                        </td>
                        <td>
                          <span className={`badge ${requestStatusBadgeClass(request.status)}`}>
                            {requestStatusLabel(request.status)}
                          </span>
                        </td>
                        <td>
                          <span className={`badge ${requestStatusBadgeClass(request.paymentStatus)}`}>
                            {requestStatusLabel(request.paymentStatus)}
                          </span>
                        </td>
                        <td className="whitespace-nowrap">{formatDateOnly(request.createdAt)}</td>
                        <td>
                          <Link
                            href={`/dashboard/requests/${request._id}`}
                            className="btn btn-ghost btn-xs"
                            aria-label={`View details for ${request.requestNumber}`}
                          >
                            View details
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loadError && !loading && requests.length > 0 && (
              <TablePagination
                page={pagination.page}
                limit={pagination.limit}
                total={pagination.total}
                totalPages={pagination.totalPages}
                itemLabel="requests"
                loading={loading}
                onPageChange={setPage}
              />
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
