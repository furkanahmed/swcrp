"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import TablePagination from "@/components/ui/TablePagination";
import { apiFetch } from "@/lib/api";
import { requestStatusBadgeClass, requestStatusLabel } from "@/lib/requestStatus";
import type { AssignedRequest, Operator } from "@/types/operator";
import type { Pagination } from "@/types/pagination";

const REQUESTS_PAGE_SIZE = 5;

interface OperatorDetailsModalProps {
  operator: Operator;
  onClose: () => void;
}

function formatDay(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString();
}

function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

export default function OperatorDetailsModal({
  operator: initialOperator,
  onClose,
}: OperatorDetailsModalProps) {
  const operatorId = initialOperator._id;
  const [operator, setOperator] = useState<Operator>(initialOperator);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [detailsError, setDetailsError] = useState("");

  const [requests, setRequests] = useState<AssignedRequest[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: REQUESTS_PAGE_SIZE,
    total: 0,
    totalPages: 1,
  });
  const [requestsPage, setRequestsPage] = useState(1);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setDetailsLoading(true);
      setDetailsError("");

      try {
        const response = await apiFetch(`/api/admin/operators/${operatorId}`);
        const result = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok || !result?.success) {
          setDetailsError(result?.message ?? "Could not load operator details.");
          return;
        }

        setOperator(result.operator as Operator);
      } catch (error) {
        if (!cancelled) {
          setDetailsError(
            error instanceof Error
              ? error.message
              : "Could not load operator details. Please try again."
          );
        }
      } finally {
        if (!cancelled) setDetailsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [operatorId]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setRequestsLoading(true);
      setRequestsError("");

      try {
        const params = new URLSearchParams({
          page: String(requestsPage),
          limit: String(REQUESTS_PAGE_SIZE),
        });
        const response = await apiFetch(
          `/api/admin/operators/${operatorId}/assigned-requests?${params.toString()}`
        );
        const result = await response.json().catch(() => null);
        if (cancelled) return;

        if (!response.ok || !result?.success) {
          setRequestsError(
            result?.message ?? "Could not load assigned collection requests."
          );
          return;
        }

        setRequests(result.assignedRequests as AssignedRequest[]);
        setPagination(result.pagination as Pagination);
      } catch (error) {
        if (!cancelled) {
          setRequestsError(
            error instanceof Error
              ? error.message
              : "Could not load assigned collection requests. Please try again."
          );
        }
      } finally {
        if (!cancelled) setRequestsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [operatorId, requestsPage]);

  const statCards = [
    { label: "Assigned requests", value: String(operator.stats.assignedRequests) },
    { label: "Scheduled", value: String(operator.stats.scheduledRequests) },
    { label: "Completed", value: String(operator.stats.completedRequests) },
    {
      label: "Collected weight",
      value: `${operator.stats.totalCollectedWeight.toLocaleString(undefined, {
        maximumFractionDigits: 2,
      })} kg`,
    },
  ];

  return (
    <Modal title="Operator details" onClose={onClose}>
      <div className="flex flex-col gap-5" aria-busy={detailsLoading}>
        {detailsLoading && (
          <span role="status" className="sr-only">
            Loading latest operator details...
          </span>
        )}

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h4 className="text-xl font-semibold">{operator.name}</h4>
            <p className="break-all text-sm text-base-content/70">{operator.email}</p>
          </div>
          <span
            className={`badge ${operator.active ? "badge-success" : "badge-neutral"}`}
          >
            {operator.active ? "Active" : "Inactive"}
          </span>
        </div>

        {detailsError && (
          <div role="alert" className="alert alert-error">
            <span>{detailsError}</span>
          </div>
        )}

        <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-base-content/70">Phone number</dt>
            <dd className="mt-0.5 font-medium">{operator.phone || "-"}</dd>
          </div>
          <div>
            <dt className="text-base-content/70">Account status</dt>
            <dd className="mt-0.5 font-medium">
              {operator.active ? "Active" : "Inactive"}
            </dd>
          </div>
          <div>
            <dt className="text-base-content/70">Created</dt>
            <dd className="mt-0.5 font-medium">{formatDateTime(operator.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-base-content/70">Last updated</dt>
            <dd className="mt-0.5 font-medium">{formatDateTime(operator.updatedAt)}</dd>
          </div>
        </dl>

        <section aria-labelledby="operator-stats-heading">
          <h5 id="operator-stats-heading" className="text-sm font-semibold">
            Collection statistics
          </h5>
          <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {statCards.map((card) => (
              <div
                key={card.label}
                className="rounded-lg border border-base-300 bg-base-200 p-3"
              >
                <p className="text-xs text-base-content/70">{card.label}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{card.value}</p>
              </div>
            ))}
          </div>
        </section>

        <section aria-labelledby="assigned-requests-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h5 id="assigned-requests-heading" className="text-sm font-semibold">
              Assigned collection requests
            </h5>
            <p className="text-xs text-base-content/70">
              {pagination.total} {pagination.total === 1 ? "request" : "requests"}
            </p>
          </div>

          {requestsError ? (
            <div role="alert" className="alert alert-error mt-2">
              <span>{requestsError}</span>
            </div>
          ) : (
            <>
              <div className="mt-2 overflow-x-auto rounded-lg border border-base-300">
                <span role="status" className="sr-only">
                  {requestsLoading ? "Loading assigned collection requests..." : ""}
                </span>
                <table className="table table-sm">
                  <caption className="sr-only">Assigned collection requests</caption>
                  <thead>
                    <tr>
                      <th scope="col">Request</th>
                      <th scope="col">Area</th>
                      <th scope="col">Preferred date</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requestsLoading ? (
                      Array.from({ length: 2 }).map((_, index) => (
                        <tr key={`request-skeleton-${index}`} aria-hidden="true">
                          <td>
                            <div className="skeleton h-4 w-32" />
                          </td>
                          <td>
                            <div className="skeleton h-4 w-20" />
                          </td>
                          <td>
                            <div className="skeleton h-4 w-20" />
                          </td>
                          <td>
                            <div className="skeleton h-6 w-20 rounded-full" />
                          </td>
                        </tr>
                      ))
                    ) : requests.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-sm text-base-content/70">
                          No collection requests are assigned to this operator yet.
                        </td>
                      </tr>
                    ) : (
                      requests.map((request) => (
                        <tr key={request._id}>
                          <td>
                            <p className="font-medium">{request.requestNumber}</p>
                            <p className="text-xs text-base-content/70">
                              {request.customer
                                ? `${request.customer.name} (${request.customer.email})`
                                : "Customer unavailable"}
                            </p>
                          </td>
                          <td>{request.areaName}</td>
                          <td>{formatDay(request.preferredDate)}</td>
                          <td>
                            <span
                              className={`badge badge-sm ${requestStatusBadgeClass(request.status)}`}
                            >
                              {requestStatusLabel(request.status)}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {pagination.total > 0 && (
                <TablePagination
                  page={pagination.page}
                  limit={pagination.limit}
                  total={pagination.total}
                  totalPages={pagination.totalPages}
                  itemLabel="assigned requests"
                  loading={requestsLoading}
                  onPageChange={setRequestsPage}
                />
              )}
            </>
          )}
        </section>

        <div className="modal-action">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
