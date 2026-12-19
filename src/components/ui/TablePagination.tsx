"use client";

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

  return (
    <div className="flex flex-col gap-3 border-t border-base-300 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-sm text-base-content/70">
        {total === 0
          ? `Showing 0 ${itemLabel}`
          : `Showing ${firstItem}–${lastItem} of ${total}`}
      </p>

      <nav aria-label={`${itemLabel} pagination`} className="flex items-center gap-2">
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
          {Array.from({ length: totalPages }, (_, index) => index + 1).map(
            (pageNumber) => (
              <button
                key={pageNumber}
                type="button"
                className={`btn join-item btn-sm ${pageNumber === page ? "btn-primary" : ""}`}
                onClick={() => onPageChange(pageNumber)}
                disabled={loading}
                aria-label={`Page ${pageNumber}`}
                aria-current={pageNumber === page ? "page" : undefined}
              >
                {pageNumber}
              </button>
            )
          )}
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
