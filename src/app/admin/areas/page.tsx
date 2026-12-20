"use client";

import { useEffect, useState } from "react";
import AreaDetailsModal from "@/components/admin/AreaDetailsModal";
import AreaFormModal from "@/components/admin/AreaFormModal";
import DeleteAreaModal from "@/components/admin/DeleteAreaModal";
import NotificationBell from "@/components/notifications/NotificationBell";
import TablePagination from "@/components/ui/TablePagination";
import { apiFetch } from "@/lib/api";
import type { Area } from "@/types/area";
import type { Pagination } from "@/types/pagination";

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "name_desc", label: "Name (Z–A)" },
  { value: "city_asc", label: "City (A–Z)" },
];

interface Feedback {
  type: "success" | "error";
  message: string;
}

export default function AdminAreasPage() {
  const [areas, setAreas] = useState<Area[]>([]);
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
  const [editingArea, setEditingArea] = useState<Area | null>(null);
  const [viewingArea, setViewingArea] = useState<Area | null>(null);
  const [deletingArea, setDeletingArea] = useState<Area | null>(null);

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

        const response = await apiFetch(`/api/admin/areas?${params.toString()}`);
        const result = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok || !result?.success) {
          setLoadError(result?.message ?? "Could not load service areas. Please try again.");
          setAreas([]);
          return;
        }

        setAreas(result.areas as Area[]);
        setPagination(result.pagination as Pagination);
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          error instanceof Error
            ? error.message
            : "Could not load service areas. Please try again."
        );
        setAreas([]);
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
    setEditingArea(null);
    setFormOpen(true);
  }

  function openEditModal(area: Area) {
    setEditingArea(area);
    setFormOpen(true);
  }

  function handleSaved(_saved: Area, message: string) {
    const wasCreating = editingArea === null;
    setFormOpen(false);
    setEditingArea(null);
    setFeedback({ type: "success", message });
    // A newly created area appears on the newest-first first page.
    reload(wasCreating ? 1 : page);
  }

  function handleDeleted(message: string) {
    setDeletingArea(null);
    setFeedback({ type: "success", message });
    const nextPage = areas.length === 1 && page > 1 ? page - 1 : page;
    reload(nextPage);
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
            <h1 className="mt-1 text-2xl font-semibold">Service Areas</h1>
            <p className="mt-1 text-sm text-base-content/70">
              Manage the service areas where customers can request waste pickup.
            </p>
          </div>
          <div className="flex items-center gap-2 sm:self-start">
            <button type="button" className="btn btn-primary" onClick={openCreateModal}>
              + Add area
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
                <h2 className="text-lg font-semibold">All service areas</h2>
                <p className="text-sm text-base-content/70">
                  {pagination.total} {pagination.total === 1 ? "area" : "areas"} found
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="w-full sm:w-64">
                  <label className="mb-1 block text-sm font-medium" htmlFor="area-search">
                    Search
                  </label>
                  <input
                    id="area-search"
                    type="search"
                    className="input w-full"
                    placeholder="Search name, city, or description"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />
                </div>

                <div className="w-full sm:w-40">
                  <label className="mb-1 block text-sm font-medium" htmlFor="area-status-filter">
                    Status
                  </label>
                  <select
                    id="area-status-filter"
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
                  <label className="mb-1 block text-sm font-medium" htmlFor="area-sort">
                    Sort by
                  </label>
                  <select
                    id="area-sort"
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
                {loading ? "Loading service areas..." : ""}
              </span>
              <table className="table">
                <caption className="sr-only">Service areas</caption>
                <thead>
                  <tr>
                    <th scope="col">Area name</th>
                    <th scope="col">City or district</th>
                    <th scope="col">Short description</th>
                    <th scope="col">Status</th>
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
                          <div className="skeleton h-4 w-24" />
                        </td>
                        <td>
                          <div className="skeleton h-4 w-48" />
                        </td>
                        <td>
                          <div className="skeleton h-6 w-16 rounded-full" />
                        </td>
                        <td>
                          <div className="flex justify-end gap-2">
                            <div className="skeleton h-7 w-14" />
                            <div className="skeleton h-7 w-12" />
                            <div className="skeleton h-7 w-14" />
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : areas.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center">
                        <p className="font-medium">No service areas found.</p>
                        <p className="mt-1 text-sm text-base-content/70">
                          {hasActiveFilters
                            ? "Try a different search or filter."
                            : "Add your first service area so customers can choose a pickup area."}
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
                    areas.map((area) => (
                      <tr key={area._id}>
                        <td>
                          <p className="font-semibold">{area.name}</p>
                        </td>
                        <td>{area.city}</td>
                        <td>
                          <p className="max-w-md truncate text-sm text-base-content/70">
                            {area.description}
                          </p>
                        </td>
                        <td>
                          <span
                            className={`badge ${area.active ? "badge-success" : "badge-neutral"}`}
                          >
                            {area.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              aria-label={`View details of ${area.name}`}
                              onClick={() => setViewingArea(area)}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              aria-label={`Edit ${area.name}`}
                              onClick={() => openEditModal(area)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs text-error"
                              aria-label={`Delete ${area.name}`}
                              onClick={() => setDeletingArea(area)}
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
              itemLabel="areas"
              loading={loading}
              onPageChange={setPage}
            />
          </div>
        </section>
      </main>

      {formOpen && (
        <AreaFormModal
          key={editingArea?._id ?? "new"}
          area={editingArea}
          onClose={() => {
            setFormOpen(false);
            setEditingArea(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {viewingArea && (
        <AreaDetailsModal
          area={viewingArea}
          onClose={() => setViewingArea(null)}
        />
      )}

      {deletingArea && (
        <DeleteAreaModal
          area={deletingArea}
          onClose={() => setDeletingArea(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
