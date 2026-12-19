"use client";

import { useState, type FormEvent } from "react";
import Modal from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import {
  OPERATOR_EMAIL_MAX,
  OPERATOR_NAME_MAX,
  OPERATOR_PASSWORD_MAX,
  OPERATOR_PASSWORD_MIN,
  OPERATOR_PHONE_MAX,
  validateOperatorProfile,
  type OperatorFieldErrors,
} from "@/lib/operatorValidation";
import type { Operator } from "@/types/operator";

interface OperatorFormModalProps {
  operator: Operator | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}

export default function OperatorFormModal({
  operator,
  onClose,
  onSaved,
}: OperatorFormModalProps) {
  const isEdit = operator !== null;

  // Mounted fresh for every open (keyed by page), so initial state is enough.
  const [name, setName] = useState(operator?.name ?? "");
  const [email, setEmail] = useState(operator?.email ?? "");
  const [phone, setPhone] = useState(operator?.phone ?? "");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState(operator ? operator.active : true);
  const [errors, setErrors] = useState<OperatorFieldErrors>({});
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

  function validateFields(): OperatorFieldErrors {
    const nextErrors = validateOperatorProfile({ name, email, phone });

    if (!isEdit) {
      if (!password) {
        nextErrors.password = "Temporary password is required.";
      } else if (password.length < OPERATOR_PASSWORD_MIN) {
        nextErrors.password = `Temporary password must be at least ${OPERATOR_PASSWORD_MIN} characters.`;
      } else if (password.length > OPERATOR_PASSWORD_MAX) {
        nextErrors.password = `Temporary password must be ${OPERATOR_PASSWORD_MAX} characters or less.`;
      }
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
      if (isEdit) {
        const response = await apiFetch(`/api/admin/operators/${operator._id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: name.trim(),
            email: email.trim().toLowerCase(),
            phone: phone.trim(),
            active,
          }),
        });
        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          if (result?.errors && typeof result.errors === "object") {
            setErrors(result.errors as OperatorFieldErrors);
          }
          setFormError(result?.message ?? "Could not save the operator. Please try again.");
          return;
        }

        onSaved(result.message ?? "Operator updated successfully.");
        return;
      }

      // Operator accounts are auth accounts, so Better Auth's admin plugin
      // creates the credential (hashes the password) and enforces admin-only access.
      const result = await authClient.admin.createUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role: "operator",
        data: { phone: phone.trim() },
      });

      if (result.error) {
        const errorCode = (result.error as { code?: string }).code ?? "";
        const message =
          result.error.message ?? "Could not create the operator. Please try again.";

        if (
          errorCode === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ||
          /already exists|another email/i.test(message)
        ) {
          setErrors({ email: "An account with this email already exists." });
        } else if (errorCode === "INVALID_EMAIL") {
          setErrors({ email: "Enter a valid email address." });
        } else if (/password/i.test(message) || errorCode.startsWith("PASSWORD_")) {
          setErrors({ password: message });
        } else {
          setFormError(message);
        }
        return;
      }

      onSaved("Operator created successfully.");
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not save the operator. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal title={isEdit ? "Edit operator" : "Add operator"} onClose={onClose}>
      {formError && (
        <div role="alert" className="alert alert-error mb-4">
          <span>{formError}</span>
        </div>
      )}

      <form className="flex flex-col gap-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="operator-name">
            Full name <span className="text-error">*</span>
          </label>
          <input
            id="operator-name"
            className={`input w-full ${errors.name ? "input-error" : ""}`}
            type="text"
            value={name}
            maxLength={OPERATOR_NAME_MAX}
            placeholder="e.g. Rahim Uddin"
            autoComplete="off"
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "operator-name-error" : undefined}
            onChange={(event) => {
              setName(event.target.value);
              clearFieldError("name");
            }}
          />
          {errors.name && (
            <p id="operator-name-error" className="mt-1 text-sm text-error" role="alert">
              {errors.name}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="operator-email">
            Email <span className="text-error">*</span>
          </label>
          <input
            id="operator-email"
            className={`input w-full ${errors.email ? "input-error" : ""}`}
            type="email"
            inputMode="email"
            value={email}
            maxLength={OPERATOR_EMAIL_MAX}
            placeholder="operator@example.com"
            autoComplete="off"
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "operator-email-error" : undefined}
            onChange={(event) => {
              setEmail(event.target.value);
              clearFieldError("email");
            }}
          />
          {errors.email && (
            <p id="operator-email-error" className="mt-1 text-sm text-error" role="alert">
              {errors.email}
            </p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium" htmlFor="operator-phone">
            Phone number <span className="text-error">*</span>
          </label>
          <input
            id="operator-phone"
            className={`input w-full ${errors.phone ? "input-error" : ""}`}
            type="tel"
            inputMode="tel"
            value={phone}
            maxLength={OPERATOR_PHONE_MAX}
            placeholder="e.g. 01712345678"
            autoComplete="off"
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone ? "operator-phone-error" : undefined}
            onChange={(event) => {
              setPhone(event.target.value);
              clearFieldError("phone");
            }}
          />
          {errors.phone && (
            <p id="operator-phone-error" className="mt-1 text-sm text-error" role="alert">
              {errors.phone}
            </p>
          )}
        </div>

        {!isEdit && (
          <div>
            <label className="mb-1 block text-sm font-medium" htmlFor="operator-password">
              Temporary password <span className="text-error">*</span>
            </label>
            <input
              id="operator-password"
              className={`input w-full ${errors.password ? "input-error" : ""}`}
              type="password"
              value={password}
              maxLength={OPERATOR_PASSWORD_MAX}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.password)}
              aria-describedby={
                errors.password ? "operator-password-error" : "operator-password-hint"
              }
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
              }}
            />
            {errors.password ? (
              <p id="operator-password-error" className="mt-1 text-sm text-error" role="alert">
                {errors.password}
              </p>
            ) : (
              <p id="operator-password-hint" className="mt-1 text-xs text-base-content/70">
                At least {OPERATOR_PASSWORD_MIN} characters. Share this temporary password
                with the operator so they can sign in.
              </p>
            )}
          </div>
        )}

        {isEdit && (
          <label className="flex cursor-pointer items-center gap-3">
            <input
              id="operator-active"
              type="checkbox"
              className="toggle toggle-primary"
              checked={active}
              onChange={(event) => setActive(event.target.checked)}
            />
            <span className="text-sm font-medium">
              Active {active ? "(can sign in and be assigned requests)" : "(sign-in blocked)"}
            </span>
          </label>
        )}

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
            {saving ? "Saving..." : isEdit ? "Save changes" : "Create operator"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
