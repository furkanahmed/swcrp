// Shared client-side validation for the Customer and Admin profile forms.
// The backend repeats these rules before saving.

export interface ProfileFields {
  name: string;
  phone: string;
}

export function validateProfileFields({ name, phone }: ProfileFields): Record<string, string> {
  const errors: Record<string, string> = {};
  const cleanName = name.trim();
  const cleanPhone = phone.trim();

  if (cleanName.length < 2 || cleanName.length > 100) {
    errors.name = "Name must be 2-100 characters.";
  }
  if (
    cleanPhone.length < 6 ||
    cleanPhone.length > 30 ||
    !/^[0-9+\-\s()]+$/.test(cleanPhone)
  ) {
    errors.phone = "Enter a valid phone number with 6-30 characters.";
  }

  return errors;
}
