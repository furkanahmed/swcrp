"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import CategoryDetailsModal from "@/components/admin/CategoryDetailsModal";
import CategoryFormModal from "@/components/admin/CategoryFormModal";
import DeleteCategoryModal from "@/components/admin/DeleteCategoryModal";
import { apiFetch } from "@/lib/api";
import type { Category, CategoryPagination } from "@/types/category";

const PAGE_SIZE = 10;

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name_asc", label: "Name (A–Z)" },
  { value: "name_desc", label: "Name (Z–A)" },
  { value: "price_asc", label: "Price (low to high)" },
  { value: "price_desc", label: "Price (high to low)" },
];

interface Feedback {
  type: "success" | "error";
  message: string;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [pagination, setPagination] = useState<CategoryPagination>({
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
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [viewingCategory, setViewingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(null);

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

        const response = await apiFetch(`/api/admin/categories?${params.toString()}`);
        const result = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok || !result?.success) {
          setLoadError(result?.message ?? "Could not load categories. Please try again.");
          setCategories([]);
          return;
        }

        setCategories(result.categories as Category[]);
        setPagination(result.pagination as CategoryPagination);
      } catch (error) {
        if (cancelled) return;
        setLoadError(
          error instanceof Error ? error.message : "Could not load categories. Please try again."
        );
        setCategories([]);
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
    setEditingCategory(null);
    setFormOpen(true);
  }

  function openEditModal(category: Category) {
    setEditingCategory(category);
    setFormOpen(true);
  }

  function handleSaved(_saved: Category, message: string) {
    const wasCreating = editingCategory === null;
    setFormOpen(false);
    setEditingCategory(null);
    setFeedback({ type: "success", message });
    // A newly created category appears on the newest-first first page.
    reload(wasCreating ? 1 : page);
  }

  function handleDeleted(message: string) {
    setDeletingCategory(null);
    setFeedback({ type: "success", message });
    const nextPage = categories.length === 1 && page > 1 ? page - 1 : page;
    reload(nextPage);
  }

  const firstItem = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const lastItem = Math.min(pagination.page * pagination.limit, pagination.total);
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
            <h1 className="mt-1 text-2xl font-semibold">Waste Categories</h1>
            <p className="mt-1 text-sm text-base-content/70">
              Manage the waste categories customers can request for pickup.
            </p>
          </div>
          <button type="button" className="btn btn-primary sm:self-start" onClick={openCreateModal}>
            + Add category
          </button>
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
                <h2 className="text-lg font-semibold">All categories</h2>
                <p className="text-sm text-base-content/70">
                  {pagination.total} {pagination.total === 1 ? "category" : "categories"} found
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <div className="w-full sm:w-56">
                  <label className="mb-1 block text-sm font-medium" htmlFor="category-search">
                    Search
                  </label>
                  <input
                    id="category-search"
                    type="search"
                    className="input w-full"
                    placeholder="Search name or description"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPage(1);
                    }}
                  />
                </div>

                <div className="w-full sm:w-40">
                  <label className="mb-1 block text-sm font-medium" htmlFor="category-status-filter">
                    Status
                  </label>
                  <select
                    id="category-status-filter"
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

                <div className="w-full sm:w-48">
                  <label className="mb-1 block text-sm font-medium" htmlFor="category-sort">
                    Sort by
                  </label>
                  <select
                    id="category-sort"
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
                {loading ? "Loading categories..." : ""}
              </span>
              <table className="table">
                <caption className="sr-only">Waste categories</caption>
                <thead>
                  <tr>
                    <th scope="col">Image</th>
                    <th scope="col">Category</th>
                    <th scope="col">Examples</th>
                    <th scope="col">Price per kg</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    Array.from({ length: 5 }).map((_, index) => (
                      <tr key={`skeleton-${index}`} aria-hidden="true">
                        <td>
                          <div className="skeleton h-12 w-16 rounded-lg" />
                        </td>
                        <td>
                          <div className="skeleton h-4 w-36" />
                          <div className="skeleton mt-2 h-3 w-48" />
                        </td>
                        <td>
                          <div className="skeleton h-4 w-28" />
                        </td>
                        <td>
                          <div className="skeleton h-4 w-16" />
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
                  ) : categories.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center">
                        <p className="font-medium">No categories found.</p>
                        <p className="mt-1 text-sm text-base-content/70">
                          {hasActiveFilters
                            ? "Try a different search or filter."
                            : "Add your first waste category to get started."}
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
                    categories.map((category) => (
                      <tr key={category._id}>
                        <td>
                          <div className="overflow-hidden rounded-lg border border-base-300 bg-base-200">
                            <Image
                              src={category.image}
                              alt={`${category.name} category image`}
                              width={96}
                              height={72}
                              unoptimized
                              className="h-12 w-16 object-cover"
                            />
                          </div>
                        </td>
                        <td>
                          <p className="font-semibold">{category.name}</p>
                          <p className="max-w-xs truncate text-sm text-base-content/70">
                            {category.description}
                          </p>
                        </td>
                        <td>
                          {category.examples.length > 0 ? (
                            <span className="text-sm">
                              {category.examples[0]}
                              {category.examples.length > 1 && (
                                <span className="text-base-content/70">
                                  {" "}
                                  +{category.examples.length - 1} more
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="text-sm text-base-content/70">—</span>
                          )}
                        </td>
                        <td className="font-mono tabular-nums">{category.pricePerKg.toFixed(2)}</td>
                        <td>
                          <span
                            className={`badge ${category.active ? "badge-success" : "badge-neutral"}`}
                          >
                            {category.active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td>
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              aria-label={`View details of ${category.name}`}
                              onClick={() => setViewingCategory(category)}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs"
                              aria-label={`Edit ${category.name}`}
                              onClick={() => openEditModal(category)}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-ghost btn-xs text-error"
                              aria-label={`Delete ${category.name}`}
                              onClick={() => setDeletingCategory(category)}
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

            <div className="flex flex-col gap-3 border-t border-base-300 p-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-base-content/70">
                {pagination.total === 0
                  ? "Showing 0 categories"
                  : `Showing ${firstItem}–${lastItem} of ${pagination.total}`}
              </p>

              <nav aria-label="Categories pagination" className="flex items-center gap-2">
                <div className="join">
                  <button
                    type="button"
                    className="btn join-item btn-sm"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={loading || pagination.page <= 1}
                    aria-label="Previous page"
                  >
                    Prev
                  </button>
                  {Array.from({ length: pagination.totalPages }, (_, index) => index + 1).map(
                    (pageNumber) => (
                      <button
                        key={pageNumber}
                        type="button"
                        className={`btn join-item btn-sm ${
                          pageNumber === pagination.page ? "btn-primary" : ""
                        }`}
                        onClick={() => setPage(pageNumber)}
                        disabled={loading}
                        aria-label={`Page ${pageNumber}`}
                        aria-current={pageNumber === pagination.page ? "page" : undefined}
                      >
                        {pageNumber}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    className="btn join-item btn-sm"
                    onClick={() =>
                      setPage((current) => Math.min(pagination.totalPages, current + 1))
                    }
                    disabled={loading || pagination.page >= pagination.totalPages}
                    aria-label="Next page"
                  >
                    Next
                  </button>
                </div>
              </nav>
            </div>
          </div>
        </section>
      </main>

      {formOpen && (
        <CategoryFormModal
          key={editingCategory?._id ?? "new"}
          category={editingCategory}
          onClose={() => {
            setFormOpen(false);
            setEditingCategory(null);
          }}
          onSaved={handleSaved}
        />
      )}

      {viewingCategory && (
        <CategoryDetailsModal
          category={viewingCategory}
          onClose={() => setViewingCategory(null)}
        />
      )}

      {deletingCategory && (
        <DeleteCategoryModal
          category={deletingCategory}
          onClose={() => setDeletingCategory(null)}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
