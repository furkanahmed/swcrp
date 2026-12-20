// Shared customer request form rules. Must stay in sync with the Express
// validation in backend/src/routes/requestRoutes.ts.

export const MAX_CATEGORIES = 50;
export const ESTIMATED_WEIGHT_MAX = 10000;
export const CATEGORY_DESCRIPTION_MAX = 500;
export const PICKUP_ADDRESS_MAX = 300;
export const INSTRUCTIONS_MAX = 500;

// Same approved slot strings for Customer and Operator (OQ-07).
export const TIME_SLOT_OPTIONS = [
  { value: "08-10", label: "08:00 – 10:00" },
  { value: "10-12", label: "10:00 – 12:00" },
  { value: "12-14", label: "12:00 – 14:00" },
  { value: "14-16", label: "14:00 – 16:00" },
  { value: "16-18", label: "16:00 – 18:00" },
] as const;

export interface PickupFields {
  pickupAddress: string;
  areaId: string;
  preferredDate: string;
  preferredTimeSlot: string;
  instructions: string;
}

export type PickupFieldErrors = Partial<Record<keyof PickupFields, string>>;

export interface QuantityFieldErrors {
  weight?: string;
  description?: string;
  image?: string;
}

function padTwo(value: number): string {
  return String(value).padStart(2, "0");
}

export function getTodayDateString(): string {
  const today = new Date();
  return `${today.getFullYear()}-${padTwo(today.getMonth() + 1)}-${padTwo(today.getDate())}`;
}

export function validateWeight(value: string): string | null {
  if (!value.trim()) return "Estimated weight is required.";
  const weight = Number(value);
  if (!Number.isFinite(weight)) return "Enter a valid estimated weight in kg.";
  if (weight <= 0) return "Estimated weight must be greater than 0 kg.";
  if (weight > ESTIMATED_WEIGHT_MAX) {
    return `Estimated weight must be ${ESTIMATED_WEIGHT_MAX} kg or less.`;
  }
  return null;
}

export function validateCategoryDescription(value: string): string | null {
  if (value.trim().length > CATEGORY_DESCRIPTION_MAX) {
    return `Category description must be ${CATEGORY_DESCRIPTION_MAX} characters or less.`;
  }
  return null;
}

function isValidDateString(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function validatePickupFields(fields: PickupFields): PickupFieldErrors {
  const errors: PickupFieldErrors = {};

  const pickupAddress = fields.pickupAddress.trim();
  if (!pickupAddress) {
    errors.pickupAddress = "Pickup address is required.";
  } else if (pickupAddress.length > PICKUP_ADDRESS_MAX) {
    errors.pickupAddress = `Pickup address must be ${PICKUP_ADDRESS_MAX} characters or less.`;
  }

  if (!fields.areaId) {
    errors.areaId = "Select an active service area.";
  }

  const preferredDate = fields.preferredDate.trim();
  if (!preferredDate) {
    errors.preferredDate = "Preferred pickup date is required.";
  } else if (!isValidDateString(preferredDate)) {
    errors.preferredDate = "Choose a valid preferred pickup date.";
  } else if (preferredDate < getTodayDateString()) {
    errors.preferredDate = "Preferred pickup date cannot be in the past.";
  }

  if (!TIME_SLOT_OPTIONS.some((option) => option.value === fields.preferredTimeSlot)) {
    errors.preferredTimeSlot = "Select a valid preferred time slot.";
  }

  if (fields.instructions.trim().length > INSTRUCTIONS_MAX) {
    errors.instructions = `Additional instructions must be ${INSTRUCTIONS_MAX} characters or less.`;
  }

  return errors;
}

// "Area name - City/District" label required for the pickup area dropdown.
export function areaOptionLabel(area: { name: string; city: string }): string {
  return `${area.name} - ${area.city}`;
}

export function timeSlotLabel(value: string): string {
  return TIME_SLOT_OPTIONS.find((option) => option.value === value)?.label ?? value;
}

// Pickup dates are calendar dates stored at UTC midnight, so format the date
// part directly instead of converting through the browser timezone.
export function formatDateOnly(value: string): string {
  const datePart = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)?.[0];
  if (!datePart) return value;

  const [year, month, day] = datePart.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMoney(value: number): string {
  return `$${roundMoney(value).toFixed(2)} USD`;
}

export function calculateEstimatedFee(
  items: { estimatedWeight: number; unitPrice: number }[]
): number {
  const total = items.reduce(
    (sum, item) => sum + item.estimatedWeight * item.unitPrice,
    0
  );
  return roundMoney(total);
}
