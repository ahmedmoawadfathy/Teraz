/**
 * Pure validation rules shared by every form (login, register, edit profile, checkout).
 * Each validator returns an error message, or null when the value is valid.
 * Kept free of React / React Native imports so it can be unit tested on its own.
 */
export type ValidationResult = string | null;

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Egyptian mobile: 11 digits, starts with 010, 011, 012 or 015. */
export const EGYPT_MOBILE_PATTERN = /^01[0125][0-9]{8}$/;

export function validateName(value: string): ValidationResult {
  const name = value.trim();
  if (!name) return 'Name is required.';
  if (name.length < 3) return 'Name must be at least 3 characters.';
  if (/[0-9!@#$%^&*()_+=[\]{};:"\\|,<>/?~`]/.test(name)) return 'Name can only contain letters, spaces, dots and hyphens.';
  return null;
}

export function validateEmail(value: string): ValidationResult {
  const email = value.trim();
  if (!email) return 'Email is required.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.';
  return null;
}

/** Used on login: only checks that something was typed (we must not reveal the rules of the stored password). */
export function validatePasswordPresent(value: string): ValidationResult {
  return value.length === 0 ? 'Password is required.' : null;
}

/** Used on register: 8+ characters with at least one letter and one number. */
export function validateNewPassword(value: string): ValidationResult {
  if (value.length < 8) return 'Password must be at least 8 characters.';
  if (!/[A-Za-z]/.test(value)) return 'Password must contain at least one letter.';
  if (!/[0-9]/.test(value)) return 'Password must contain at least one number.';
  return null;
}

export function validatePasswordMatch(password: string, confirmation: string): ValidationResult {
  if (!confirmation) return 'Please confirm your password.';
  return password === confirmation ? null : 'Passwords do not match.';
}

export function validateEgyptianMobile(value: string): ValidationResult {
  const phone = value.replace(/\s|-/g, '');
  if (!phone) return 'Mobile number is required.';
  if (!/^[0-9]+$/.test(phone)) return 'Mobile number can only contain digits.';
  if (!EGYPT_MOBILE_PATTERN.test(phone)) return 'Enter an 11-digit Egyptian mobile number (010, 011, 012 or 015).';
  return null;
}

export function validateAddress(value: string): ValidationResult {
  const address = value.trim();
  if (!address) return 'Address is required.';
  if (address.length < 10) return 'Please enter a full address (street, area and city).';
  return null;
}

export function validateQuantity(value: number, max = 10): ValidationResult {
  if (!Number.isInteger(value)) return 'Quantity must be a whole number.';
  if (value < 1) return 'Quantity must be at least 1.';
  if (value > max) return `You can order at most ${max} of one item.`;
  return null;
}

/** Runs a map of validators and keeps only the failing fields. */
export function collectErrors<K extends string>(checks: Record<K, ValidationResult>): Partial<Record<K, string>> {
  const errors: Partial<Record<K, string>> = {};
  (Object.keys(checks) as K[]).forEach((key) => {
    const message = checks[key];
    if (message) errors[key] = message;
  });
  return errors;
}

export function hasErrors(errors: object): boolean {
  return Object.keys(errors).length > 0;
}
