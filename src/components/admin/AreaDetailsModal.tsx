"use client";

import Modal from "@/components/ui/Modal";
import type { Area } from "@/types/area";

interface AreaDetailsModalProps {
  area: Area;
  onClose: () => void;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : date.toLocaleString();
}

export default function AreaDetailsModal({
  area,
  onClose,
}: AreaDetailsModalProps) {
  return (
    <Modal title="Service area details" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="text-xl font-semibold">{area.name}</h4>
            <p className="text-sm text-base-content/70">{area.city}</p>
          </div>
          <span
            className={`badge ${area.active ? "badge-success" : "badge-neutral"}`}
          >
            {area.active ? "Active" : "Inactive"}
          </span>
        </div>

        <div>
          <h5 className="text-sm font-semibold">Short description</h5>
          <p className="mt-1 whitespace-pre-line text-sm text-base-content/80">
            {area.description}
          </p>
        </div>

        <div className="grid gap-1 text-sm text-base-content/70">
          <p>Created: {formatDate(area.createdAt)}</p>
          <p>Last updated: {formatDate(area.updatedAt)}</p>
        </div>

        <div className="modal-action">
          <button type="button" className="btn btn-outline" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </Modal>
  );
}
