"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import NotificationBell from "@/components/notifications/NotificationBell";
import OperatorRecyclingSection from "@/components/operator/OperatorRecyclingSection";
import { apiFetch } from "@/lib/api";
import {
  formatDateOnly,
  formatMoney,
  getTodayDateString,
  TIME_SLOT_OPTIONS,
} from "@/lib/requestValidation";
import {
  requestStatusBadgeClass,
  requestStatusLabel,
} from "@/lib/requestStatus";
import type {
  OperatorRecyclingSummary,
  OperatorRequestDetails,
} from "@/types/operator";

export default function OperatorRequestDetailsContent({
  requestId,
}: {
  requestId: string;
}) {
  const [request, setRequest] = useState<OperatorRequestDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [scheduledTimeSlot, setScheduledTimeSlot] = useState("");
  const [scheduleErrors, setScheduleErrors] = useState<Record<string, string>>({});
  const [scheduleSaving, setScheduleSaving] = useState(false);
  const [collectionDate, setCollectionDate] = useState("");
  const [actualWeights, setActualWeights] = useState<Record<string, string>>({});
  const [collectionNotes, setCollectionNotes] = useState("");
  const [proofImage, setProofImage] = useState("");
  const [proofUploading, setProofUploading] = useState(false);
  const [proofError, setProofError] = useState("");
  const [collectionErrors, setCollectionErrors] = useState<Record<string, string>>({});
  const [collectionSaving, setCollectionSaving] = useState(false);
  const [feeConfirming, setFeeConfirming] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");

  async function loadRequest() {
    setLoading(true);
    setError("");
    try {
      const response = await apiFetch(`/api/operator/requests/${requestId}`);
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message ?? "Could not load the collection request.");
      }
      const loaded = result.request as OperatorRequestDetails;
      setRequest(loaded);
      setScheduledDate(
        loaded.scheduledDate
          ? String(loaded.scheduledDate).slice(0, 10)
          : String(loaded.preferredDate).slice(0, 10)
      );
      setScheduledTimeSlot(
        loaded.scheduledTimeSlot || loaded.preferredTimeSlot
      );
      setCollectionDate(
        loaded.collectionDate
          ? String(loaded.collectionDate).slice(0, 10)
          : getTodayDateString()
      );
      setCollectionNotes(loaded.collectionNotes);
      setProofImage(loaded.collectionProofImage);
      setActualWeights(
        Object.fromEntries(
          loaded.categories.map((category) => [
            category.category,
            category.actualWeight !== null
              ? String(category.actualWeight)
              : String(category.estimatedWeight),
          ])
        )
      );
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Could not load the collection request."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;

    async function fetchRequest() {
      try {
        const response = await apiFetch(`/api/operator/requests/${requestId}`);
        const result = await response.json().catch(() => null);
        if (cancelled) return;
        if (!response.ok || !result?.success) {
          throw new Error(result?.message ?? "Could not load the collection request.");
        }
        const loaded = result.request as OperatorRequestDetails;
        setRequest(loaded);
        setScheduledDate(
          loaded.scheduledDate
            ? String(loaded.scheduledDate).slice(0, 10)
            : String(loaded.preferredDate).slice(0, 10)
        );
        setScheduledTimeSlot(loaded.scheduledTimeSlot || loaded.preferredTimeSlot);
        setCollectionDate(
          loaded.collectionDate
            ? String(loaded.collectionDate).slice(0, 10)
            : getTodayDateString()
        );
        setCollectionNotes(loaded.collectionNotes);
        setProofImage(loaded.collectionProofImage);
        setActualWeights(
          Object.fromEntries(
            loaded.categories.map((category) => [
              category.category,
              category.actualWeight !== null
                ? String(category.actualWeight)
                : String(category.estimatedWeight),
            ])
          )
        );
      } catch (loadError) {
        if (!cancelled) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load the collection request."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void fetchRequest();
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  async function handleSaveSchedule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setScheduleSaving(true);
    setScheduleErrors({});
    setSuccessMessage("");
    try {
      const response = await apiFetch(
        `/api/operator/requests/${requestId}/schedule`,
        {
          method: "PATCH",
          body: JSON.stringify({
            scheduledDate,
            scheduledTimeSlot,
          }),
        }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        if (result?.errors) setScheduleErrors(result.errors);
        throw new Error(result?.message ?? "Could not save the pickup schedule.");
      }
      setSuccessMessage(result.message);
      await loadRequest();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save the pickup schedule."
      );
    } finally {
      setScheduleSaving(false);
    }
  }

  async function uploadProof(file: File) {
    setProofError("");
    setProofUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const response = await apiFetch("/api/uploads/collection-proof", {
        method: "POST",
        body: formData,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message ?? "Could not upload the proof image.");
      }
      setProofImage(result.url);
    } catch (uploadError) {
      setProofError(
        uploadError instanceof Error
          ? uploadError.message
          : "Could not upload the proof image."
      );
    } finally {
      setProofUploading(false);
    }
  }

  async function handleSaveCollection(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!request) return;

    setCollectionSaving(true);
    setCollectionErrors({});
    setSuccessMessage("");
    try {
      const categories = request.categories.map((category) => ({
        categoryId: category.category,
        actualWeight: actualWeights[category.category],
      }));
      const response = await apiFetch(
        `/api/operator/requests/${requestId}/collect`,
        {
          method: "PATCH",
          body: JSON.stringify({
            collectionDate,
            collectionNotes,
            collectionProofImage: proofImage,
            categories,
          }),
        }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        if (result?.errors) setCollectionErrors(result.errors);
        throw new Error(
          result?.message ?? "Could not save the collection details."
        );
      }
      setSuccessMessage(result.message);
      await loadRequest();
    } catch (saveError) {
      setError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save the collection details."
      );
    } finally {
      setCollectionSaving(false);
    }
  }

  async function handleConfirmFinalFee() {
    setFeeConfirming(true);
    setError("");
    setSuccessMessage("");
    try {
      // The backend calculates the amount itself; no fee or price is sent.
      const response = await apiFetch(
        `/api/operator/requests/${requestId}/confirm-fee`,
        { method: "PATCH", body: JSON.stringify({}) }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(result?.message ?? "Could not confirm the final fee.");
      }
      setSuccessMessage(result.message);
      await loadRequest();
    } catch (confirmError) {
      setError(
        confirmError instanceof Error
          ? confirmError.message
          : "Could not confirm the final fee."
      );
    } finally {
      setFeeConfirming(false);
    }
  }

  function handleRecyclingUpdated(recycling: OperatorRecyclingSummary) {
    setRequest((current) =>
      current ? { ...current, recycling } : current
    );
  }

  async function handleRecyclingCompleted(message: string) {
    setSuccessMessage(message);
    await loadRequest();
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-base-200 p-6" aria-busy="true">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="skeleton h-10 w-64" />
          <div className="skeleton h-64 w-full" />
        </div>
      </main>
    );
  }

  if (!request) {
    return (
      <main className="min-h-screen bg-base-200 p-6">
        <div className="mx-auto max-w-3xl">
          <div role="alert" className="alert alert-error">
            <span>{error || "Assigned request not found."}</span>
          </div>
          <Link className="btn btn-primary mt-4" href="/operator/requests">
            Back to assigned requests
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-base-200">
      <header className="border-b border-base-300 bg-base-100">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-4">
              <Link className="link text-sm" href="/operator/requests">
                ← My assigned requests
              </Link>
              <Link className="link text-sm" href="/operator/recycling">
                Recycling queue →
              </Link>
            </div>
            <NotificationBell />
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{request.requestNumber}</h1>
            <span className={`badge ${requestStatusBadgeClass(request.status)}`}>
              {requestStatusLabel(request.status)}
            </span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {error && (
          <div role="alert" className="alert alert-error mb-4">
            <span>{error}</span>
          </div>
        )}
        {successMessage && (
          <div role="status" className="alert alert-success mb-4">
            <span>{successMessage}</span>
          </div>
        )}

        <div className="grid gap-5 lg:grid-cols-3">
          <section className="card border border-base-300 bg-base-100 lg:col-span-2">
            <div className="card-body">
              <h2 className="card-title">1. Request Information</h2>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm text-base-content/70">Customer</dt>
                  <dd className="font-medium">{request.customer?.name ?? "Unknown"}</dd>
                  <dd className="text-sm">{request.customer?.phone || "No phone"}</dd>
                </div>
                <div>
                  <dt className="text-sm text-base-content/70">Pickup address</dt>
                  <dd className="font-medium">{request.pickupAddress}</dd>
                  <dd className="text-sm">{request.areaName}</dd>
                </div>
                <div>
                  <dt className="text-sm text-base-content/70">Preferred pickup</dt>
                  <dd className="font-medium">
                    {formatDateOnly(request.preferredDate)} · {request.preferredTimeSlot}
                  </dd>
                </div>
                <div>
                  <dt className="text-sm text-base-content/70">Estimated fee</dt>
                  <dd className="font-medium">{formatMoney(request.estimatedFee)}</dd>
                </div>
                {request.finalFee !== null && (
                  <div>
                    <dt className="text-sm text-base-content/70">Final fee</dt>
                    <dd className="font-medium">{formatMoney(request.finalFee)}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-4">
                <h3 className="font-semibold">Customer instructions</h3>
                <p className="mt-1 text-sm text-base-content/70">
                  {request.instructions || "No instructions provided."}
                </p>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Estimated weight</th>
                      <th>Actual weight</th>
                      <th>Unit price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {request.categories.map((category) => (
                      <tr key={category.category}>
                        <td>
                          <p className="font-medium">{category.name}</p>
                          {category.description && (
                            <p className="text-xs text-base-content/60">{category.description}</p>
                          )}
                        </td>
                        <td>{category.estimatedWeight} kg</td>
                        <td>{category.actualWeight !== null ? `${category.actualWeight} kg` : "—"}</td>
                        <td>{formatMoney(category.unitPrice)} / kg</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <aside className="space-y-5">
            {request.status === "APPROVED" && (
              <section className="card border border-base-300 bg-base-100">
                <form className="card-body" onSubmit={handleSaveSchedule}>
                  <h2 className="card-title">2. Confirm Schedule</h2>
                  <div>
                    <label className="label" htmlFor="scheduled-date">
                      <span className="label-text">Confirmed pickup date</span>
                    </label>
                    <input
                      id="scheduled-date"
                      type="date"
                      className="input w-full"
                      min={getTodayDateString()}
                      value={scheduledDate}
                      onChange={(event) => setScheduledDate(event.target.value)}
                    />
                    {scheduleErrors.scheduledDate && (
                      <p className="mt-1 text-sm text-error">{scheduleErrors.scheduledDate}</p>
                    )}
                  </div>
                  <div>
                    <label className="label" htmlFor="scheduled-slot">
                      <span className="label-text">Pickup time slot</span>
                    </label>
                    <select
                      id="scheduled-slot"
                      className="select w-full"
                      value={scheduledTimeSlot}
                      onChange={(event) => setScheduledTimeSlot(event.target.value)}
                    >
                      {TIME_SLOT_OPTIONS.map((slot) => (
                        <option key={slot.value} value={slot.value}>
                          {slot.label}
                        </option>
                      ))}
                    </select>
                    {scheduleErrors.scheduledTimeSlot && (
                      <p className="mt-1 text-sm text-error">
                        {scheduleErrors.scheduledTimeSlot}
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={scheduleSaving}
                  >
                    {scheduleSaving && (
                      <span className="loading loading-spinner loading-sm" aria-hidden="true" />
                    )}
                    {scheduleSaving ? "Saving..." : "Confirm schedule"}
                  </button>
                </form>
              </section>
            )}

            {request.status === "SCHEDULED" && (
              <section className="card border border-base-300 bg-base-100">
                <form className="card-body" onSubmit={handleSaveCollection}>
                  <h2 className="card-title">3. Record Collection</h2>
                  <div>
                    <label className="label" htmlFor="collection-date">
                      <span className="label-text">Collection date</span>
                    </label>
                    <input
                      id="collection-date"
                      type="date"
                      className="input w-full"
                      value={collectionDate}
                      onChange={(event) => setCollectionDate(event.target.value)}
                    />
                    {collectionErrors.collectionDate && (
                      <p className="mt-1 text-sm text-error">
                        {collectionErrors.collectionDate}
                      </p>
                    )}
                  </div>

                  {request.categories.map((category) => (
                    <div key={category.category}>
                      <label className="label" htmlFor={`weight-${category.category}`}>
                        <span className="label-text">
                          {category.name} actual weight (kg)
                        </span>
                      </label>
                      <input
                        id={`weight-${category.category}`}
                        type="number"
                        min="0.001"
                        max="10000"
                        step="0.001"
                        className="input w-full"
                        value={actualWeights[category.category] ?? ""}
                        onChange={(event) =>
                          setActualWeights((current) => ({
                            ...current,
                            [category.category]: event.target.value,
                          }))
                        }
                      />
                    </div>
                  ))}
                  {collectionErrors.categories && (
                    <p className="text-sm text-error">{collectionErrors.categories}</p>
                  )}

                  <div>
                    <label className="label" htmlFor="collection-notes">
                      <span className="label-text">Collection notes (optional)</span>
                    </label>
                    <textarea
                      id="collection-notes"
                      className="textarea w-full"
                      maxLength={500}
                      value={collectionNotes}
                      onChange={(event) => setCollectionNotes(event.target.value)}
                    />
                    {collectionErrors.collectionNotes && (
                      <p className="mt-1 text-sm text-error">
                        {collectionErrors.collectionNotes}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="label" htmlFor="collection-proof">
                      <span className="label-text">Proof image (optional)</span>
                    </label>
                    <input
                      id="collection-proof"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="file-input w-full"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) void uploadProof(file);
                      }}
                    />
                    {proofUploading && (
                      <p
                        className="mt-1 flex items-center gap-2 text-sm text-base-content/70"
                        role="status"
                      >
                        <span
                          className="loading loading-spinner loading-xs"
                          aria-hidden="true"
                        />
                        Uploading...
                      </p>
                    )}
                    {proofError && (
                      <p className="mt-1 text-sm text-error">{proofError}</p>
                    )}
                    {proofImage && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={proofImage}
                        alt="Collection proof"
                        className="mt-2 h-40 w-full rounded-lg object-cover"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={collectionSaving || proofUploading}
                  >
                    {collectionSaving && (
                      <span className="loading loading-spinner loading-sm" aria-hidden="true" />
                    )}
                    {collectionSaving ? "Saving..." : "Save collection"}
                  </button>
                </form>
              </section>
            )}

            {request.status === "COLLECTED" && (
              <section className="card border border-base-300 bg-base-100">
                <div className="card-body">
                  <h2 className="card-title">4. Final Fee</h2>
                  <p className="text-sm text-base-content/70">
                    Calculated by the system from each category&apos;s actual
                    collected weight and saved price per kg. The amount cannot
                    be edited.
                  </p>
                  {request.calculatedFinalFee !== null ? (
                    <>
                      <p className="font-mono text-2xl font-semibold">
                        {formatMoney(request.calculatedFinalFee)}
                      </p>
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={feeConfirming}
                        onClick={() => void handleConfirmFinalFee()}
                      >
                        {feeConfirming && (
                          <span className="loading loading-spinner loading-sm" aria-hidden="true" />
                        )}
                        {feeConfirming ? "Confirming..." : "Confirm final fee"}
                      </button>
                    </>
                  ) : (
                    <p className="text-sm text-error">
                      Actual collected weights are incomplete, so the final fee
                      cannot be calculated yet.
                    </p>
                  )}
                </div>
              </section>
            )}
          </aside>
        </div>

        {(request.status === "PAID" || request.status === "COMPLETED") && (
          <div className="mt-5">
            <OperatorRecyclingSection
              request={request}
              onRecyclingUpdated={handleRecyclingUpdated}
              onCompleted={handleRecyclingCompleted}
            />
          </div>
        )}
      </div>
    </main>
  );
}
