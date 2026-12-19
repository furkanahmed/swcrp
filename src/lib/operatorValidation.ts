export const OPERATOR_NAME_MAX = 100;
export const OPERATOR_EMAIL_MAX = 254;
export const OPERATOR_PHONE_MIN = 6;
export const OPERATOR_PHONE_MAX = 30;
export const OPERATOR_PASSWORD_MIN = 8;
export const OPERATOR_PASSWORD_MAX = 128;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]+$/;

export type OperatorFieldErrors = Record<string, string>;

// Shared client-side checks for the create and edit operator forms. The
// Express API repeats the same rules on the backend for updates.
export function validateOperatorProfile(input: {
  name: string;
  email: string;
  phone: string;
}): OperatorFieldErrors {
  const errors: OperatorFieldErrors = {};
  const name = input.name.trim();
  const email = input.email.trim();
  const phone = input.phone.trim();

  if (!name) {
    errors.name = "Full name is required.";
  } else if (name.length > OPERATOR_NAME_MAX) {
    errors.name = `Full name must be ${OPERATOR_NAME_MAX} characters or less.`;
  }

  if (!email) {
    errors.email = "Email is required.";
  } else if (email.length > OPERATOR_EMAIL_MAX) {
    errors.email = `Email must be ${OPERATOR_EMAIL_MAX} characters or less.`;
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  if (!phone) {
    errors.phone = "Phone number is required.";
  } else if (
    phone.length < OPERATOR_PHONE_MIN ||
    phone.length > OPERATOR_PHONE_MAX ||
    !PHONE_PATTERN.test(phone)
  ) {
    errors.phone = `Phone number must be ${OPERATOR_PHONE_MIN}-${OPERATOR_PHONE_MAX} characters using digits, spaces, +, -, or parentheses.`;
  }

  return errors;
}
