"use client";

import { useState, type FormEvent } from "react";
import Modal from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api";
import type { Area } from "@/types/area";

interface AreaFormModalProps {
  area: Area | null;
  onClose: () => void;
  onSaved: (area: Area, message: string) => void;
}

type FieldErrors = Record<string, string>;

export default function AreaFormModal({
  area,
  onClose,
  onSaved,
}: AreaFormModalProps) {
  const isEdit = area !== null;

  // Mounted fresh for every open (keyed by page), so initial state is enough.
  const [name, setName] = useState(area?.name ?? "");
  const [city, setCity] = useState(area?.city ?? "");
  const [description, setDescription] = useState(area?.description ?? "");
  const [active, setActive] = useState(area ? area.active : true);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  function clearFieldError(field: string) {
    setErrors((previous) => {
      if (!(field in previous)) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
  }

  function validateFields(): FieldErrors {
    const nextErrors: FieldErrors = {};
    const trimmedName = name.trim();
    const trimmedCity = city.trim();
    const trimmedDescription = description.trim();

    if (!trimmedName) {
      nextErrors.name = "Area name is required.";
    } else if (trimmedName.length > 80) {
      nextErrors.name = "Area name must be 80 characters or less.";
    }

    if (!trimmedCity) {
      nextErrors.city = "City or district is required.";
    } else if (trimmedCity.length > 80) {
      nextErrors.city = "City or district must be 80 characters or less.";
    }

    if (!trimmedDescription) {
      nextErrors.description = "Short description is required.";
    } else if (trimmedDescription.length > 500) {
      nextErrors.description = "Short description must be 500 characters or less.";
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

    try {
      const response = await apiFetch(
        isEdit ? `/api/admin/areas/${area._id}` : "/api/admin/areas",
        {
          method: isEdit ? "PATCH" : "POST",
          body: JSON.stringify({
            name: name.trim(),
            city: city.trim(),
            description: description.trim(),
            active,
          }),
        }
      );
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        if (result?.errors && typeof result.errors === "object") {
          setErrors(result.errors as FieldErrors);
        }
        setFormError(result?.message ?? "Could not save the area. Please try again.");
        return;
      }

      onSaved(result.area as Area, result.message ?? "Area saved.");
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : "Could not save the area. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      title={isEdit ? "Edit service area" : "Add service area"}
      onClose={onClose}
    >
      {formError && (
        <div role="alert" className="alert alert-error mb-4">
          <span>{formError}</span>
        </div>
      )}

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="area-name">
            Area name <span className="text-error">*</span>
          </label>
          <input
            id="area-name"
            className={`input w-full ${errors.name ? "input-error" : ""}`}
            type="text"
            value={name}
            maxLength={80}
            placeholder="e.g. Dhanmondi"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "area-name-error" : undefined}
            onChange={(event) => {
              setName(event.target.value);
              clearFieldError("name");
            }}
          />
          {errors.name && (
            <p id="area-name-error" className="mt-1 text-sm text-error" role="alert">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="area-city">
            City or district <span className="text-error">*</span>
          </label>
          <input
            id="area-city"
            className={`input w-full ${errors.city ? "input-error" : ""}`}
            type="text"
            value={city}
            maxLength={80}
            placeholder="e.g. Dhaka"
            aria-invalid={Boolean(errors.city)}
            aria-describedby={errors.city ? "area-city-error" : undefined}
            onChange={(event) => {
              setCity(event.target.value);
              clearFieldError("city");
            }}
          />
          {errors.city && (
            <p id="area-city-error" className="mt-1 text-sm text-error" role="alert">
              {errors.city}
            </p>
          )}
        </div>

        <div>
          <label
            className="mb-1 block text-sm font-medium"
            htmlFor="area-description"
          >
            Short description <span className="text-error">*</span>
          </label>
          <textarea
            id="area-description"
            className={`textarea w-full ${errors.description ? "textarea-error" : ""}`}
            rows={3}
            value={description}
            maxLength={500}
            placeholder="Short description shown to customers."
            aria-invalid={Boolean(errors.description)}
            aria-describedby={
              errors.description ? "area-description-error" : undefined
            }
            onChange={(event) => {
              setDescription(event.target.value);
              clearFieldError("description");
            }}
          />
          {errors.description && (
            <p
              id="area-description-error"
              className="mt-1 text-sm text-error"
              role="alert"
            >
              {errors.description}
            </p>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-3">
          <input
            id="area-active"
            type="checkbox"
            className="toggle toggle-primary"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
          />
          <span className="text-sm font-medium">
            Active {active ? "(available to customers)" : "(hidden from new requests)"}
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
            {saving && (
              <span className="loading loading-spinner loading-sm" aria-hidden="true" />
            )}
            {saving ? "Saving..." : isEdit ? "Save changes" : "Create area"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
