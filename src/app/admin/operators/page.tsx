"use client";

import { useEffect, useState } from "react";
import DeleteOperatorModal from "@/components/admin/DeleteOperatorModal";
import OperatorDetailsModal from "@/components/admin/OperatorDetailsModal";
import OperatorFormModal from "@/components/admin/OperatorFormModal";
import NotificationBell from "@/components/notifications/NotificationBell";
import TablePagination from "@/components/ui/TablePagination";
import { apiFetch } from "@/lib/api";
import type { Operator } from "@/types/operator";
import type { Pagination } from "@/types/pagination";

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "name_desc", label: "Name (Z–A)" },
];

interface Feedback {
  type: "success" | "error";
  message: string;
}

export default function AdminOperatorsPage() {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingOperator, setEditingOperator] = useState<Operator | null>(null);
  const [viewingOperator, setViewingOperator] = useState<Operator | null>(null);
  const [deletingOperator, setDeletingOperator] = useState<Operator | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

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
        if (statusFilter !== "all") params.set("status", statusFilter);

        const response = await apiFetch(`/api/admin/operators?${params.toString()}`);
        const result = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok || !result?.success) {
          setLoadError(result?.message ?? "Could not load operators. Please try again.");
          setOperators([]);
          return;
        }

        setOperators(result.operators as Operator[]);
        setPagination(result.pagination as Pagination);
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          error instanceof Error ? error.message : "Could not load operators. Please try again."
        );
        setOperators([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [page, search, statusFilter, sort, refreshKey]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  function reload(nextPage = page) {
    if (nextPage !== page) {
      setPage(nextPage);
    } else {
      setRefreshKey((key) => key + 1);
    }
  }

  function openCreateModal() {
    setEditingOperator(null);
    setFormOpen(true);
  }

  function openEditModal(operator: Operator) {
    setEditingOperator(operator);
    setFormOpen(true);
  }

  function handleSaved(message: string) {
    const wasCreating = editingOperator === null;
    setFormOpen(false);
    setEditingOperator(null);
    setFeedback({ type: "success", message });
    // A newly created operator appears on the newest-first first page.
    reload(wasCreating ? 1 : page);
  }

  function handleDeleted(message: string) {
    setDeletingOperator(null);
    setFeedback({ type: "success", message });
    const nextPage = operators.length === 1 && page > 1 ? page - 1 : page;
    reload(nextPage);
  }

  async function handleToggleActive(operator: Operator) {
    if (togglingId) return;

    const nextActive = !operator.active;
    setTogglingId(operator._id);

    try {
      const response = await apiFetch(`/api/admin/operators/${operator._id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: nextActive }),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        setFeedback({
          type: "error",
          message:
            result?.message ??
            "Could not update the operator status. Please try again.",
        });
        return;
      }

      setFeedback({
        type: "success",
        message: nextActive
          ? "Operator activated successfully."
          : "Operator deactivated successfully.",
      });
      reload();
    } catch (error) {
      setFeedback({
        type: "error",
        message:
          error instanceof Error
            ? error.message
            : "Could not update the operator status. Please try again.",
      });
    } finally {
      setTogglingId(null);
    }
  }

  const hasActiveFilters = search.trim() !== "" || statusFilter !== "all";

  function clearFilters() {
    setSearch("");
    setStatusFilter("all");
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Admin
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Operators</h1>
            <p className="mt-1 text-sm text-base-content/70">
              Create and manage operator accounts for waste collection requests.
            </p>
          </div>
          <div className="flex items-center gap-2 sm:self-start">
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              + Add operator
            </button>
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {feedback && (
          <div
            role={feedback.type === "error" ? "alert" : "status"}
            className={`alert mb-4 ${feedback.type === "success" ? "alert-success" : "alert-error"}`}
          >
            <span className="flex-1">{feedback.message}</span>
            <button
              type="button"
              className="btn btn-ghost btn-xs"
              onClick={() => setFeedback(null)}
            >
              Dismiss
            </button>
          </div>
        )}

        {loadError && (
          <div role="alert" className="alert alert-error mb-4">
            <span className="flex-1">{loadError}</span>
            <button type="button" className="btn btn-sm btn-outline" onClick={() => reload()}>
              Try again
            </button>
          </div>
        )}

        <section className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body p-0">
            <div className="flex flex-col gap-4 border-b border-base-300 p-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <h2 className="text-lg font-semibold">All operators</h2>
                <p className="text-sm text-base-content/70">
                  {pagination.total} {pagination.total === 1 ? "operator" : "operators"} found
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="w-full sm:w-64">
                  <label className="mb-1 block text-sm font-medium" htmlFor="operator-search">
                    Search
                  </label>
                  <input
                    id="operator-search"
                    type="search"
                    className="input w-full"
                    placeholder="Search name, email, or phone"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />
                </div>

                <div className="w-full sm:w-40">
                  <label className="mb-1 block text-sm font-medium" htmlFor="operator-status-filter">
                    Status
                  </label>
                  <select
                    id="operator-status-filter"
                    className="select w-full"
                    value={statusFilter}
                    onChange={(event) => {
                      setStatusFilter(event.target.value);
                      setPage(1);
                    }}
                  >
                    <option value="all">All statuses</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="w-full sm:w-44">
                  <label className="mb-1 block text-sm font-medium" htmlFor="operator-sort">
                    Sort by
                  </label>
                  <select
                    id="operator-sort"
                    className="select w-full"
                    value={sort}
                    onChange={(event) => {
                      setSort(event.target.value);
                      setPage(1);
                    }}
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto" aria-busy={loading}>
              <span role="status" className="sr-only">
                {loading ? "Loading operators..." : ""}
              </span>
              <table className="table">
                <caption className="sr-only">Operator accounts</caption>
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Email</th>
                    <th scope="col">Phone</th>
                    <th scope="col">Status</th>
                    <th scope="col">Assigned</th>
                    <th scope="col" className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={`skeleton-${index}`} aria-hidden="true">
                        <td>
                          <div className="skeleton h-4 w-32" />
                        </td>
                        <td>
                          <div className="skeleton h-4 w-40" />
                        </td>
                        <td>
                          <div className="skeleton h-4 w-24" />
                        </td>
                        <td>
                          <div className="skeleton h-6 w-16 rounded-full" />
                        </td>
                        <td>
                          <div className="skeleton h-4 w-12" />
                        </td>
                        <td>
                          <div className="flex justify-end gap-2">
                            <div className="skeleton h-7 w-12" />
                            <div className="skeleton h-7 w-10" />
                            <div className="skeleton h-7 w-16" />
                            <div className="skeleton h-7 w-12" />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : operators.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center">
                        <p className="font-medium">No operators found.</p>
                        <p className="mt-1 text-sm text-base-content/70">
                          {hasActiveFilters
                            ? "Try a different search or filter."
                            : "Add your first operator account so collection requests can be assigned."}
                        </p>
                        {hasActiveFilters && (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm mt-4"
                            onClick={clearFilters}
                          >
                            Clear filters
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    operators.map((operator) => (
                      <tr key={operator._id}>
                        <td>
                          <p className="font-semibold">{operator.name}</p>
                        </td>
                        <td>
                          <span className="break-all text-sm">{operator.email}</span>
                        </td>
                        <td>
                          <span className="whitespace-nowrap text-sm">
                            {operator.phone || "-"}
                          </span>
                        </td>
                        <td>
                          <span
                            className={`badge ${operator.active ? "badge-success" : "badge-neutral"}`}
                          >
                            {operator.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <span className="tabular-nums">{operator.stats.assignedRequests}</span>
                        </td>
                        <td>
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              aria-label={`View details of ${operator.name}`}
                              onClick={() => setViewingOperator(operator)}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              aria-label={`Edit ${operator.name}`}
                              onClick={() => openEditModal(operator)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs whitespace-nowrap"
                              aria-label={`${operator.active ? "Deactivate" : "Activate"} ${operator.name}`}
                              onClick={() => handleToggleActive(operator)}
                              disabled={togglingId !== null}
                            >
                              {togglingId === operator._id
                                ? "Saving..."
                                : operator.active
                                  ? "Deactivate"
                                  : "Activate"}
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs text-error"
                              aria-label={`Delete ${operator.name}`}
                              onClick={() => setDeletingOperator(operator)}
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <TablePagination
              page={pagination.page}
              limit={pagination.limit}
              total={pagination.total}
              totalPages={pagination.totalPages}
              itemLabel="operators"
              loading={loading}
              onPageChange={setPage}
            />
          </div>
        </section>
      </main>

      {formOpen && (
        <OperatorFormModal
          key={editingOperator?._id ?? "new"}
          operator={editingOperator}
          onClose={() => {
            setFormOpen(false);
            setEditingOperator(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {viewingOperator && (
        <OperatorDetailsModal
          operator={viewingOperator}
          onClose={() => setViewingOperator(null)}
        />
      )}

      {deletingOperator && (
        <DeleteOperatorModal
          operator={deletingOperator}
          onClose={() => setDeletingOperator(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
