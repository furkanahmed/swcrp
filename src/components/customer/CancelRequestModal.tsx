"use client";

import Modal from "@/components/ui/Modal";

interface CancelRequestModalProps {
  requestNumber: string;
  pending: boolean;
  error: string;
  onClose: () => void;
  onConfirm: () => void;
}

export default function CancelRequestModal({
  requestNumber,
  pending,
  error,
  onClose,
  onConfirm,
}: CancelRequestModalProps) {
  return (
    <Modal title="Cancel collection request?" onClose={onClose}>
      <p className="text-sm text-base-content/80">
        Are you sure you want to cancel <span className="font-mono font-semibold">{requestNumber}</span>?
        This action cannot be undone.
      </p>
      {error && (
        <div role="alert" className="alert alert-error mt-4">
          <span>{error}</span>
        </div>
      )}
      <div className="modal-action">
        <button type="button" className="btn btn-outline" onClick={onClose} disabled={pending}>
          Keep request
        </button>
        <button type="button" className="btn btn-error" onClick={onConfirm} disabled={pending}>
          {pending ? (
            <>
              <span className="loading loading-spinner loading-sm" aria-hidden="true" />
              Cancelling...
            </>
          ) : (
            "Confirm cancellation"
          )}
        </button>
      </div>
    </Modal>
  );
}
