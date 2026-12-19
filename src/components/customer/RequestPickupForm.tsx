"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { IMAGE_ACCEPT_ATTRIBUTE, validateImageFile } from "@/lib/imageRules";
import { requestStatusBadgeClass, requestStatusLabel } from "@/lib/requestStatus";
import {
  CATEGORY_DESCRIPTION_MAX,
  ESTIMATED_WEIGHT_MAX,
  INSTRUCTIONS_MAX,
  MAX_CATEGORIES,
  PICKUP_ADDRESS_MAX,
  TIME_SLOT_OPTIONS,
  areaOptionLabel,
  calculateEstimatedFee,
  formatDateOnly,
  formatMoney,
  getTodayDateString,
  timeSlotLabel,
  validateCategoryDescription,
  validatePickupFields,
  validateWeight,
  type PickupFieldErrors,
  type PickupFields,
  type QuantityFieldErrors,
} from "@/lib/requestValidation";
import type { Area } from "@/types/area";
import type { Category } from "@/types/category";
import type { CreatedRequest } from "@/types/request";

const STEPS = [
  { number: 1, label: "Select categories" },
  { number: 2, label: "Estimated quantities" },
  { number: 3, label: "Pickup information" },
  { number: 4, label: "Review request" },
  { number: 5, label: "Submit request" },
] as const;

const STEP_HEADINGS: Record<number, string> = {
  1: "Select waste categories",
  2: "Enter estimated waste quantities",
  3: "Pickup information",
  4: "Review your request",
  5: "Request submitted",
};

interface CategoryDraft {
  weight: string;
  description: string;
  previewUrl: string;
  uploadedUrl: string;
  uploadedName: string;
  uploading: boolean;
  uploadError: string;
}

const EMPTY_DRAFT: CategoryDraft = {
  weight: "",
  description: "",
  previewUrl: "",
  uploadedUrl: "",
  uploadedName: "",
  uploading: false,
  uploadError: "",
};

const EMPTY_PICKUP: PickupFields = {
  pickupAddress: "",
  areaId: "",
  preferredDate: "",
  preferredTimeSlot: "",
  instructions: "",
};

interface RequestPickupFormProps {
  onCreateAnother: () => void;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-error" role="alert">
      {message}
    </p>
  );
}

function formatWeight(weight: number): string {
  return weight.toLocaleString(undefined, { maximumFractionDigits: 3 });
}

export default function RequestPickupForm({ onCreateAnother }: RequestPickupFormProps) {
  // Active categories and active service areas both come from the Admin data.
  const [categories, setCategories] = useState<Category[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");
  const [optionsReloadKey, setOptionsReloadKey] = useState(0);

  const [step, setStep] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [categorySelectionError, setCategorySelectionError] = useState("");
  const [drafts, setDrafts] = useState<Record<string, CategoryDraft>>({});
  const [quantityErrors, setQuantityErrors] = useState<Record<string, QuantityFieldErrors>>({});
  const [pickup, setPickup] = useState<PickupFields>(EMPTY_PICKUP);
  const [pickupErrors, setPickupErrors] = useState<PickupFieldErrors>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<CreatedRequest | null>(null);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const draftsRef = useRef(drafts);

  useEffect(() => {
    draftsRef.current = drafts;
  }, [drafts]);

  // Revoke every local preview URL when the form unmounts.
  useEffect(() => {
    return () => {
      for (const draft of Object.values(draftsRef.current)) {
        if (draft.previewUrl) URL.revokeObjectURL(draft.previewUrl);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setOptionsLoading(true);
      setOptionsError("");

      try {
        const [categoriesResponse, areasResponse] = await Promise.all([
          apiFetch("/api/categories"),
          apiFetch("/api/areas"),
        ]);
        const [categoriesResult, areasResult] = await Promise.all([
          categoriesResponse.json().catch(() => null),
          areasResponse.json().catch(() => null),
        ]);
        if (cancelled) return;

        if (
          !categoriesResponse.ok ||
          !categoriesResult?.success ||
          !areasResponse.ok ||
          !areasResult?.success
        ) {
          throw new Error("Could not load waste categories and service areas. Please try again.");
        }

        setCategories(categoriesResult.categories as Category[]);
        setAreas(areasResult.areas as Area[]);
      } catch (error) {
        if (cancelled) return;
        setOptionsError(
          error instanceof Error
            ? error.message
            : "Could not load the request form. Please try again."
        );
        setCategories([]);
        setAreas([]);
      } finally {
        if (!cancelled) setOptionsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [optionsReloadKey]);

  useEffect(() => {
    headingRef.current?.focus();
    window.scrollTo(0, 0);
  }, [step]);

  const selectedCategories = selectedIds
    .map((id) => categories.find((category) => category._id === id))
    .filter((category): category is Category => Boolean(category));

  const reviewItems = selectedCategories.map((category) => {
    const draft = drafts[category._id] ?? EMPTY_DRAFT;
    const weight = Number(draft.weight);
    const safeWeight = Number.isFinite(weight) ? weight : 0;
    return {
      category,
      draft,
      weight: safeWeight,
      lineTotal: safeWeight * category.pricePerKg,
    };
  });

  const estimatedFee = calculateEstimatedFee(
    reviewItems.map((item) => ({
      estimatedWeight: item.weight,
      unitPrice: item.category.pricePerKg,
    }))
  );

  function clearQuantityError(id: string, field: keyof QuantityFieldErrors) {
    setQuantityErrors((previous) => {
      const entry = previous[id];
      if (!entry || !(field in entry)) return previous;

      const nextEntry = { ...entry };
      delete nextEntry[field];
      const next = { ...previous };
      if (Object.keys(nextEntry).length === 0) {
        delete next[id];
      } else {
        next[id] = nextEntry;
      }
      return next;
    });
  }

  function toggleCategory(id: string) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
      setCategorySelectionError("");
      return;
    }

    if (selectedIds.length >= MAX_CATEGORIES) {
      setCategorySelectionError(
        `You can select up to ${MAX_CATEGORIES} waste categories in one request.`
      );
      return;
    }

    setSelectedIds([...selectedIds, id]);
    setCategorySelectionError("");
    setDrafts((previous) =>
      previous[id] ? previous : { ...previous, [id]: { ...EMPTY_DRAFT } }
    );
  }

  function updateDraft(id: string, changes: Partial<CategoryDraft>) {
    setDrafts((previous) => ({
      ...previous,
      [id]: { ...(previous[id] ?? EMPTY_DRAFT), ...changes },
    }));
  }

  async function handleImageChange(id: string, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    const previousPreview = drafts[id]?.previewUrl;
    if (previousPreview) URL.revokeObjectURL(previousPreview);

    if (!file) {
      updateDraft(id, {
        previewUrl: "",
        uploadedUrl: "",
        uploadedName: "",
        uploading: false,
        uploadError: "",
      });
      return;
    }

    const validationMessage = validateImageFile(file);
    if (validationMessage) {
      event.target.value = "";
      updateDraft(id, {
        previewUrl: "",
        uploadedUrl: "",
        uploadedName: "",
        uploading: false,
        uploadError: validationMessage,
      });
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    updateDraft(id, {
      previewUrl,
      uploadedUrl: "",
      uploadedName: file.name,
      uploading: true,
      uploadError: "",
    });
    clearQuantityError(id, "image");

    const formData = new FormData();
    formData.append("image", file);

    try {
      const response = await apiFetch("/api/uploads/waste-image", {
        method: "POST",
        body: formData,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.success || typeof result.url !== "string") {
        throw new Error(result?.message ?? "Image upload failed. Please try again.");
      }

      // Ignore the result if the image was removed or replaced while uploading.
      setDrafts((previous) => {
        const current = previous[id];
        if (!current || current.previewUrl !== previewUrl) return previous;
        return {
          ...previous,
          [id]: {
            ...current,
            uploadedUrl: result.url as string,
            uploading: false,
            uploadError: "",
          },
        };
      });
      clearQuantityError(id, "image");
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Image upload failed. Please try again.";
      setDrafts((previous) => {
        const current = previous[id];
        if (!current || current.previewUrl !== previewUrl) return previous;
        return {
          ...previous,
          [id]: { ...current, uploading: false, uploadError: message },
        };
      });
    }
  }

  function removeImage(id: string) {
    const draft = drafts[id];
    if (draft?.previewUrl) URL.revokeObjectURL(draft.previewUrl);
    updateDraft(id, {
      previewUrl: "",
      uploadedUrl: "",
      uploadedName: "",
      uploading: false,
      uploadError: "",
    });
    clearQuantityError(id, "image");
  }

  function validateQuantityStep(): boolean {
    const nextErrors: Record<string, QuantityFieldErrors> = {};

    for (const id of selectedIds) {
      const draft = drafts[id] ?? EMPTY_DRAFT;
      const errorsForCategory: QuantityFieldErrors = {};

      const weightError = validateWeight(draft.weight);
      if (weightError) errorsForCategory.weight = weightError;

      const descriptionError = validateCategoryDescription(draft.description);
      if (descriptionError) errorsForCategory.description = descriptionError;

      if (draft.uploading) {
        errorsForCategory.image = "Please wait for the image upload to finish.";
      } else if (draft.uploadError) {
        errorsForCategory.image = draft.uploadError;
      }

      if (Object.keys(errorsForCategory).length > 0) {
        nextErrors[id] = errorsForCategory;
      }
    }

    setQuantityErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function updatePickup(field: keyof PickupFields, value: string) {
    setPickup((previous) => ({ ...previous, [field]: value }));
    setPickupErrors((previous) => {
      if (!(field in previous)) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function validatePickupStep(): PickupFieldErrors {
    const nextErrors = validatePickupFields(pickup);
    if (pickup.areaId && !areas.some((area) => area._id === pickup.areaId)) {
      nextErrors.areaId = "Select an active service area.";
    }
    setPickupErrors(nextErrors);
    return nextErrors;
  }

  function handleContinueFromCategories() {
    if (selectedIds.length === 0) {
      setCategorySelectionError("Select at least one waste category to continue.");
      return;
    }
    setCategorySelectionError("");
    setStep(2);
  }

  function handleContinueFromQuantities() {
    if (!validateQuantityStep()) return;
    setStep(3);
  }

  function handleContinueFromPickup() {
    if (Object.keys(validatePickupStep()).length > 0) return;
    setStep(4);
  }

  async function handleSubmit() {
    if (submitting) return;

    if (!validateQuantityStep()) {
      setStep(2);
      return;
    }

    if (Object.keys(validatePickupStep()).length > 0) {
      setStep(3);
      return;
    }

    setFormError("");
    setSubmitting(true);

    try {
      const payload = {
        categories: selectedIds.map((id) => {
          const draft = drafts[id] ?? EMPTY_DRAFT;
          return {
            categoryId: id,
            estimatedWeight: Number(draft.weight),
            ...(draft.description.trim() ? { description: draft.description.trim() } : {}),
            ...(draft.uploadedUrl ? { wasteImage: draft.uploadedUrl } : {}),
          };
        }),
        areaId: pickup.areaId,
        pickupAddress: pickup.pickupAddress.trim(),
        preferredDate: pickup.preferredDate,
        preferredTimeSlot: pickup.preferredTimeSlot,
        ...(pickup.instructions.trim() ? { instructions: pickup.instructions.trim() } : {}),
      };

      const response = await apiFetch("/api/requests", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        if (result?.errors && typeof result.errors === "object") {
          const serverErrors = result.errors as Record<string, string>;
          const nextPickupErrors: PickupFieldErrors = {};
          for (const field of [
            "pickupAddress",
            "areaId",
            "preferredDate",
            "preferredTimeSlot",
            "instructions",
          ] as const) {
            if (serverErrors[field]) nextPickupErrors[field] = serverErrors[field];
          }

          if (Object.keys(nextPickupErrors).length > 0) {
            setPickupErrors(nextPickupErrors);
            setStep(3);
            return;
          }
          if (serverErrors.categories) {
            setFormError(serverErrors.categories);
            return;
          }
        }

        setFormError(result?.message ?? "Could not submit the request. Please try again.");
        return;
      }

      setSubmitted(result.request as CreatedRequest);
      setStep(5);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not submit the request. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (optionsLoading) {
    return (
      <section
        className="card border border-base-300 bg-base-100 shadow-sm"
        aria-busy="true"
      >
        <div className="card-body gap-4 p-5">
          <span role="status" className="sr-only">
            Loading waste categories and service areas...
          </span>
          <div className="skeleton h-7 w-56" aria-hidden="true" />
          <div className="grid gap-3 sm:grid-cols-5" aria-hidden="true">
            {STEPS.map((item) => (
              <div key={item.number} className="skeleton h-14 w-full rounded-lg" />
            ))}
          </div>
          <div className="skeleton h-24 w-full rounded-lg" aria-hidden="true" />
          <div className="skeleton h-24 w-full rounded-lg" aria-hidden="true" />
          <div className="skeleton h-10 w-36 self-end rounded-lg" aria-hidden="true" />
        </div>
      </section>
    );
  }

  if (optionsError) {
    return (
      <div role="alert" className="alert alert-error">
        <span className="flex-1">{optionsError}</span>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => setOptionsReloadKey((key) => key + 1)}
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <ol
        className="grid grid-cols-2 gap-2 sm:grid-cols-5"
        aria-label="Request pickup progress"
      >
        {STEPS.map((item) => {
          const isCurrent = step === item.number;
          const isDone = step > item.number;
          return (
            <li
              key={item.number}
              aria-current={isCurrent ? "step" : undefined}
              className={`rounded-lg border px-3 py-2 text-sm ${
                isCurrent
                  ? "border-primary bg-primary text-primary-content"
                  : isDone
                    ? "border-primary/30 bg-primary/10 text-primary"
                    : "border-base-300 bg-base-100 text-base-content/70"
              }`}
            >
              <span className="font-mono text-xs">
                Step {item.number}
                {isDone ? " ✓" : ""}
              </span>
              <p className="font-medium">{item.label}</p>
            </li>
          );
        })}
      </ol>

      <section className="card border border-base-300 bg-base-100 shadow-sm">
        <div className="card-body gap-5 p-5">
          <div>
            <h2
              ref={headingRef}
              tabIndex={-1}
              className="text-xl font-semibold outline-none"
            >
              {STEP_HEADINGS[step]}
            </h2>
            {step === 1 && (
              <p className="mt-1 text-sm text-base-content/70">
                Choose every waste category you want collected. You can select more than one.
              </p>
            )}
          </div>

          {/* Step 1: Select Waste Categories */}
          {step === 1 && (
            <>
              {categories.length === 0 ? (
                <div className="rounded-lg border border-base-300 bg-base-200 p-6 text-center">
                  <p className="font-medium">No active waste categories are available right now.</p>
                  <p className="mt-1 text-sm text-base-content/70">
                    Please check again later once Admin adds active categories.
                  </p>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {categories.map((category) => {
                    const selected = selectedIds.includes(category._id);
                    return (
                      <label
                        key={category._id}
                        className={`card cursor-pointer border bg-base-100 shadow-sm transition-colors ${
                          selected
                            ? "border-primary ring-2 ring-primary/30"
                            : "border-base-300 hover:border-primary/40"
                        }`}
                      >
                        <div className="card-body gap-3 p-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="overflow-hidden rounded-lg border border-base-300 bg-base-200">
                              <Image
                                src={category.image}
                                alt={`${category.name} category image`}
                                width={240}
                                height={180}
                                unoptimized
                                className="h-24 w-32 object-cover"
                              />
                            </div>
                            <input
                              type="checkbox"
                              className="checkbox checkbox-primary checkbox-sm"
                              checked={selected}
                              aria-label={`Select ${category.name}`}
                              onChange={() => toggleCategory(category._id)}
                            />
                          </div>

                          <div>
                            <h3 className="font-semibold">{category.name}</h3>
                            <p className="mt-1 text-sm text-base-content/70">
                              {category.description}
                            </p>
                          </div>

                          {category.examples.length > 0 && (
                            <p className="text-xs text-base-content/70">
                              <span className="font-semibold">Examples:</span>{" "}
                              {category.examples.join(", ")}
                            </p>
                          )}

                          <p className="mt-auto pt-1 text-sm font-semibold">
                            <span className="font-mono tabular-nums">
                              {formatMoney(category.pricePerKg)}
                            </span>{" "}
                            <span className="font-normal text-base-content/70">per kg</span>
                          </p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              )}

              <FieldError id="category-selection-error" message={categorySelectionError} />

              <div className="flex flex-col-reverse gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-base-content/70" aria-live="polite">
                  {selectedIds.length}{" "}
                  {selectedIds.length === 1 ? "category" : "categories"} selected
                </p>
                <button
                  type="button"
                  className="btn btn-primary sm:self-end"
                  onClick={handleContinueFromCategories}
                  disabled={categories.length === 0}
                >
                  Continue to quantities
                </button>
              </div>
            </>
          )}

          {/* Step 2: Enter Estimated Waste Quantity */}
          {step === 2 && (
            <>
              <p className="text-sm text-base-content/70">
                Enter an estimated weight in kilograms for each selected category. This is only
                for initial pricing and planning; the Operator records the actual weight after
                collection.
              </p>

              <div className="flex flex-col gap-4">
                {selectedCategories.map((category) => {
                  const draft = drafts[category._id] ?? EMPTY_DRAFT;
                  const errors = quantityErrors[category._id] ?? {};
                  const imageError = errors.image || draft.uploadError;
                  const inputKey = `${category._id}-${draft.previewUrl ? "with-image" : "empty"}`;

                  return (
                    <section
                      key={category._id}
                      className="rounded-lg border border-base-300 bg-base-100 p-4"
                      aria-label={`${category.name} estimated quantity`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="shrink-0 overflow-hidden rounded-lg border border-base-300 bg-base-200">
                          <Image
                            src={category.image}
                            alt=""
                            width={80}
                            height={64}
                            unoptimized
                            className="h-16 w-20 object-cover"
                          />
                        </div>
                        <div>
                          <h3 className="font-semibold">{category.name}</h3>
                          <p className="text-sm text-base-content/70">
                            Unit price:{" "}
                            <span className="font-mono tabular-nums">
                              {formatMoney(category.pricePerKg)}
                            </span>{" "}
                            per kg
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-4 md:grid-cols-2">
                        <div>
                          <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor={`weight-${category._id}`}
                          >
                            Estimated weight (kg) <span className="text-error">*</span>
                          </label>
                          <input
                            id={`weight-${category._id}`}
                            className={`input w-full ${errors.weight ? "input-error" : ""}`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            max={ESTIMATED_WEIGHT_MAX}
                            step="any"
                            value={draft.weight}
                            placeholder="e.g. 5"
                            aria-invalid={Boolean(errors.weight)}
                            aria-describedby={
                              errors.weight ? `weight-${category._id}-error` : undefined
                            }
                            onChange={(event) => {
                              updateDraft(category._id, { weight: event.target.value });
                              clearQuantityError(category._id, "weight");
                            }}
                          />
                          <FieldError
                            id={`weight-${category._id}-error`}
                            message={errors.weight}
                          />
                        </div>

                        <div>
                          <label
                            className="mb-1 block text-sm font-medium"
                            htmlFor={`description-${category._id}`}
                          >
                            Description (optional)
                          </label>
                          <textarea
                            id={`description-${category._id}`}
                            className={`textarea min-h-20 w-full ${
                              errors.description ? "textarea-error" : ""
                            }`}
                            value={draft.description}
                            maxLength={CATEGORY_DESCRIPTION_MAX}
                            placeholder="Optional details about this waste"
                            aria-invalid={Boolean(errors.description)}
                            aria-describedby={
                              errors.description
                                ? `description-${category._id}-error`
                                : undefined
                            }
                            onChange={(event) => {
                              updateDraft(category._id, { description: event.target.value });
                              clearQuantityError(category._id, "description");
                            }}
                          />
                          <FieldError
                            id={`description-${category._id}-error`}
                            message={errors.description}
                          />
                        </div>
                      </div>

                      <div className="mt-4">
                        <label
                          className="mb-1 block text-sm font-medium"
                          htmlFor={`waste-image-${category._id}`}
                        >
                          Waste image (optional)
                        </label>
                        <input
                          key={inputKey}
                          id={`waste-image-${category._id}`}
                          className={`file-input w-full ${imageError ? "file-input-error" : ""}`}
                          type="file"
                          accept={IMAGE_ACCEPT_ATTRIBUTE}
                          aria-invalid={Boolean(imageError)}
                          aria-describedby={
                            imageError
                              ? `waste-image-${category._id}-error`
                              : `waste-image-${category._id}-help`
                          }
                          onChange={(event) => handleImageChange(category._id, event)}
                        />
                        {imageError ? (
                          <p
                            id={`waste-image-${category._id}-error`}
                            className="mt-1 text-sm text-error"
                            role="alert"
                          >
                            {imageError}
                          </p>
                        ) : (
                          <p
                            id={`waste-image-${category._id}-help`}
                            className="mt-1 text-sm text-base-content/70"
                          >
                            JPG, PNG, or WebP, up to 5 MB.
                          </p>
                        )}

                        {draft.previewUrl && (
                          <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-start">
                            <div className="overflow-hidden rounded-lg border border-base-300 bg-base-200">
                              <Image
                                src={draft.previewUrl}
                                alt={`Waste image preview for ${category.name}`}
                                width={176}
                                height={144}
                                unoptimized
                                className="h-28 w-36 object-cover"
                              />
                            </div>
                            <div className="flex flex-col gap-2">
                              <p className="text-sm break-all text-base-content/70">
                                {draft.uploadedName}
                              </p>
                              {draft.uploading ? (
                                <p className="flex items-center gap-2 text-sm" role="status">
                                  <span
                                    className="loading loading-spinner loading-sm"
                                    aria-hidden="true"
                                  />
                                  Uploading image...
                                </p>
                              ) : draft.uploadedUrl ? (
                                <p className="text-sm font-medium text-success">Image uploaded</p>
                              ) : null}
                              <button
                                type="button"
                                className="btn btn-outline btn-xs self-start"
                                onClick={() => removeImage(category._id)}
                              >
                                Remove image
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </section>
                  );
                })}
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setStep(1)}
                >
                  Back to categories
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleContinueFromQuantities}
                >
                  Continue to pickup information
                </button>
              </div>
            </>
          )}

          {/* Step 3: Pickup Information */}
          {step === 3 && (
            <>
              <p className="text-sm text-base-content/70">
                Tell us where and when the waste should be collected. Only active service areas
                managed by Admin are available.
              </p>

              {areas.length === 0 && (
                <div role="alert" className="alert alert-warning">
                  <span>No active service areas are available right now. Please try again later.</span>
                </div>
              )}

              <div className="flex flex-col gap-4">
                <div>
                  <label
                    className="mb-1 block text-sm font-medium"
                    htmlFor="pickup-address"
                  >
                    Pickup address <span className="text-error">*</span>
                  </label>
                  <textarea
                    id="pickup-address"
                    className={`textarea min-h-20 w-full ${
                      pickupErrors.pickupAddress ? "textarea-error" : ""
                    }`}
                    value={pickup.pickupAddress}
                    maxLength={PICKUP_ADDRESS_MAX}
                    placeholder="House, road, landmark"
                    aria-invalid={Boolean(pickupErrors.pickupAddress)}
                    aria-describedby={
                      pickupErrors.pickupAddress ? "pickup-address-error" : undefined
                    }
                    onChange={(event) => updatePickup("pickupAddress", event.target.value)}
                  />
                  <FieldError
                    id="pickup-address-error"
                    message={pickupErrors.pickupAddress}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium" htmlFor="pickup-area">
                    City or area <span className="text-error">*</span>
                  </label>
                  <select
                    id="pickup-area"
                    className={`select w-full ${pickupErrors.areaId ? "select-error" : ""}`}
                    value={pickup.areaId}
                    disabled={areas.length === 0}
                    aria-invalid={Boolean(pickupErrors.areaId)}
                    aria-describedby={pickupErrors.areaId ? "pickup-area-error" : "pickup-area-help"}
                    onChange={(event) => updatePickup("areaId", event.target.value)}
                  >
                    <option value="">Select an active service area</option>
                    {areas.map((area) => (
                      <option key={area._id} value={area._id}>
                        {areaOptionLabel(area)}
                      </option>
                    ))}
                  </select>
                  <FieldError id="pickup-area-error" message={pickupErrors.areaId} />
                  {!pickupErrors.areaId && (
                    <p id="pickup-area-help" className="mt-1 text-sm text-base-content/70">
                      Format: Area name - City/District.
                    </p>
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      className="mb-1 block text-sm font-medium"
                      htmlFor="pickup-date"
                    >
                      Preferred pickup date <span className="text-error">*</span>
                    </label>
                    <input
                      id="pickup-date"
                      className={`input w-full ${pickupErrors.preferredDate ? "input-error" : ""}`}
                      type="date"
                      min={getTodayDateString()}
                      value={pickup.preferredDate}
                      aria-invalid={Boolean(pickupErrors.preferredDate)}
                      aria-describedby={
                        pickupErrors.preferredDate ? "pickup-date-error" : undefined
                      }
                      onChange={(event) => updatePickup("preferredDate", event.target.value)}
                    />
                    <FieldError
                      id="pickup-date-error"
                      message={pickupErrors.preferredDate}
                    />
                  </div>

                  <div>
                    <label
                      className="mb-1 block text-sm font-medium"
                      htmlFor="pickup-slot"
                    >
                      Preferred time slot <span className="text-error">*</span>
                    </label>
                    <select
                      id="pickup-slot"
                      className={`select w-full ${
                        pickupErrors.preferredTimeSlot ? "select-error" : ""
                      }`}
                      value={pickup.preferredTimeSlot}
                      aria-invalid={Boolean(pickupErrors.preferredTimeSlot)}
                      aria-describedby={
                        pickupErrors.preferredTimeSlot ? "pickup-slot-error" : undefined
                      }
                      onChange={(event) =>
                        updatePickup("preferredTimeSlot", event.target.value)
                      }
                    >
                      <option value="">Select a time slot</option>
                      {TIME_SLOT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                    <FieldError
                      id="pickup-slot-error"
                      message={pickupErrors.preferredTimeSlot}
                    />
                  </div>
                </div>

                <div>
                  <label
                    className="mb-1 block text-sm font-medium"
                    htmlFor="pickup-instructions"
                  >
                    Additional instructions (optional)
                  </label>
                  <textarea
                    id="pickup-instructions"
                    className={`textarea min-h-24 w-full ${
                      pickupErrors.instructions ? "textarea-error" : ""
                    }`}
                    value={pickup.instructions}
                    maxLength={INSTRUCTIONS_MAX}
                    placeholder="Gate code, preferred entry, or other notes for the collection team"
                    aria-invalid={Boolean(pickupErrors.instructions)}
                    aria-describedby={
                      pickupErrors.instructions ? "pickup-instructions-error" : undefined
                    }
                    onChange={(event) => updatePickup("instructions", event.target.value)}
                  />
                  <FieldError
                    id="pickup-instructions-error"
                    message={pickupErrors.instructions}
                  />
                </div>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setStep(2)}
                >
                  Back to quantities
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleContinueFromPickup}
                >
                  Review request
                </button>
              </div>
            </>
          )}

          {/* Step 4: Review Request */}
          {step === 4 && (
            <>
              <p className="text-sm text-base-content/70">
                Check the details below before submitting. The estimated fee is calculated on
                the backend from each category&apos;s estimated weight and current Admin pricing.
              </p>

              {formError && (
                <div role="alert" className="alert alert-error">
                  <span className="flex-1">{formError}</span>
                </div>
              )}

              <div className="flex flex-col gap-5">
                <section aria-labelledby="review-categories-heading">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 id="review-categories-heading" className="font-semibold">
                      Selected categories and quantities
                    </h3>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      disabled={submitting}
                      onClick={() => setStep(1)}
                    >
                      Edit categories
                    </button>
                  </div>
                  <div className="rounded-lg border border-base-300 bg-base-100 p-4">
                    <ul className="flex flex-col divide-y divide-base-300">
                      {reviewItems.map(({ category, draft, weight, lineTotal }) => (
                        <li
                          key={category._id}
                          className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:justify-between"
                        >
                          <div className="flex gap-3">
                            <div className="shrink-0 overflow-hidden rounded-lg border border-base-300 bg-base-200">
                              <Image
                                src={category.image}
                                alt=""
                                width={80}
                                height={64}
                                unoptimized
                                className="h-16 w-20 object-cover"
                              />
                            </div>
                            <div>
                              <p className="font-semibold">{category.name}</p>
                              <p className="text-sm text-base-content/70">
                                {formatWeight(weight)} kg ×{" "}
                                <span className="font-mono">{formatMoney(category.pricePerKg)}</span>{" "}
                                per kg
                              </p>
                              {draft.description.trim() && (
                                <p className="mt-1 text-sm text-base-content/70">
                                  Note: {draft.description.trim()}
                                </p>
                              )}
                              {draft.previewUrl && (
                                <div className="mt-2 overflow-hidden rounded-lg border border-base-300 bg-base-200">
                                  <Image
                                    src={draft.previewUrl}
                                    alt={`Waste image for ${category.name}`}
                                    width={96}
                                    height={72}
                                    unoptimized
                                    className="h-16 w-20 object-cover"
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                          <p className="font-mono text-sm font-semibold tabular-nums sm:text-right">
                            {formatMoney(lineTotal)}
                          </p>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-4 flex flex-col gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <p className="text-sm text-base-content/70">
                        Estimated collection fee
                      </p>
                      <p className="font-mono text-2xl font-semibold tabular-nums">
                        {formatMoney(estimatedFee)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-2 flex justify-end">
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      disabled={submitting}
                      onClick={() => setStep(2)}
                    >
                      Edit quantities
                    </button>
                  </div>
                </section>

                <section aria-labelledby="review-pickup-heading">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 id="review-pickup-heading" className="font-semibold">
                      Pickup information
                    </h3>
                    <button
                      type="button"
                      className="btn btn-ghost btn-xs"
                      disabled={submitting}
                      onClick={() => setStep(3)}
                    >
                      Edit pickup information
                    </button>
                  </div>
                  <dl className="grid gap-4 rounded-lg border border-base-300 bg-base-100 p-4 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <dt className="text-sm text-base-content/70">Pickup address</dt>
                      <dd className="mt-1 font-medium break-words">{pickup.pickupAddress.trim()}</dd>
                    </div>
                    <div>
                      <dt className="text-sm text-base-content/70">City or area</dt>
                      <dd className="mt-1 font-medium">
                        {areas.find((area) => area._id === pickup.areaId)
                          ? areaOptionLabel(
                              areas.find((area) => area._id === pickup.areaId) as Area
                            )
                          : "-"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-sm text-base-content/70">Preferred date and time</dt>
                      <dd className="mt-1 font-medium">
                        {formatDateOnly(pickup.preferredDate)} ·{" "}
                        {timeSlotLabel(pickup.preferredTimeSlot)}
                      </dd>
                    </div>
                    <div className="sm:col-span-2">
                      <dt className="text-sm text-base-content/70">
                        Additional instructions
                      </dt>
                      <dd className="mt-1 font-medium break-words">
                        {pickup.instructions.trim() || "None"}
                      </dd>
                    </div>
                  </dl>
                </section>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={submitting}
                  onClick={() => setStep(3)}
                >
                  Back to pickup information
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={submitting}
                  onClick={handleSubmit}
                >
                  {submitting && (
                    <span className="loading loading-spinner loading-sm" aria-hidden="true" />
                  )}
                  {submitting ? "Submitting request..." : "Submit request"}
                </button>
              </div>
            </>
          )}

          {/* Step 5: Confirmation */}
          {step === 5 && submitted && (
            <>
              <div role="status" className="alert alert-success">
                <span className="flex-1">
                  Request submitted successfully. Your request number is{" "}
                  <strong className="font-mono">{submitted.requestNumber}</strong>.
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className={`badge ${requestStatusBadgeClass(submitted.status)}`}>
                  {requestStatusLabel(submitted.status)}
                </span>
                <span className="text-sm text-base-content/70">Request status</span>
                <span className={`badge ${requestStatusBadgeClass(submitted.paymentStatus)}`}>
                  {requestStatusLabel(submitted.paymentStatus)}
                </span>
                <span className="text-sm text-base-content/70">Payment status</span>
              </div>

              <p className="text-sm text-base-content/70">
                Admin will review your request and assign an Operator after approval. You can
                track its status from your dashboard.
              </p>

              <dl className="grid gap-4 rounded-lg border border-base-300 bg-base-100 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-sm text-base-content/70">Request number</dt>
                  <dd className="mt-1 font-mono font-semibold">{submitted.requestNumber}</dd>
                </div>
                <div>
                  <dt className="text-sm text-base-content/70">Estimated collection fee</dt>
                  <dd className="mt-1 font-mono text-lg font-semibold tabular-nums">
                    {formatMoney(submitted.estimatedFee)}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-sm text-base-content/70">Pickup address</dt>
                  <dd className="mt-1 font-medium break-words">{submitted.pickupAddress}</dd>
                </div>
                <div>
                  <dt className="text-sm text-base-content/70">City or area</dt>
                  <dd className="mt-1 font-medium">{submitted.areaName}</dd>
                </div>
                <div>
                  <dt className="text-sm text-base-content/70">Preferred date and time</dt>
                  <dd className="mt-1 font-medium">
                    {formatDateOnly(submitted.preferredDate)} ·{" "}
                    {timeSlotLabel(submitted.preferredTimeSlot)}
                  </dd>
                </div>
                {submitted.instructions && (
                  <div className="sm:col-span-2">
                    <dt className="text-sm text-base-content/70">Additional instructions</dt>
                    <dd className="mt-1 font-medium break-words">{submitted.instructions}</dd>
                  </div>
                )}
              </dl>

              <section aria-labelledby="confirmation-categories-heading">
                <h3 id="confirmation-categories-heading" className="mb-2 font-semibold">
                  Requested waste categories
                </h3>
                <div className="overflow-x-auto rounded-lg border border-base-300 bg-base-100">
                  <table className="table">
                    <caption className="sr-only">
                      Waste categories saved with this collection request
                    </caption>
                    <thead>
                      <tr>
                        <th scope="col">Category</th>
                        <th scope="col">Estimated weight</th>
                        <th scope="col">Unit price per kg</th>
                        <th scope="col" className="text-right">
                          Estimated line fee
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {submitted.categories.map((item) => (
                        <tr key={item.category}>
                          <td>
                            <p className="font-medium">{item.name}</p>
                            {item.description && (
                              <p className="text-sm text-base-content/70">{item.description}</p>
                            )}
                          </td>
                          <td className="font-mono tabular-nums">
                            {formatWeight(item.estimatedWeight)} kg
                          </td>
                          <td className="font-mono tabular-nums">
                            {formatMoney(item.unitPrice)}
                          </td>
                          <td className="text-right font-mono tabular-nums">
                            {formatMoney(item.estimatedWeight * item.unitPrice)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="flex flex-col-reverse gap-3 border-t border-base-300 pt-4 sm:flex-row sm:items-center sm:justify-end">
                <Link href="/dashboard" prefetch={false} className="btn btn-outline">
                  Back to dashboard
                </Link>
                <button type="button" className="btn btn-primary" onClick={onCreateAnother}>
                  Create another request
                </button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
