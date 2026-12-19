"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { apiFetch } from "@/lib/api";
import type { Operator } from "@/types/operator";

interface DeleteOperatorModalProps {
  operator: Operator;
  onClose: () => void;
  onDeleted: (message: string) => void;
}

export default function DeleteOperatorModal({
  operator,
  onClose,
  onDeleted,
}: DeleteOperatorModalProps) {
  const [error, setError] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setError("");
    setDeleting(true);

    try {
      const response = await apiFetch(`/api/admin/operators/${operator._id}`, {
        method: "DELETE",
      });
      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        setError(result?.message ?? "Could not delete the operator. Please try again.");
        return;
      }

      onDeleted(result.message ?? "Operator deleted successfully.");
    } catch (fetchError) {
      setError(
        fetchError instanceof Error
          ? fetchError.message
          : "Could not delete the operator. Please try again."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Modal title="Delete operator?" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-base-content/80">
          Are you sure you want to delete <strong>{operator.name}</strong> ({operator.email})?
          Operators with assigned collection requests cannot be deleted — deactivate the
          account instead.
        </p>

        {error && (
          <div role="alert" className="alert alert-error">
            <span>{error}</span>
          </div>
        )}

        <div className="modal-action">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onClose}
            disabled={deleting}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-error"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting && (
              <span className="loading loading-spinner loading-sm" aria-hidden="true" />
            )}
            {deleting ? "Deleting..." : "Confirm delete"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
