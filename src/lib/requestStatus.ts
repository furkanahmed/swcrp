// Status badge classes follow the design.md status badge mapping, with text
// always shown alongside the colour.
const STATUS_BADGE_CLASS: Record<string, string> = {
  REQUESTED: "badge-warning",
  APPROVED: "badge-info",
  REJECTED: "badge-error",
  SCHEDULED: "badge-info",
  COLLECTED: "badge-success",
  AWAITING_PAYMENT: "badge-warning",
  PAID: "badge-success",
  COMPLETED: "badge-success",
  CANCELLED: "badge-error",
  UNPAID: "badge-warning",
  PENDING: "badge-warning",
  FAILED: "badge-error",
};

export function requestStatusBadgeClass(status: string): string {
  return STATUS_BADGE_CLASS[status] ?? "badge-neutral";
}

export function requestStatusLabel(status: string): string {
  return status.replace(/_/g, " ");
}
