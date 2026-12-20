"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import TablePagination from "@/components/ui/TablePagination";
import { apiFetch } from "@/lib/api";
import { formatDateOnly } from "@/lib/requestValidation";
import {
  requestStatusBadgeClass,
  requestStatusLabel,
} from "@/lib/requestStatus";
import type { OperatorRecyclingListItem } from "@/types/operator";
import type { Pagination } from "@/types/pagination";

const PAGE_SIZE = 10;
const EMPTY_PAGINATION: Pagination = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
};

export default function OperatorRecyclingPage() {
  const [requests, setRequests] = useState<OperatorRecyclingListItem[]>([]);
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
          `/api/operator/recycling?${params.toString()}`
        );
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.success) {
          throw new Error(
            result?.message ?? "Could not load recycling requests."
          );
        }
        setRequests(result.requests as OperatorRecyclingListItem[]);
        setPagination(result.pagination as Pagination);
      } catch (loadError) {
        if (!cancelled) {
          setRequests([]);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load recycling requests."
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
            <h1 className="text-2xl font-semibold">Recycling Queue</h1>
            <Link className="link text-sm" href="/operator/requests">
              My assigned requests →
            </Link>
          </div>
          <p className="mt-1 text-sm text-base-content/70">
            Record waste sorting and recycling for paid requests assigned to you,
            then mark them completed.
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
                <h2 className="text-lg font-semibold">Paid and completed requests</h2>
                <p className="text-sm text-base-content/70">
                  {pagination.total} {pagination.total === 1 ? "request" : "requests"}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="recycling-search" className="mb-1 block text-sm font-medium">
                    Search
                  </label>
                  <input
                    id="recycling-search"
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
                  <label htmlFor="recycling-status" className="mb-1 block text-sm font-medium">
                    Status
                  </label>
                  <select
                    id="recycling-status"
                    className="select w-full"
                    value={status}
                    onChange={(event) => {
                      setStatus(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All statuses</option>
                    <option value="PAID">PAID</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="recycling-sort" className="mb-1 block text-sm font-medium">
                    Sort
                  </label>
                  <select
                    id="recycling-sort"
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
              <div className="space-y-3 p-4" aria-busy="true" aria-label="Loading recycling requests">
                {Array.from({ length: 5 }, (_, index) => (
                  <div key={index} className="h-12 skeleton" />
                ))}
              </div>
            ) : requests.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <h3 className="font-semibold">No recycling requests found</h3>
                <p className="mt-1 text-sm text-base-content/70">
                  Paid requests assigned to you will appear here for recycling.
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
                        <th>Collected</th>
                        <th>Recycling progress</th>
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
                            {request.collectionDate ? (
                              <p className="text-sm">{formatDateOnly(request.collectionDate)}</p>
                            ) : (
                              <p className="text-sm text-base-content/60">Not recorded</p>
                            )}
                            {request.totalActualWeight !== null && (
                              <p className="text-xs text-base-content/60">
                                {request.totalActualWeight} kg collected
                              </p>
                            )}
                          </td>
                          <td>
                            <p className="text-sm font-medium">
                              {request.processedCategories} / {request.totalCategories} categories processed
                            </p>
                            <progress
                              className="progress progress-primary mt-1 h-2"
                              value={request.processedCategories}
                              max={Math.max(request.totalCategories, 1)}
                              aria-label={`${request.processedCategories} of ${request.totalCategories} categories processed`}
                            />
                          </td>
                          <td>
                            <span className={`badge ${requestStatusBadgeClass(request.status)}`}>
                              {requestStatusLabel(request.status)}
                            </span>
                          </td>
                          <td>
                            <Link
                              className="btn btn-sm btn-primary"
                              href={`/operator/requests/${request._id}#recycling`}
                            >
                              {request.status === "COMPLETED" ? "View" : "Record recycling"}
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
                  itemLabel="recycling requests"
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
