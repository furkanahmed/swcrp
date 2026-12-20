// Shared Operator recycling form rules. Must stay in sync with
// backend/src/utils/recycling.ts.

export const RECYCLING_NOTES_MAX = 500;
export const RECYCLING_WEIGHT_MAX = 10000;
export const WEIGHT_TOLERANCE = 1e-9;

export const PROCESSING_STATUS_OPTIONS = [
  { value: "PENDING", label: "Pending" },
  { value: "PROCESSED", label: "Processed" },
] as const;

export interface RecyclingFormValues {
  recyclableWeight: string;
  nonRecyclableWeight: string;
  recyclingCenterId: string;
  notes: string;
  processingStatus: string;
}

export interface RecyclingFormErrors {
  weights?: string;
  notes?: string;
  processingStatus?: string;
  recyclingCenterId?: string;
  categoryId?: string;
}

export function roundWeight(value: number): number {
  return Math.round((value + Number.EPSILON) * 1000) / 1000;
}

function parseWeightInput(value: string): number | null {
  if (!value.trim()) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function validateRecyclingForm(
  actualWeight: number | null,
  values: RecyclingFormValues
): RecyclingFormErrors {
  const errors: RecyclingFormErrors = {};
  const actual =
    typeof actualWeight === "number" ? roundWeight(actualWeight) : NaN;

  if (!Number.isFinite(actual) || actual <= 0 || actual > RECYCLING_WEIGHT_MAX) {
    errors.weights = "Actual collected weight is not available for this category.";
  } else {
    const recyclable = parseWeightInput(values.recyclableWeight);
    const nonRecyclable = parseWeightInput(values.nonRecyclableWeight);

    if (recyclable === null || nonRecyclable === null) {
      errors.weights = "Enter valid recyclable and non-recyclable weights.";
    } else {
      const roundedRecyclable = roundWeight(recyclable);
      const roundedNonRecyclable = roundWeight(nonRecyclable);

      if (roundedRecyclable < 0 || roundedNonRecyclable < 0) {
        errors.weights = "Weights cannot be negative.";
      } else if (roundedRecyclable > actual || roundedNonRecyclable > actual) {
        errors.weights = "Weights cannot exceed the actual collected weight.";
      } else if (
        Math.abs(roundedRecyclable + roundedNonRecyclable - actual) >
        WEIGHT_TOLERANCE
      ) {
        errors.weights =
          "Recyclable and non-recyclable weights must add up to the actual collected weight.";
      }
    }
  }

  if (values.notes.trim().length > RECYCLING_NOTES_MAX) {
    errors.notes = `Processing notes must be ${RECYCLING_NOTES_MAX} characters or less.`;
  }

  if (
    !PROCESSING_STATUS_OPTIONS.some(
      (option) => option.value === values.processingStatus
    )
  ) {
    errors.processingStatus = "Processing status must be PENDING or PROCESSED.";
  }

  return errors;
}

export function allCategoriesProcessed(summary: {
  processedCategories: number;
  totalCategories: number;
}): boolean {
  return (
    summary.totalCategories > 0 &&
    summary.processedCategories === summary.totalCategories
  );
}
