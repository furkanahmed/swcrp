"use client";

import Image from "next/image";
import Modal from "@/components/ui/Modal";
import type { Category } from "@/types/category";

interface CategoryDetailsModalProps {
  category: Category;
  onClose: () => void;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function CategoryDetailsModal({
  category,
  onClose,
}: CategoryDetailsModalProps) {
  return (
    <Modal title="Category details" onClose={onClose}>
      <div className="flex flex-col gap-4">
        <div className="overflow-hidden rounded-lg border border-base-300 bg-base-200">
          <Image
            src={category.image}
            alt={`${category.name} category image`}
            width={640}
            height={360}
            unoptimized
            className="h-56 w-full object-cover"
          />
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h4 className="text-xl font-semibold">{category.name}</h4>
            <p className="text-sm text-base-content/70">
              Price per kg: {category.pricePerKg.toFixed(2)}
            </p>
          </div>
          <span
            className={`badge ${category.active ? "badge-success" : "badge-neutral"}`}
          >
            {category.active ? "Active" : "Inactive"}
          </span>
        </div>

        <div>
          <h5 className="text-sm font-semibold">Description</h5>
          <p className="mt-1 whitespace-pre-line text-sm text-base-content/80">
            {category.description}
          </p>
        </div>

        <div>
          <h5 className="text-sm font-semibold">Examples of accepted waste</h5>
          {category.examples.length > 0 ? (
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-base-content/80">
              {category.examples.map((example) => (
                <li key={example}>{example}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm text-base-content/70">No examples added.</p>
          )}
        </div>

        <div className="grid gap-1 text-sm text-base-content/70">
          <p>Created: {formatDate(category.createdAt)}</p>
          <p>Last updated: {formatDate(category.updatedAt)}</p>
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
