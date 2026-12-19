"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import Modal from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api";
import { IMAGE_ACCEPT_ATTRIBUTE, validateImageFile } from "@/lib/imageRules";
import type { Category } from "@/types/category";

interface CategoryFormModalProps {
  category: Category | null;
  onClose: () => void;
  onSaved: (category: Category, message: string) => void;
}

type FieldErrors = Record<string, string>;

export default function CategoryFormModal({
  category,
  onClose,
  onSaved,
}: CategoryFormModalProps) {
  const isEdit = category !== null;

  // Mounted fresh for every open (keyed by page), so initial state is enough.
  const [name, setName] = useState(category?.name ?? "");
  const [description, setDescription] = useState(category?.description ?? "");
  const [examplesText, setExamplesText] = useState(
    category ? category.examples.join("\n") : ""
  );
  const [pricePerKg, setPricePerKg] = useState(category ? String(category.pricePerKg) : "");
  const [active, setActive] = useState(category ? category.active : true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  // Revoke the local preview URL when it is replaced or the modal closes.
  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  function clearFieldError(field: string) {
    setErrors((previous) => {
      if (!(field in previous)) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    clearFieldError("image");

    if (!file) {
      setImageFile(null);
      setImagePreview(null);
      return;
    }

    const validationMessage = validateImageFile(file);
    if (validationMessage) {
      setImageFile(null);
      setImagePreview(null);
      setErrors((previous) => ({ ...previous, image: validationMessage }));
      event.target.value = "";
      return;
    }

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  }

  function validateFields(): FieldErrors {
    const nextErrors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedDescription = description.trim();
    const examples = examplesText
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);

    if (!trimmedName) {
      nextErrors.name = "Category name is required.";
    } else if (trimmedName.length > 80) {
      nextErrors.name = "Category name must be 80 characters or less.";
    }

    if (!trimmedDescription) {
      nextErrors.description = "Description is required.";
    } else if (trimmedDescription.length > 1000) {
      nextErrors.description = "Description must be 1000 characters or less.";
    }

    if (examples.length === 0) {
      nextErrors.examples = "Add at least one example of accepted waste.";
    }

    const price = Number(pricePerKg);
    if (pricePerKg.trim() === "" || !Number.isFinite(price)) {
      nextErrors.pricePerKg = "Price per kg must be a valid number.";
    } else if (price < 0) {
      nextErrors.pricePerKg = "Price per kg cannot be negative.";
    }

    if (!isEdit && !imageFile) {
      nextErrors.image = "Category image is required.";
    } else if (imageFile) {
      const validationMessage = validateImageFile(imageFile);
      if (validationMessage) nextErrors.image = validationMessage;
    }

    return nextErrors;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const nextErrors = validateFields();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setSaving(true);

    const formData = new FormData();
    formData.append("name", name.trim());
    formData.append("description", description.trim());
    formData.append("examples", examplesText);
    formData.append("pricePerKg", pricePerKg.trim());
    formData.append("active", active ? "true" : "false");
    if (imageFile) formData.append("image", imageFile);

    try {
      const response = await apiFetch(
        isEdit ? `/api/admin/categories/${category._id}` : "/api/admin/categories",
        { method: isEdit ? "PATCH" : "POST", body: formData }
      );
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        if (result?.errors && typeof result.errors === "object") {
          setErrors(result.errors as FieldErrors);
        }
        setFormError(result?.message ?? "Could not save the category. Please try again.");
        return;
      }

      onSaved(result.category as Category, result.message ?? "Category saved.");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not save the category. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  const currentImage = imagePreview ?? category?.image ?? null;

  return (
    <Modal
      title={isEdit ? "Edit waste category" : "Add waste category"}
      onClose={onClose}
    >
      {formError && (
        <div role="alert" className="alert alert-error mb-4">
          <span>{formError}</span>
        </div>
      )}

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="category-name">
            Category name <span className="text-error">*</span>
          </label>
          <input
            id="category-name"
            className={`input w-full ${errors.name ? "input-error" : ""}`}
            type="text"
            value={name}
            maxLength={80}
            placeholder="e.g. Plastic"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "category-name-error" : undefined}
            onChange={(event) => {
              setName(event.target.value);
              clearFieldError("name");
            }}
          />
          {errors.name && (
            <p id="category-name-error" className="mt-1 text-sm text-error" role="alert">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="category-description">
            Description <span className="text-error">*</span>
          </label>
          <textarea
            id="category-description"
            className={`textarea w-full ${errors.description ? "textarea-error" : ""}`}
            rows={3}
            value={description}
            maxLength={1000}
            placeholder="Short description shown to customers."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={errors.description ? "category-description-error" : undefined}
            onChange={(event) => {
              setDescription(event.target.value);
              clearFieldError("description");
            }}
          />
          {errors.description && (
            <p id="category-description-error" className="mt-1 text-sm text-error" role="alert">
              {errors.description}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="category-examples">
            Examples of accepted waste <span className="text-error">*</span>
          </label>
          <textarea
            id="category-examples"
            className={`textarea w-full ${errors.examples ? "textarea-error" : ""}`}
            rows={4}
            value={examplesText}
            placeholder={"One example per line\ne.g. Plastic bottles\nPlastic bags"}
            aria-invalid={Boolean(errors.examples)}
            aria-describedby={
              errors.examples ? "category-examples-error" : "category-examples-help"
            }
            onChange={(event) => {
              setExamplesText(event.target.value);
              clearFieldError("examples");
            }}
          />
          {errors.examples ? (
            <p id="category-examples-error" className="mt-1 text-sm text-error" role="alert">
              {errors.examples}
            </p>
          ) : (
            <p id="category-examples-help" className="mt-1 text-sm text-base-content/70">
              Write one example per line.
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="category-price">
            Price per kg <span className="text-error">*</span>
          </label>
          <input
            id="category-price"
            className={`input w-full ${errors.pricePerKg ? "input-error" : ""}`}
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            value={pricePerKg}
            placeholder="e.g. 12.50"
            aria-invalid={Boolean(errors.pricePerKg)}
            aria-describedby={errors.pricePerKg ? "category-price-error" : undefined}
            onChange={(event) => {
              setPricePerKg(event.target.value);
              clearFieldError("pricePerKg");
            }}
          />
          {errors.pricePerKg && (
            <p id="category-price-error" className="mt-1 text-sm text-error" role="alert">
              {errors.pricePerKg}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="category-image">
            Category image {isEdit ? "" : <span className="text-error">*</span>}
          </label>
          <input
            id="category-image"
            className={`file-input w-full ${errors.image ? "file-input-error" : ""}`}
            type="file"
            accept={IMAGE_ACCEPT_ATTRIBUTE}
            aria-invalid={Boolean(errors.image)}
            aria-describedby={errors.image ? "category-image-error" : "category-image-help"}
            onChange={handleImageChange}
          />
          {errors.image ? (
            <p id="category-image-error" className="mt-1 text-sm text-error" role="alert">
              {errors.image}
            </p>
          ) : (
            <p id="category-image-help" className="mt-1 text-sm text-base-content/70">
              JPG, PNG, or WebP, up to 5 MB.
              {isEdit ? " Leave empty to keep the current image." : ""}
            </p>
          )}

          {currentImage && (
            <div className="mt-3 overflow-hidden rounded-lg border border-base-300 bg-base-200">
              <Image
                src={currentImage}
                alt={imagePreview ? "Selected category image preview" : "Current category image"}
                width={320}
                height={240}
                unoptimized
                className="h-40 w-full object-cover"
              />
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-3">
          <input
            id="category-active"
            type="checkbox"
            className="toggle toggle-primary"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
          />
          <span className="text-sm font-medium">
            Active {active ? "(shown to customers)" : "(hidden from new requests)"}
          </span>
        </label>

        <div className="modal-action">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
            {saving ? "Saving..." : isEdit ? "Save changes" : "Create category"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
