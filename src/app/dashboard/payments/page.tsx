"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import Modal from "@/components/ui/Modal";
import TablePagination from "@/components/ui/TablePagination";
import { apiFetch } from "@/lib/api";
import { requestStatusBadgeClass, requestStatusLabel } from "@/lib/requestStatus";
import { formatMoney } from "@/lib/requestValidation";
import type {
  PaymentDetailsResponse,
  PaymentListResponse,
  PaymentRecord,
} from "@/types/payment";
import type { Pagination } from "@/types/pagination";

const PAGE_SIZE = 10;

const EMPTY_PAGINATION: Pagination = {
  page: 1,
  limit: PAGE_SIZE,
  total: 0,
  totalPages: 1,
};

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function PaymentTableSkeleton() {
  return (
    <div className="space-y-3 p-4" aria-label="Loading payments" aria-busy="true">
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

export default function CustomerPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [pagination, setPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [page, setPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [detailsPayment, setDetailsPayment] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadPayments() {
      setLoading(true);
      setLoadError("");
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: String(PAGE_SIZE),
        });
        const response = await apiFetch(`/api/payments?${params.toString()}`);
        const result = (await response.json().catch(() => null)) as PaymentListResponse | null;
        if (cancelled) return;

        if (!response.ok || !result?.success) {
          throw new Error(result?.message ?? "Could not load your payments. Please try again.");
        }

        setPayments(result.payments);
        setPagination(result.pagination);
      } catch (error) {
        if (cancelled) return;
        setPayments([]);
        setLoadError(
          error instanceof Error ? error.message : "Could not load your payments. Please try again."
        );
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPayments();
    return () => {
      cancelled = true;
    };
  }, [page, refreshKey]);

  async function openDetails(paymentId: string) {
    setDetailsOpen(true);
    setDetailsPayment(null);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const response = await apiFetch(`/api/payments/${encodeURIComponent(paymentId)}`);
      const result = (await response.json().catch(() => null)) as PaymentDetailsResponse | null;
      if (!response.ok || !result?.success) {
        throw new Error(result?.message ?? "Could not load payment details.");
      }
      setDetailsPayment(result.payment);
    } catch (error) {
      setDetailsError(
        error instanceof Error ? error.message : "Could not load payment details."
      );
    } finally {
      setDetailsLoading(false);
    }
  }

  function closeDetails() {
    setDetailsOpen(false);
    setDetailsPayment(null);
    setDetailsError("");
  }

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Customer
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Payment History</h1>
            <p className="mt-1 text-sm text-base-content/70">
              Review your payment attempts, receipts, and verification status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:self-start">
            <Link href="/dashboard" prefetch={false} className="btn btn-outline btn-sm">
              Back to dashboard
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

        <section className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body p-0">
            <div className="flex flex-col gap-2 border-b border-base-300 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold">Your payments</h2>
                <p className="text-sm text-base-content/70">
                  {pagination.total} {pagination.total === 1 ? "payment" : "payments"} found
                </p>
              </div>
            </div>

            {loading ? (
              <PaymentTableSkeleton />
            ) : loadError ? null : payments.length === 0 ? (
              <div className="px-4 py-14 text-center">
                <h3 className="text-lg font-semibold">No payments yet</h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-base-content/70">
                  Payments for your collection requests will appear here after the final fee is
                  confirmed.
                </p>
                <Link href="/dashboard/requests" className="btn btn-primary btn-sm mt-4">
                  View my requests
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <caption className="sr-only">Your payment history</caption>
                  <thead>
                    <tr>
                      <th scope="col">Request number</th>
                      <th scope="col">Transaction ID</th>
                      <th scope="col">Amount</th>
                      <th scope="col">Method</th>
                      <th scope="col">Payment date</th>
                      <th scope="col">Status</th>
                      <th scope="col">Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((payment) => (
                      <tr key={payment._id}>
                        <th scope="row" className="font-mono text-sm">
                          {payment.request._id ? (
                            <Link
                              href={`/dashboard/requests/${payment.request._id}`}
                              className="link link-hover"
                            >
                              {payment.requestNumber || "View request"}
                            </Link>
                          ) : (
                            payment.requestNumber || "—"
                          )}
                        </th>
                        <td className="max-w-52 break-all font-mono text-xs">
                          {payment.transactionId || "—"}
                        </td>
                        <td className="whitespace-nowrap font-medium">
                          {formatMoney(payment.amount)}
                        </td>
                        <td className="capitalize">{payment.method}</td>
                        <td className="whitespace-nowrap">{formatDateTime(payment.date)}</td>
                        <td>
                          <span className={`badge ${requestStatusBadgeClass(payment.status)}`}>
                            {requestStatusLabel(payment.status)}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            aria-label={`View details for payment ${payment.transactionId || payment._id}`}
                            onClick={() => openDetails(payment._id)}
                          >
                            View Details
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {!loadError && !loading && payments.length > 0 && (
              <TablePagination
                page={pagination.page}
                limit={pagination.limit}
                total={pagination.total}
                totalPages={pagination.totalPages}
                itemLabel="payments"
                loading={loading}
                onPageChange={setPage}
              />
            )}
          </div>
        </section>
      </main>

      {detailsOpen && (
        <Modal title="Payment details" onClose={closeDetails}>
          {detailsLoading ? (
            <div className="space-y-3" aria-busy="true" aria-label="Loading payment details">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index} className="skeleton h-5 w-full" />
              ))}
            </div>
          ) : detailsError ? (
            <div role="alert" className="alert alert-error">
              <span>{detailsError}</span>
            </div>
          ) : detailsPayment ? (
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-base-content/70">Request number</dt>
                <dd className="mt-1 font-mono font-medium">
                  {detailsPayment.request._id ? (
                    <Link
                      href={`/dashboard/requests/${detailsPayment.request._id}`}
                      className="link link-hover"
                      onClick={closeDetails}
                    >
                      {detailsPayment.requestNumber || detailsPayment.request._id}
                    </Link>
                  ) : (
                    detailsPayment.requestNumber || "—"
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-base-content/70">Payment status</dt>
                <dd className="mt-1">
                  <span className={`badge ${requestStatusBadgeClass(detailsPayment.status)}`}>
                    {requestStatusLabel(detailsPayment.status)}
                  </span>
                </dd>
              </div>
              <div>
                <dt className="text-base-content/70">Amount</dt>
                <dd className="mt-1 font-medium">{formatMoney(detailsPayment.amount)}</dd>
              </div>
              <div>
                <dt className="text-base-content/70">Payment method</dt>
                <dd className="mt-1 font-medium capitalize">{detailsPayment.method}</dd>
              </div>
              <div>
                <dt className="text-base-content/70">Payment date</dt>
                <dd className="mt-1 font-medium">{formatDateTime(detailsPayment.date)}</dd>
              </div>
              <div>
                <dt className="text-base-content/70">Created</dt>
                <dd className="mt-1 font-medium">{formatDateTime(detailsPayment.createdAt)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-base-content/70">Transaction ID</dt>
                <dd className="mt-1 break-all font-mono font-medium">
                  {detailsPayment.transactionId || "—"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-base-content/70">Stripe Checkout session ID</dt>
                <dd className="mt-1 break-all font-mono font-medium">
                  {detailsPayment.sessionId}
                </dd>
              </div>
              {detailsPayment.failureReason && (
                <div className="sm:col-span-2">
                  <dt className="text-base-content/70">Failure reason</dt>
                  <dd className="mt-1 font-medium text-error">{detailsPayment.failureReason}</dd>
                </div>
              )}
            </dl>
          ) : null}
        </Modal>
      )}
    </div>
  );
}
