"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import NotificationBell from "@/components/notifications/NotificationBell";
import { apiFetch } from "@/lib/api";
import { requestStatusBadgeClass, requestStatusLabel } from "@/lib/requestStatus";
import { formatMoney } from "@/lib/requestValidation";
import type {
  PaymentRecord,
  PaymentRequestSummary,
  PaymentVerifyResponse,
} from "@/types/payment";

type ResultStatus = "loading" | "success" | "pending" | "cancelled" | "error";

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

function ResultFallback() {
  return (
    <div className="min-h-screen bg-base-200">
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="card border border-base-300 bg-base-100 shadow-sm" aria-busy="true">
          <div className="card-body items-center space-y-4 text-center">
            <span className="loading loading-spinner loading-lg text-primary" aria-hidden="true" />
            <h1 className="text-xl font-semibold">Loading payment result...</h1>
          </div>
        </div>
      </main>
    </div>
  );
}

function PaymentResultContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id")?.trim() ?? "";
  const cancelled = searchParams.get("cancelled") === "1";

  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<ResultStatus>("loading");
  const [message, setMessage] = useState("");
  const [payment, setPayment] = useState<PaymentRecord | null>(null);
  const [requestSummary, setRequestSummary] = useState<PaymentRequestSummary | null>(null);

  useEffect(() => {
    let ignore = false;

    // Without a session id there is nothing to verify; the render below shows
    // that error without touching state inside this effect.
    if (!sessionId) return;

    async function verifyWithBackend() {
      const response = await apiFetch("/api/payments/verify", {
        method: "POST",
        body: JSON.stringify({ sessionId }),
      });
      const result = (await response.json().catch(() => null)) as PaymentVerifyResponse | null;
      if (ignore) return;

      if (!response.ok || !result?.success) {
        setStatus("error");
        setMessage(result?.message ?? "Could not verify the payment. Please try again.");
        setPayment(result?.payment ?? null);
        setRequestSummary(result?.request ?? null);
        return;
      }

      setPayment(result.payment ?? null);
      setRequestSummary(result.request ?? null);
      setMessage(result.message ?? "");

      if (result.paid) {
        setStatus("success");
      } else {
        setStatus("pending");
      }
    }

    async function run() {
      try {
        if (!cancelled) {
          // The success page never trusts Stripe's redirect alone: the backend
          // retrieves the Checkout Session and verifies it before marking PAID.
          await verifyWithBackend();
          return;
        }

        const response = await apiFetch("/api/payments/cancel", {
          method: "POST",
          body: JSON.stringify({ sessionId }),
        });
        const result = (await response.json().catch(() => null)) as PaymentVerifyResponse | null;
        if (ignore) return;

        if (!response.ok || !result?.success) {
          // A payment can finish while the customer is being redirected back.
          if (result?.paid) {
            await verifyWithBackend();
            return;
          }
          setStatus("error");
          setMessage(result?.message ?? "Could not close the cancelled payment session.");
          setPayment(result?.payment ?? null);
          return;
        }

        setStatus("cancelled");
        setMessage(result.message ?? "Payment was cancelled. You can retry when ready.");
        setPayment(result.payment ?? null);
        setRequestSummary(result.request ?? null);
      } catch (error) {
        if (ignore) return;
        setStatus("error");
        setMessage(
          error instanceof Error ? error.message : "Could not verify the payment. Please try again."
        );
      }
    }

    run();
    return () => {
      ignore = true;
    };
  }, [attempt, cancelled, sessionId]);

  const requestId = requestSummary?._id || payment?.request._id || "";
  const displayStatus: ResultStatus = sessionId ? status : "error";
  const displayMessage = sessionId
    ? message
    : "The payment session id is missing from the return link.";

  function checkAgain() {
    setStatus("loading");
    setMessage("");
    setPayment(null);
    setRequestSummary(null);
    setAttempt((value) => value + 1);
  }

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Customer
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Payment result</h1>
          </div>
          <div className="flex items-center gap-2 sm:self-start">
            <Link href="/dashboard/payments" prefetch={false} className="btn btn-outline btn-sm">
              Payment history
            </Link>
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <section className="card border border-base-300 bg-base-100 shadow-sm">
          <div className="card-body gap-5">
            {displayStatus === "loading" ? (
              <div className="flex flex-col items-center gap-4 py-8 text-center" role="status" aria-live="polite">
                <span className="loading loading-spinner loading-lg text-primary" aria-hidden="true" />
                <h2 className="text-xl font-semibold">Verifying your payment with Stripe...</h2>
                <p className="max-w-md text-sm text-base-content/70">
                  Please wait. We are confirming this payment on the server before updating your
                  request.
                </p>
              </div>
            ) : (
              <>
                <div
                  role={displayStatus === "error" ? "alert" : "status"}
                  className={`alert ${
                    displayStatus === "success"
                      ? "alert-success"
                      : displayStatus === "pending"
                        ? "alert-warning"
                        : displayStatus === "cancelled"
                          ? "alert-info"
                          : "alert-error"
                  }`}
                >
                  <div>
                    <h2 className="font-semibold">
                      {displayStatus === "success"
                        ? "Payment successful"
                        : displayStatus === "pending"
                          ? "Payment not completed yet"
                          : displayStatus === "cancelled"
                            ? "Payment cancelled"
                            : "Payment not completed"}
                    </h2>
                    <p className="mt-1 text-sm">
                      {displayMessage ||
                        (displayStatus === "success"
                          ? "Your payment was verified successfully."
                          : displayStatus === "cancelled"
                            ? "No payment was taken for this attempt. You can retry payment from your request."
                            : "We could not verify a completed payment for this attempt.")}
                    </p>
                  </div>
                </div>

                {payment && (
                  <dl className="grid gap-4 rounded-lg border border-base-300 p-4 text-sm sm:grid-cols-2">
                    <div>
                      <dt className="text-base-content/70">Request number</dt>
                      <dd className="mt-1 font-mono font-medium">
                        {payment.requestNumber || requestSummary?.requestNumber || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-base-content/70">Payment status</dt>
                      <dd className="mt-1">
                        <span className={`badge ${requestStatusBadgeClass(payment.status)}`}>
                          {requestStatusLabel(payment.status)}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-base-content/70">Amount</dt>
                      <dd className="mt-1 font-medium">{formatMoney(payment.amount)}</dd>
                    </div>
                    <div>
                      <dt className="text-base-content/70">Method</dt>
                      <dd className="mt-1 font-medium capitalize">{payment.method}</dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-base-content/70">Transaction ID</dt>
                      <dd className="mt-1 break-all font-mono text-xs font-medium">
                        {payment.transactionId || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-base-content/70">Payment date</dt>
                      <dd className="mt-1 font-medium">{formatDateTime(payment.date)}</dd>
                    </div>
                    {payment.failureReason && (
                      <div>
                        <dt className="text-base-content/70">Reason</dt>
                        <dd className="mt-1 font-medium">{payment.failureReason}</dd>
                      </div>
                    )}
                  </dl>
                )}

                <div className="card-actions flex-wrap justify-end">
                  {displayStatus === "pending" && (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={checkAgain}
                    >
                      Check again
                    </button>
                  )}
                  {requestId && (
                    <Link
                      href={`/dashboard/requests/${requestId}`}
                      prefetch={false}
                      className="btn btn-primary btn-sm"
                    >
                      {displayStatus === "cancelled" || displayStatus === "pending"
                        ? "Go to request"
                        : "View request"}
                    </Link>
                  )}
                  {displayStatus === "cancelled" && !requestId && (
                    <Link href="/dashboard/requests" prefetch={false} className="btn btn-primary btn-sm">
                      Go to my requests
                    </Link>
                  )}
                  <Link href="/dashboard/payments" prefetch={false} className="btn btn-outline btn-sm">
                    View payment history
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function CustomerPaymentResultPage() {
  return (
    <Suspense fallback={<ResultFallback />}>
      <PaymentResultContent />
    </Suspense>
  );
}
