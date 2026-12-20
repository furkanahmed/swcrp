"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  allCategoriesProcessed,
  PROCESSING_STATUS_OPTIONS,
  RECYCLING_NOTES_MAX,
  validateRecyclingForm,
  type RecyclingFormErrors,
  type RecyclingFormValues,
} from "@/lib/recyclingValidation";
import {
  requestStatusBadgeClass,
  requestStatusLabel,
} from "@/lib/requestStatus";
import type {
  OperatorRecyclingSummary,
  OperatorRequestDetails,
  ProcessingStatus,
} from "@/types/operator";

interface OperatorRecyclingSectionProps {
  request: OperatorRequestDetails;
  onRecyclingUpdated: (recycling: OperatorRecyclingSummary) => void;
  onCompleted: (message: string) => Promise<void> | void;
}

function buildInitialForms(
  request: OperatorRequestDetails
): Record<string, RecyclingFormValues> {
  const recordsByCategory = new Map(
    request.recycling.records.map((record) => [record.category, record])
  );

  return Object.fromEntries(
    request.categories.map((category) => {
      const record = recordsByCategory.get(category.category);
      return [
        category.category,
        {
          recyclableWeight: record ? String(record.recyclableWeight) : "",
          nonRecyclableWeight: record
            ? String(record.nonRecyclableWeight)
            : "",
          recyclingCenterId: record?.recyclingCenter?._id ?? "",
          notes: record?.notes ?? "",
          processingStatus: record?.processingStatus ?? "PENDING",
        },
      ];
    })
  );
}

function ReadOnlyRecyclingSummary({
  request,
}: {
  request: OperatorRequestDetails;
}) {
  return (
    <section
      id="recycling"
      className="card border border-base-300 bg-base-100 shadow-sm"
    >
      <div className="card-body">
        <h2 className="card-title">Recycling summary</h2>
        {request.recycling.records.length === 0 ? (
          <p className="text-sm text-base-content/70">
            No recycling records yet.
          </p>
        ) : (
          <>
            <p className="text-sm text-base-content/70">
              {request.recycling.processedCategories} of{" "}
              {request.recycling.totalCategories} categories processed
            </p>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-base-content/70">Total recyclable</dt>
                <dd className="font-medium">
                  {request.recycling.totalRecyclableWeight} kg
                </dd>
              </div>
              <div>
                <dt className="text-base-content/70">Total non-recyclable</dt>
                <dd className="font-medium">
                  {request.recycling.totalNonRecyclableWeight} kg
                </dd>
              </div>
            </dl>
            <div className="mt-3 space-y-3">
              {request.recycling.records.map((record) => (
                <article
                  key={record._id}
                  className="rounded-lg border border-base-300 p-4 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold">{record.categoryName}</h3>
                    <span
                      className={`badge ${requestStatusBadgeClass(
                        record.processingStatus
                      )}`}
                    >
                      {requestStatusLabel(record.processingStatus)}
                    </span>
                  </div>
                  <p className="mt-2">
                    Collected {record.actualWeight} kg · Recyclable{" "}
                    {record.recyclableWeight} kg · Non-recyclable{" "}
                    {record.nonRecyclableWeight} kg
                  </p>
                  {record.recyclingCenter && (
                    <p className="mt-1">
                      <span className="font-medium">Recycling center:</span>{" "}
                      {record.recyclingCenter.name}
                    </p>
                  )}
                  {record.notes && (
                    <p className="mt-1 whitespace-pre-wrap">{record.notes}</p>
                  )}
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export default function OperatorRecyclingSection({
  request,
  onRecyclingUpdated,
  onCompleted,
}: OperatorRecyclingSectionProps) {
  const [forms, setForms] = useState<Record<string, RecyclingFormValues>>(
    () => buildInitialForms(request)
  );
  const [errors, setErrors] = useState<Record<string, RecyclingFormErrors>>({});
  const [savingCategory, setSavingCategory] = useState<string | null>(null);
  const [completing, setCompleting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  if (request.status === "COMPLETED") {
    return <ReadOnlyRecyclingSummary request={request} />;
  }

  if (request.status !== "PAID") return null;

  function updateForm(
    categoryId: string,
    field: keyof RecyclingFormValues,
    value: string
  ) {
    setForms((current) => {
      const currentForm = current[categoryId];
      if (!currentForm) return current;
      return {
        ...current,
        [categoryId]: { ...currentForm, [field]: value },
      };
    });
    setErrors((current) => {
      if (!current[categoryId]) return current;
      const next = { ...current };
      delete next[categoryId];
      return next;
    });
  }

  async function handleSaveCategory(categoryId: string) {
    const category = request.categories.find(
      (item) => item.category === categoryId
    );
    const form = forms[categoryId];
    if (!category || !form) return;

    const validationErrors = validateRecyclingForm(
      category.actualWeight,
      form
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors((current) => ({
        ...current,
        [categoryId]: validationErrors,
      }));
      return;
    }

    setSavingCategory(categoryId);
    setFeedback("");
    setErrorMessage("");
    try {
      const response = await apiFetch(
        `/api/operator/requests/${request._id}/recycling`,
        {
          method: "PATCH",
          body: JSON.stringify({
            categoryId,
            recyclableWeight: form.recyclableWeight,
            nonRecyclableWeight: form.nonRecyclableWeight,
            recyclingCenterId: form.recyclingCenterId,
            notes: form.notes,
            processingStatus: form.processingStatus,
          }),
        }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        if (result?.errors) {
          setErrors((current) => ({
            ...current,
            [categoryId]: result.errors as RecyclingFormErrors,
          }));
        }
        throw new Error(
          result?.message ?? "Could not save recycling information."
        );
      }

      const saved = result.record as
        | {
            recyclableWeight: number;
            nonRecyclableWeight: number;
            recyclingCenter: { _id: string; name: string } | null;
            notes: string;
            processingStatus: ProcessingStatus;
          }
        | undefined;
      if (saved) {
        setForms((current) => ({
          ...current,
          [categoryId]: {
            recyclableWeight: String(saved.recyclableWeight),
            nonRecyclableWeight: String(saved.nonRecyclableWeight),
            recyclingCenterId: saved.recyclingCenter?._id ?? "",
            notes: saved.notes,
            processingStatus: saved.processingStatus,
          },
        }));
      }
      if (result.recycling) {
        onRecyclingUpdated(result.recycling as OperatorRecyclingSummary);
      }
      setErrors((current) => {
        const next = { ...current };
        delete next[categoryId];
        return next;
      });
      setFeedback(result.message ?? "Recycling information saved.");
    } catch (saveError) {
      setErrorMessage(
        saveError instanceof Error
          ? saveError.message
          : "Could not save recycling information."
      );
    } finally {
      setSavingCategory(null);
    }
  }

  async function handleComplete() {
    setCompleting(true);
    setFeedback("");
    setErrorMessage("");
    try {
      const response = await apiFetch(
        `/api/operator/requests/${request._id}/complete`,
        { method: "PATCH", body: JSON.stringify({}) }
      );
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success) {
        throw new Error(
          result?.message ?? "Could not complete the collection request."
        );
      }
      await onCompleted(result.message ?? "Request completed successfully.");
    } catch (completeError) {
      setErrorMessage(
        completeError instanceof Error
          ? completeError.message
          : "Could not complete the collection request."
      );
    } finally {
      setCompleting(false);
    }
  }

  const canComplete = allCategoriesProcessed(request.recycling);

  return (
    <section
      id="recycling"
      className="card border border-base-300 bg-base-100 shadow-sm"
    >
      <div className="card-body">
        <h2 className="card-title">5. Waste Sorting &amp; Recycling</h2>
        <p className="text-sm text-base-content/70">
          Record how each collected category was processed. The actual collected
          weight comes from the collection record and cannot be changed here.
          Recyclable and non-recyclable weights must add up to the actual
          collected weight.
        </p>

        {feedback && (
          <div role="status" className="alert alert-success mt-4">
            <span>{feedback}</span>
          </div>
        )}
        {errorMessage && (
          <div role="alert" className="alert alert-error mt-4">
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="mt-4 space-y-4">
          {request.categories.map((category) => {
            const form = forms[category.category];
            if (!form) return null;
            const record = request.recycling.records.find(
              (item) => item.category === category.category
            );
            const categoryErrors = errors[category.category] ?? {};
            const saving = savingCategory === category.category;
            const disabled = saving || completing;

            return (
              <fieldset
                key={category.category}
                className="rounded-lg border border-base-300 p-4"
              >
                <legend className="sr-only">
                  {category.name} recycling
                </legend>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold">{category.name}</h3>
                  <span
                    className={`badge ${
                      record
                        ? requestStatusBadgeClass(record.processingStatus)
                        : "badge-neutral"
                    }`}
                  >
                    {record
                      ? requestStatusLabel(record.processingStatus)
                      : "Not recorded"}
                  </span>
                </div>
                <p className="mt-1 text-sm text-base-content/70">
                  Actual collected weight:{" "}
                  <span className="font-medium text-base-content">
                    {category.actualWeight !== null
                      ? `${category.actualWeight} kg`
                      : "Not available"}
                  </span>
                </p>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`recyclable-${category.category}`}
                      className="mb-1 block text-sm font-medium"
                    >
                      Recyclable weight (kg)
                    </label>
                    <input
                      id={`recyclable-${category.category}`}
                      type="number"
                      min="0"
                      max={category.actualWeight ?? undefined}
                      step="0.001"
                      className="input w-full"
                      value={form.recyclableWeight}
                      disabled={disabled}
                      onChange={(event) =>
                        updateForm(
                          category.category,
                          "recyclableWeight",
                          event.target.value
                        )
                      }
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`non-recyclable-${category.category}`}
                      className="mb-1 block text-sm font-medium"
                    >
                      Non-recyclable weight (kg)
                    </label>
                    <input
                      id={`non-recyclable-${category.category}`}
                      type="number"
                      min="0"
                      max={category.actualWeight ?? undefined}
                      step="0.001"
                      className="input w-full"
                      value={form.nonRecyclableWeight}
                      disabled={disabled}
                      onChange={(event) =>
                        updateForm(
                          category.category,
                          "nonRecyclableWeight",
                          event.target.value
                        )
                      }
                    />
                  </div>
                </div>
                {categoryErrors.weights && (
                  <p className="mt-1 text-sm text-error">
                    {categoryErrors.weights}
                  </p>
                )}

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor={`center-${category.category}`}
                      className="mb-1 block text-sm font-medium"
                    >
                      Recycling center (optional)
                    </label>
                    <select
                      id={`center-${category.category}`}
                      className="select w-full"
                      value={form.recyclingCenterId}
                      disabled={disabled}
                      onChange={(event) =>
                        updateForm(
                          category.category,
                          "recyclingCenterId",
                          event.target.value
                        )
                      }
                    >
                      <option value="">No recycling center selected</option>
                      {request.recyclingCenters.map((center) => (
                        <option key={center._id} value={center._id}>
                          {center.name}
                        </option>
                      ))}
                    </select>
                    {categoryErrors.recyclingCenterId && (
                      <p className="mt-1 text-sm text-error">
                        {categoryErrors.recyclingCenterId}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor={`processing-status-${category.category}`}
                      className="mb-1 block text-sm font-medium"
                    >
                      Processing status
                    </label>
                    <select
                      id={`processing-status-${category.category}`}
                      className="select w-full"
                      value={form.processingStatus}
                      disabled={disabled}
                      onChange={(event) =>
                        updateForm(
                          category.category,
                          "processingStatus",
                          event.target.value
                        )
                      }
                    >
                      {PROCESSING_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    {categoryErrors.processingStatus && (
                      <p className="mt-1 text-sm text-error">
                        {categoryErrors.processingStatus}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4">
                  <label
                    htmlFor={`notes-${category.category}`}
                    className="mb-1 block text-sm font-medium"
                  >
                    Processing notes (optional)
                  </label>
                  <textarea
                    id={`notes-${category.category}`}
                    className="textarea w-full"
                    rows={2}
                    maxLength={RECYCLING_NOTES_MAX}
                    value={form.notes}
                    disabled={disabled}
                    onChange={(event) =>
                      updateForm(category.category, "notes", event.target.value)
                    }
                  />
                  {categoryErrors.notes && (
                    <p className="mt-1 text-sm text-error">
                      {categoryErrors.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={disabled}
                    onClick={() => void handleSaveCategory(category.category)}
                  >
                    {saving && (
                      <span
                        className="loading loading-spinner loading-xs"
                        aria-hidden="true"
                      />
                    )}
                    {saving ? "Saving..." : "Save recycling"}
                  </button>
                </div>
              </fieldset>
            );
          })}
        </div>

        <div className="mt-6 rounded-lg border border-base-300 bg-base-200/60 p-4">
          <h3 className="font-semibold">Complete collection</h3>
          <p className="mt-1 text-sm text-base-content/70">
            {request.recycling.processedCategories} of{" "}
            {request.recycling.totalCategories} categories processed.
            {!canComplete &&
              " Mark every category as PROCESSED to complete this request."}
          </p>
          <button
            type="button"
            className="btn btn-primary mt-3"
            disabled={
              !canComplete || completing || savingCategory !== null
            }
            onClick={() => void handleComplete()}
          >
            {completing && (
              <span
                className="loading loading-spinner loading-sm"
                aria-hidden="true"
              />
            )}
            {completing ? "Completing..." : "Mark request COMPLETED"}
          </button>
        </div>
      </div>
    </section>
  );
}
