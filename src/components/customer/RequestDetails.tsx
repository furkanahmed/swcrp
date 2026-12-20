"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import CancelRequestModal from "@/components/customer/CancelRequestModal";
import NotificationBell from "@/components/notifications/NotificationBell";
import { apiFetch } from "@/lib/api";
import {
  canCancelRequest,
  requestStatusBadgeClass,
  requestStatusLabel,
} from "@/lib/requestStatus";
import { formatDateOnly, formatMoney, timeSlotLabel } from "@/lib/requestValidation";
import type { PaymentCheckoutResponse } from "@/types/payment";
import type { RequestDetailsData } from "@/types/request";

interface RequestDetailsProps {
  requestId: string;
}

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

function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`badge ${requestStatusBadgeClass(status)}`}>
      {requestStatusLabel(status)}
    </span>
  );
}

function DetailCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card border border-base-300 bg-base-100 shadow-sm">
      <div className="card-body">
        <h2 className="card-title text-lg">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export default function RequestDetails({ requestId }: RequestDetailsProps) {
  const [request, setRequest] = useState<RequestDetailsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelPending, setCancelPending] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [payPending, setPayPending] = useState(false);
  const [paymentError, setPaymentError] = useState("");
  const [feedback, setFeedback] = useState("");

  const loadRequest = useCallback(async () => {
    const response = await apiFetch(`/api/requests/${encodeURIComponent(requestId)}`);
    const result = await response.json().catch(() => null);
    if (!response.ok || !result?.success) {
      throw new Error(result?.message ?? "Could not load this collection request.");
    }
    return result.request as RequestDetailsData;
  }, [requestId]);

  useEffect(() => {
    let cancelled = false;

    loadRequest()
      .then((data) => {
        if (!cancelled) setRequest(data);
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setRequest(null);
          setLoadError(
            error instanceof Error ? error.message : "Could not load this collection request."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [loadRequest, refreshKey]);

  async function confirmCancel() {
    if (!request) return;
    setCancelPending(true);
    setCancelError("");

    try {
      const response = await apiFetch(`/api/requests/${encodeURIComponent(request._id)}/cancel`, {
        method: "PATCH",
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message ?? "Could not cancel this request. Please try again.");
      }

      setCancelOpen(false);
      setFeedback(result.message ?? "Request cancelled successfully.");
      setLoading(true);
      setLoadError("");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setCancelError(
        error instanceof Error ? error.message : "Could not cancel this request. Please try again."
      );
    } finally {
      setCancelPending(false);
    }
  }

  async function startPayment() {
    if (!request) return;
    setPayPending(true);
    setPaymentError("");

    try {
      const response = await apiFetch("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ requestId: request._id }),
      });
      const result = (await response.json().catch(() => null)) as PaymentCheckoutResponse | null;
      if (!response.ok || !result?.success) {
        throw new Error(result?.message ?? "Could not start the payment. Please try again.");
      }

      if (result.alreadyPaid) {
        setFeedback(result.message ?? "This request has already been paid.");
        setPayPending(false);
        setLoading(true);
        setLoadError("");
        setRefreshKey((key) => key + 1);
        return;
      }

      if (!result.checkoutUrl) {
        throw new Error("Stripe did not return a payment page. Please try again.");
      }

      // Redirect to Stripe's hosted Checkout page. The success page only
      // verifies the session with our backend; it never marks the request paid.
      window.location.assign(result.checkoutUrl);
    } catch (error) {
      setPaymentError(
        error instanceof Error ? error.message : "Could not start the payment. Please try again."
      );
      setPayPending(false);
    }
  }

  function retryLoad() {
    setLoading(true);
    setLoadError("");
    setPaymentError("");
    setRefreshKey((key) => key + 1);
  }

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Customer
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Request details</h1>
            <p className="mt-1 font-mono text-sm text-base-content/70">
              {request?.requestNumber ?? "Collection request"}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:self-start">
            <Link href="/dashboard/requests" prefetch={false} className="btn btn-outline btn-sm">
              Back to my requests
            </Link>
            <Link href="/dashboard/payments" prefetch={false} className="btn btn-outline btn-sm">
              Payment history
            </Link>
            {request && canCancelRequest(request.status) && (
              <button
                type="button"
                className="btn btn-error btn-sm"
                disabled={cancelPending}
                onClick={() => {
                  setCancelError("");
                  setCancelOpen(true);
                }}
              >
                Cancel request
              </button>
            )}
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {feedback && (
          <div role="status" className="alert alert-success">
            <span>{feedback}</span>
            <button type="button" className="btn btn-ghost btn-xs" onClick={() => setFeedback("")}>
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid gap-5 lg:grid-cols-2" aria-busy="true" aria-label="Loading request details">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="card border border-base-300 bg-base-100">
                <div className="card-body space-y-3">
                  <div className="skeleton h-6 w-1/3" />
                  <div className="skeleton h-4 w-full" />
                  <div className="skeleton h-4 w-2/3" />
                  <div className="skeleton h-20 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div role="alert" className="alert alert-error">
            <span className="flex-1">{loadError}</span>
            <button
              type="button"
              className="btn btn-sm btn-outline"
              onClick={retryLoad}
            >
              Try again
            </button>
          </div>
        ) : request ? (
          <>
            <section className="card border border-base-300 bg-base-100 shadow-sm">
              <div className="card-body flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-mono text-sm text-base-content/70">{request.requestNumber}</p>
                  <h2 className="mt-1 text-xl font-semibold">Collection progress</h2>
                  <p className="mt-1 text-sm text-base-content/70">
                    Submitted {formatDateTime(request.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge status={request.status} />
                  <StatusBadge status={request.paymentStatus} />
                </div>
              </div>
            </section>

            <div className="grid gap-5 lg:grid-cols-2">
              <DetailCard title="Pickup information">
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-base-content/70">Pickup address</dt>
                    <dd className="mt-1 font-medium">{request.pickupAddress}</dd>
                  </div>
                  <div>
                    <dt className="text-base-content/70">Service area</dt>
                    <dd className="mt-1 font-medium">{request.areaName}</dd>
                  </div>
                  <div>
                    <dt className="text-base-content/70">Preferred pickup</dt>
                    <dd className="mt-1 font-medium">
                      {formatDateOnly(request.preferredDate)} · {timeSlotLabel(request.preferredTimeSlot)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-base-content/70">Scheduled pickup</dt>
                    <dd className="mt-1 font-medium">
                      {request.scheduledDate
                        ? `${formatDateOnly(request.scheduledDate)}${
                            request.scheduledTimeSlot ? ` · ${timeSlotLabel(request.scheduledTimeSlot)}` : ""
                          }`
                        : "Not scheduled yet"}
                    </dd>
                  </div>
                  {request.collectionDate && (
                    <div>
                      <dt className="text-base-content/70">Collection date</dt>
                      <dd className="mt-1 font-medium">{formatDateTime(request.collectionDate)}</dd>
                    </div>
                  )}
                  {request.instructions && (
                    <div className="sm:col-span-2">
                      <dt className="text-base-content/70">Pickup instructions</dt>
                      <dd className="mt-1 whitespace-pre-wrap font-medium">{request.instructions}</dd>
                    </div>
                  )}
                </dl>
              </DetailCard>

              <DetailCard title="Fees and payment">
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-base-content/70">Estimated collection fee</dt>
                    <dd className="mt-1 font-mono text-lg font-semibold">
                      {formatMoney(request.estimatedFee)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-base-content/70">Final collection fee</dt>
                    <dd className="mt-1 font-mono text-lg font-semibold">
                      {request.finalFee === null ? "Not calculated yet" : formatMoney(request.finalFee)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-base-content/70">Payment status</dt>
                    <dd className="mt-1">
                      <StatusBadge status={request.paymentStatus} />
                    </dd>
                  </div>
                </dl>

                {request.status === "AWAITING_PAYMENT" && request.finalFee !== null && (
                  <div className="mt-4 rounded-lg border border-base-300 bg-base-200/60 p-4">
                    <p className="text-sm text-base-content/80">
                      {request.paymentStatus === "FAILED"
                        ? "Your previous payment attempt did not complete. You can safely try again."
                        : "Pay the final collection fee securely through Stripe Checkout. Your payment is confirmed only after the server verifies it with Stripe."}
                    </p>
                    {paymentError && (
                      <p role="alert" className="alert alert-error mt-3 text-sm">
                        {paymentError}
                      </p>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary mt-3"
                      disabled={payPending}
                      onClick={startPayment}
                    >
                      {payPending && (
                        <span className="loading loading-spinner loading-sm" aria-hidden="true" />
                      )}
                      {payPending
                        ? "Starting secure checkout..."
                        : request.paymentStatus === "FAILED"
                          ? "Retry payment"
                          : "Pay Now"}
                    </button>
                  </div>
                )}
              </DetailCard>

              <DetailCard title="Waste categories">
                <div className="space-y-4">
                  {request.categories.map((category) => (
                    <article key={category.category} className="rounded-lg border border-base-300 p-4">
                      <h3 className="font-semibold">{category.name}</h3>
                      <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-3">
                        <div>
                          <dt className="text-base-content/70">Estimated weight</dt>
                          <dd className="font-medium">{category.estimatedWeight} kg</dd>
                        </div>
                        <div>
                          <dt className="text-base-content/70">Actual weight</dt>
                          <dd className="font-medium">
                            {category.actualWeight === null ? "Not recorded" : `${category.actualWeight} kg`}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-base-content/70">Saved price per kg</dt>
                          <dd className="font-medium">{formatMoney(category.unitPrice)}</dd>
                        </div>
                      </dl>
                      {category.description && (
                        <p className="mt-3 text-sm text-base-content/70">{category.description}</p>
                      )}
                      {category.notes && (
                        <p className="mt-2 text-sm">
                          <span className="font-medium">Collection note:</span> {category.notes}
                        </p>
                      )}
                      {category.wasteImage && (
                        <a
                          href={category.wasteImage}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-3 inline-block"
                        >
                          <Image
                            src={category.wasteImage}
                            alt={`${category.name} waste`}
                            width={560}
                            height={360}
                            unoptimized
                            className="h-40 w-full rounded-md object-cover sm:w-64"
                          />
                          <span className="sr-only">Open uploaded waste image in a new tab</span>
                        </a>
                      )}
                    </article>
                  ))}
                  <p className="text-sm text-base-content/70">
                    Total estimated weight: {request.estimatedTotalWeight} kg
                    {request.actualTotalWeight !== null &&
                      ` · Total actual weight: ${request.actualTotalWeight} kg`}
                  </p>
                </div>
              </DetailCard>

              <DetailCard title="Assigned Operator">
                {request.assignedOperator ? (
                  <dl className="space-y-2 text-sm">
                    <div>
                      <dt className="text-base-content/70">Name</dt>
                      <dd className="font-medium">{request.assignedOperator.name}</dd>
                    </div>
                    <div>
                      <dt className="text-base-content/70">Email</dt>
                      <dd className="font-medium">{request.assignedOperator.email}</dd>
                    </div>
                    {request.assignedOperator.phone && (
                      <div>
                        <dt className="text-base-content/70">Phone</dt>
                        <dd className="font-medium">{request.assignedOperator.phone}</dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className="text-sm text-base-content/70">An Operator has not been assigned yet.</p>
                )}
                {request.collectionNotes && (
                  <div className="mt-4">
                    <h3 className="text-sm font-semibold">Collection notes</h3>
                    <p className="mt-1 whitespace-pre-wrap text-sm">{request.collectionNotes}</p>
                  </div>
                )}
                {request.collectionProofImage && (
                  <a
                    href={request.collectionProofImage}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-block"
                  >
                    <Image
                      src={request.collectionProofImage}
                      alt="Collection proof"
                      width={560}
                      height={360}
                      unoptimized
                      className="h-40 w-full rounded-md object-cover sm:w-64"
                    />
                    <span className="sr-only">Open collection proof image in a new tab</span>
                  </a>
                )}
              </DetailCard>

              <DetailCard title="Status timeline">
                {request.statusHistory.length > 0 ? (
                  <ol className="space-y-4 border-l border-base-300 pl-4">
                    {request.statusHistory.map((entry, index) => (
                      <li key={`${entry.status}-${entry.changedAt}-${index}`} className="relative">
                        <span
                          className="absolute -left-[1.32rem] top-1 h-3 w-3 rounded-full bg-primary ring-4 ring-base-100"
                          aria-hidden="true"
                        />
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={entry.status} />
                          <time className="text-xs text-base-content/70" dateTime={entry.changedAt}>
                            {formatDateTime(entry.changedAt)}
                          </time>
                        </div>
                        {entry.note && <p className="mt-1 text-sm text-base-content/70">{entry.note}</p>}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-sm text-base-content/70">No status updates yet.</p>
                )}
                {request.rejectionReason && (
                  <p className="alert alert-error mt-4 text-sm">
                    Rejection reason: {request.rejectionReason}
                  </p>
                )}
                {request.cancelledAt && (
                  <p className="mt-4 text-sm text-base-content/70">
                    Cancelled {formatDateTime(request.cancelledAt)}
                  </p>
                )}
              </DetailCard>

              <DetailCard title="Recycling summary">
                {request.recycling.records.length === 0 ? (
                  <p className="text-sm text-base-content/70">No recycling records yet.</p>
                ) : (
                  <>
                    <p className="text-sm text-base-content/70">
                      {request.recycling.processedCategories} of {request.recycling.totalCategories} categories
                      processed
                    </p>
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                      <div>
                        <dt className="text-base-content/70">Total recyclable</dt>
                        <dd className="font-medium">{request.recycling.totalRecyclableWeight} kg</dd>
                      </div>
                      <div>
                        <dt className="text-base-content/70">Total non-recyclable</dt>
                        <dd className="font-medium">{request.recycling.totalNonRecyclableWeight} kg</dd>
                      </div>
                    </dl>
                    <div className="space-y-3">
                      {request.recycling.records.map((record) => (
                        <article key={record._id} className="rounded-lg border border-base-300 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <h3 className="font-semibold">{record.categoryName}</h3>
                            <StatusBadge status={record.processingStatus} />
                          </div>
                          <p className="mt-2 text-sm">
                            Collected {record.actualWeight} kg · Recyclable {record.recyclableWeight} kg ·
                            Non-recyclable {record.nonRecyclableWeight} kg
                          </p>
                          {record.recyclingCenter && (
                            <p className="mt-1 text-sm">
                              <span className="font-medium">Recycling center:</span> {record.recyclingCenter}
                            </p>
                          )}
                          {record.notes && <p className="mt-1 text-sm">{record.notes}</p>}
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </DetailCard>
            </div>
          </>
        ) : null}
      </main>

      {cancelOpen && request && (
        <CancelRequestModal
          requestNumber={request.requestNumber}
          pending={cancelPending}
          error={cancelError}
          onClose={() => setCancelOpen(false)}
          onConfirm={confirmCancel}
        />
      )}
    </div>
  );
}
