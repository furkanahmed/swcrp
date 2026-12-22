// Shared display formatters so money, dates and weights look the same on every page.

const DATE_TIME_FORMAT = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value: number): string {
  return `$${roundMoney(value).toFixed(2)} USD`;
}

export function formatDateTime(value: string, fallback = "-"): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? fallback : DATE_TIME_FORMAT.format(date);
}

// Pickup dates are calendar dates stored at UTC midnight, so format the date
// part directly instead of converting through the browser timezone.
export function formatDateOnly(value: string, fallback = "-"): string {
  const datePart = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)?.[0];
  if (!datePart) return fallback;

  const [year, month, day] = datePart.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return fallback;

  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Weight without unit, used inside sentences such as "2.5 kg x $3.00 USD".
export function formatWeightValue(value: number): string {
  return value.toLocaleString(undefined, { maximumFractionDigits: 3 });
}

export function formatWeightKg(value: number): string {
  return `${value.toFixed(3)} kg`;
}

// Last six calendar months as { month: "YYYY-MM", label: "Jan" } for dashboard charts.
export function getLastSixMonths() {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1)
    );
    const month = String(date.getUTCMonth() + 1).padStart(2, "0");
    return {
      month: `${date.getUTCFullYear()}-${month}`,
      label: date.toLocaleString("en", { month: "short", timeZone: "UTC" }),
    };
  });
}
