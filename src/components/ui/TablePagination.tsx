"use client";

import { Fragment } from "react";

interface TablePaginationProps {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  itemLabel: string;
  loading?: boolean;
  onPageChange: (page: number) => void;
}

// Shared table footer: result summary plus Prev / numbered pages / Next.
export default function TablePagination({
  page,
  limit,
  total,
  totalPages,
  itemLabel,
  loading = false,
  onPageChange,
}: TablePaginationProps) {
  const firstItem = total === 0 ? 0 : (page - 1) * limit + 1;
  const lastItem = Math.min(page * limit, total);
  const visiblePages = new Set([1, totalPages]);

  for (let pageNumber = Math.max(2, page - 1); pageNumber <= Math.min(totalPages - 1, page + 1); pageNumber += 1) {
    visiblePages.add(pageNumber);
  }
  if (page <= 3) {
    for (let pageNumber = 2; pageNumber <= Math.min(totalPages - 1, 4); pageNumber += 1) {
      visiblePages.add(pageNumber);
    }
  }
  if (page >= totalPages - 2) {
    for (let pageNumber = Math.max(2, totalPages - 3); pageNumber < totalPages; pageNumber += 1) {
      visiblePages.add(pageNumber);
    }
  }
  const pageNumbers = [...visiblePages].filter((pageNumber) => pageNumber >= 1 && pageNumber <= totalPages).sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-3 border-t border-base-300 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-base-content/70">
        {total === 0
          ? `Showing 0 ${itemLabel}`
          : `Showing ${firstItem}–${lastItem} of ${total}`}
      </p>

      <nav
        aria-label={`${itemLabel} pagination`}
        className="max-w-full overflow-x-auto pb-1 sm:pb-0"
      >
        <div className="join">
          <button
            type="button"
            className="btn join-item btn-sm"
            onClick={() => onPageChange(Math.max(1, page - 1))}
            disabled={loading || page <= 1}
            aria-label="Previous page"
          >
            Prev
          </button>
          {pageNumbers.map((pageNumber, index) => (
            <Fragment key={pageNumber}>
              {index > 0 && pageNumber - pageNumbers[index - 1] > 1 && (
                <span className="btn btn-disabled btn-sm join-item" aria-hidden="true">
                  …
                </span>
              )}
              <button
                type="button"
                className={`btn join-item btn-sm ${pageNumber === page ? "btn-primary" : ""}`}
                onClick={() => onPageChange(pageNumber)}
                disabled={loading}
                aria-label={`Page ${pageNumber}`}
                aria-current={pageNumber === page ? "page" : undefined}
              >
                {pageNumber}
              </button>
            </Fragment>
          ))}
          <button
            type="button"
            className="btn join-item btn-sm"
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            disabled={loading || page >= totalPages}
            aria-label="Next page"
          >
            Next
          </button>
        </div>
      </nav>
    </div>
  );
}
