"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import Modal from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api";
import {
  CANCELLABLE_REQUEST_STATUSES,
  requestStatusBadgeClass,
  requestStatusLabel,
} from "@/lib/requestStatus";
import {
  formatDateOnly,
  formatMoney,
  timeSlotLabel,
} from "@/lib/requestValidation";
import type { AdminRequestDetails } from "@/types/request";

function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-BD", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

interface OperatorOption {
  _id: string;
  name: string;
  email: string;
  active: boolean;
}

export default function AdminRequestDetailsContent({ requestId }: { requestId: string }) {
  const [request, setRequest] = useState<AdminRequestDetails | null>(null);
  const [operators, setOperators] = useState<OperatorOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [feedback, setFeedback] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionBusy, setActionBusy] = useState(false);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [reassignOpen, setReassignOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [selectedOperator, setSelectedOperator] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setLoadError("");
      try {
        const [requestResponse, operatorResponse] = await Promise.all([
          apiFetch(`/api/admin/requests/${requestId}`),
          apiFetch("/api/admin/operators?page=1&limit=100&status=active&sort=name_asc"),
        ]);
        const [requestResult, operatorResult] = await Promise.all([
          requestResponse.json().catch(() => null),
          operatorResponse.json().catch(() => null),
        ]);
        if (cancelled) return;
        if (!requestResponse.ok || !requestResult?.success) {
          throw new Error(requestResult?.message ?? "Could not load request details.");
        }
        setRequest(requestResult.request as AdminRequestDetails);
        if (operatorResponse.ok && operatorResult?.success) {
          setOperators(
            (operatorResult.operators as OperatorOption[]).filter((operator) => operator.active)
          );
        }
      } catch (error) {
        if (!cancelled) {
          setRequest(null);
          setLoadError(
            error instanceof Error ? error.message : "Could not load request details."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [requestId, refreshKey]);

  async function runAction(path: string, body: Record<string, unknown>) {
    setActionBusy(true);
    setActionError("");
    setFeedback("");
    try {
      const response = await apiFetch(path, {
        method: "PATCH",
        body: JSON.stringify(body),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message ?? "The action could not be completed.");
      }
      setFeedback(result.message ?? "Request updated successfully.");
      setApproveOpen(false);
      setRejectOpen(false);
      setReassignOpen(false);
      setCancelOpen(false);
      setRejectReason("");
      setSelectedOperator("");
      setRefreshKey((key) => key + 1);
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "The action could not be completed."
      );
    } finally {
      setActionBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="skeleton h-10 w-64" />
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className="skeleton h-48 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (loadError || !request) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div role="alert" className="alert alert-error">
          <span className="flex-1">{loadError || "Request not found."}</span>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => setRefreshKey((key) => key + 1)}
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  const canCancel = (CANCELLABLE_REQUEST_STATUSES as readonly string[]).includes(
    request.status
  );

  return (
    <div className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-primary">
              EcoCollect Admin
            </p>
            <h1 className="mt-1 font-mono text-2xl font-semibold">{request.requestNumber}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/admin/requests" prefetch={false} className="btn btn-outline btn-sm">
              Back to requests
            </Link>
            <NotificationBell />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {feedback && (
          <div role="status" className="alert alert-success mb-4">
            <span className="flex-1">{feedback}</span>
          </div>
        )}
        {actionError && (
          <div role="alert" className="alert alert-error mb-4">
            <span className="flex-1">{actionError}</span>
          </div>
        )}

        <section className="mb-4 flex flex-wrap items-center gap-2">
          <span className={`badge ${requestStatusBadgeClass(request.status)} whitespace-nowrap`}>
            {requestStatusLabel(request.status)}
          </span>
          <span className={`badge ${requestStatusBadgeClass(request.paymentStatus)} whitespace-nowrap`}>
            {request.paymentStatus}
          </span>
          {request.status === "REQUESTED" && (
            <button type="button" className="btn btn-primary btn-sm" onClick={() => setApproveOpen(true)}>
              Approve and assign
            </button>
          )}
          {canCancel && (
            <>
              {request.assignedOperator && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setReassignOpen(true)}>
                  Reassign
                </button>
              )}
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setRejectOpen(true)}>
                Reject
              </button>
              <button type="button" className="btn btn-error btn-sm" onClick={() => setCancelOpen(true)}>
                Cancel
              </button>
            </>
          )}
        </section>

        <div className="grid gap-4 lg:grid-cols-3">
          <section className="card border border-base-300 bg-base-100">
            <div className="card-body">
              <h2 className="card-title">Customer</h2>
              <p className="font-medium">{request.customer?.name ?? "Unknown customer"}</p>
              <p className="text-sm text-base-content/70">{request.customer?.email ?? ""}</p>
              <p className="text-sm text-base-content/70">{request.customer?.phone ?? ""}</p>
              <h3 className="mt-3 font-semibold">Pickup</h3>
              <p>{request.pickupAddress}</p>
              <p className="text-sm text-base-content/70">{request.areaName}</p>
              <p className="text-sm">
                {formatDateOnly(request.preferredDate)} · {timeSlotLabel(request.preferredTimeSlot)}
              </p>
              {request.instructions && (
                <p className="mt-2 text-sm"><span className="font-medium">Instructions:</span> {request.instructions}</p>
              )}
            </div>
          </section>

          <section className="card border border-base-300 bg-base-100">
            <div className="card-body">
              <h2 className="card-title">Assignment</h2>
              <p><span className="font-medium">Operator:</span> {request.assignedOperator?.name ?? "Unassigned"}</p>
              {request.assignedOperator && (
                <>
                  <p className="text-sm text-base-content/70">{request.assignedOperator.email}</p>
                  <p className="text-sm text-base-content/70">{request.assignedOperator.phone}</p>
                </>
              )}
              <p className="mt-3"><span className="font-medium">Scheduled:</span> {request.scheduledDate ? formatDateOnly(request.scheduledDate) : "Not scheduled"}</p>
              {request.scheduledTimeSlot && <p className="text-sm">{timeSlotLabel(request.scheduledTimeSlot)}</p>}
              {request.collectionDate && (
                <p className="mt-2 text-sm"><span className="font-medium">Collected:</span> {formatDateTime(request.collectionDate)}</p>
              )}
              {request.rejectionReason && (
                <p className="mt-3 text-sm"><span className="font-medium">Rejection reason:</span> {request.rejectionReason}</p>
              )}
            </div>
          </section>

          <section className="card border border-base-300 bg-base-100">
            <div className="card-body">
              <h2 className="card-title">Fees and payment</h2>
              <p><span className="font-medium">Estimated fee:</span> {formatMoney(request.estimatedFee)}</p>
              <p><span className="font-medium">Final fee:</span> {formatMoney(request.finalFee ?? 0)}</p>
              {request.payment ? (
                <>
                  <p className="mt-2 text-sm"><span className="font-medium">Method:</span> {request.payment.method}</p>
                  <p className="text-sm"><span className="font-medium">Amount:</span> {formatMoney(request.payment.amount)}</p>
                  <p className="text-sm"><span className="font-medium">Status:</span> {request.payment.status}</p>
                  {request.payment.transactionId && (
                    <p className="break-all text-sm"><span className="font-medium">Transaction:</span> {request.payment.transactionId}</p>
                  )}
                  {request.payment.paidAt && (
                    <p className="text-sm"><span className="font-medium">Paid:</span> {formatDateTime(request.payment.paidAt)}</p>
                  )}
                  {request.payment.failureReason && (
                    <p className="text-sm"><span className="font-medium">Failure reason:</span> {request.payment.failureReason}</p>
                  )}
                </>
              ) : (
                <p className="mt-2 text-sm text-base-content/70">No payment record.</p>
              )}
            </div>
          </section>
        </div>

        <section className="mt-4 card border border-base-300 bg-base-100">
          <div className="card-body">
            <h2 className="card-title">Waste categories</h2>
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Estimated weight</th>
                    <th>Actual weight</th>
                    <th>Saved price/kg</th>
                  </tr>
                </thead>
                <tbody>
                  {request.categories.map((category) => (
                    <tr key={category.category}>
                      <td>{category.name}</td>
                      <td>{category.estimatedWeight} kg</td>
                      <td>{category.actualWeight === null ? "—" : `${category.actualWeight} kg`}</td>
                      <td>{formatMoney(category.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-2">
          <div className="card border border-base-300 bg-base-100">
            <div className="card-body">
              <h2 className="card-title">Status timeline</h2>
              <ul className="space-y-3">
                {request.statusHistory.map((entry, index) => (
                  <li key={`${entry.status}-${index}`} className="border-l-2 border-primary pl-3">
                    <p className="font-medium">{requestStatusLabel(entry.status)}</p>
                    <p className="text-xs text-base-content/60">{formatDateTime(entry.changedAt)}</p>
                    {entry.note && <p className="text-sm">{entry.note}</p>}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="card border border-base-300 bg-base-100">
            <div className="card-body">
              <h2 className="card-title">Recycling summary</h2>
              {request.recycling.records.length === 0 ? (
                <p className="text-sm text-base-content/70">No recycling records.</p>
              ) : (
                <>
                  <p className="text-sm">
                    Recyclable: {request.recycling.totalRecyclableWeight} kg · Non-recyclable: {request.recycling.totalNonRecyclableWeight} kg
                  </p>
                  <div className="mt-3 space-y-2">
                    {request.recycling.records.map((record) => (
                      <div key={record._id} className="rounded-lg border border-base-300 p-3 text-sm">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="font-medium">{record.categoryName}</p>
                          <span className={`badge badge-sm ${requestStatusBadgeClass(record.processingStatus)}`}>
                            {requestStatusLabel(record.processingStatus)}
                          </span>
                        </div>
                        <p className="mt-1">Collected: {record.actualWeight} kg</p>
                        <p>{record.recyclableWeight} kg recyclable · {record.nonRecyclableWeight} kg non-recyclable</p>
                        {record.recyclingCenter && <p>Center: {record.recyclingCenter}</p>}
                        {record.notes && <p className="whitespace-pre-wrap">Notes: {record.notes}</p>}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      {approveOpen && (
        <Modal title="Approve and assign operator" onClose={() => setApproveOpen(false)}>
          <div>
            <label htmlFor="approve-operator" className="mb-1 block text-sm font-medium">Active operator</label>
            <select
              id="approve-operator"
              className="select w-full"
              value={selectedOperator}
              onChange={(event) => setSelectedOperator(event.target.value)}
            >
              <option value="">Select an operator</option>
              {operators.map((operator) => (
                <option key={operator._id} value={operator._id}>
                  {operator.name} ({operator.email})
                </option>
              ))}
            </select>
            {actionError && <p role="alert" className="mt-2 text-sm text-error">{actionError}</p>}
            <div className="modal-action">
              <button type="button" className="btn btn-outline" onClick={() => setApproveOpen(false)}>Cancel</button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={!selectedOperator || actionBusy}
                onClick={() => runAction(`/api/admin/requests/${request._id}/approve`, { operatorId: selectedOperator })}
              >
                {actionBusy ? "Saving..." : "Approve"}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {rejectOpen && (
        <Modal title="Reject collection request" onClose={() => setRejectOpen(false)}>
          <label htmlFor="reject-reason" className="mb-1 block text-sm font-medium">Rejection reason</label>
          <textarea
            id="reject-reason"
            className="textarea w-full"
            rows={4}
            value={rejectReason}
            onChange={(event) => setRejectReason(event.target.value)}
          />
          {actionError && <p role="alert" className="mt-2 text-sm text-error">{actionError}</p>}
          <div className="modal-action">
            <button type="button" className="btn btn-outline" onClick={() => setRejectOpen(false)}>Cancel</button>
            <button
              type="button"
              className="btn btn-error"
              disabled={actionBusy || rejectReason.trim().length < 3}
              onClick={() => runAction(`/api/admin/requests/${request._id}/reject`, { reason: rejectReason })}
            >
              {actionBusy ? "Saving..." : "Reject"}
            </button>
          </div>
        </Modal>
      )}

      {reassignOpen && (
        <Modal title="Reassign operator" onClose={() => setReassignOpen(false)}>
          <label htmlFor="reassign-operator" className="mb-1 block text-sm font-medium">Active operator</label>
          <select
            id="reassign-operator"
            className="select w-full"
            value={selectedOperator}
            onChange={(event) => setSelectedOperator(event.target.value)}
          >
            <option value="">Select an operator</option>
            {operators.map((operator) => (
              <option key={operator._id} value={operator._id}>
                {operator.name} ({operator.email})
              </option>
            ))}
          </select>
          {actionError && <p role="alert" className="mt-2 text-sm text-error">{actionError}</p>}
          <div className="modal-action">
            <button type="button" className="btn btn-outline" onClick={() => setReassignOpen(false)}>Cancel</button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!selectedOperator || actionBusy}
              onClick={() => runAction(`/api/admin/requests/${request._id}/reassign`, { operatorId: selectedOperator })}
            >
              {actionBusy ? "Saving..." : "Reassign"}
            </button>
          </div>
        </Modal>
      )}

      {cancelOpen && (
        <Modal title="Cancel collection request" onClose={() => setCancelOpen(false)}>
          <p>Cancel request <span className="font-mono font-semibold">{request.requestNumber}</span>? This cannot be undone.</p>
          {actionError && <p role="alert" className="mt-2 text-sm text-error">{actionError}</p>}
          <div className="modal-action">
            <button type="button" className="btn btn-outline" onClick={() => setCancelOpen(false)}>Keep request</button>
            <button
              type="button"
              className="btn btn-error"
              disabled={actionBusy}
              onClick={() => runAction(`/api/admin/requests/${request._id}/cancel`, {})}
            >
              {actionBusy ? "Cancelling..." : "Cancel request"}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
