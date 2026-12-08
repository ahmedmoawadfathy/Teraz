/**
 * Unit test 1 — Form validation rules (FR7 profile, checkout, login/register).
 */
import {
  collectErrors,
  validateAddress,
  validateEgyptianMobile,
  validateEmail,
  validateName,
  validateNewPassword,
  validatePasswordMatch,
} from '@/core/validation/validators';

describe('validateEmail', () => {
  it('accepts a normal email and ignores surrounding spaces', () => {
    expect(validateEmail('ahmed@example.com')).toBeNull();
    expect(validateEmail('  aya239260@bue.edu.eg ')).toBeNull();
  });

  it('rejects empty and badly formed emails with a clear message', () => {
    expect(validateEmail('')).toBe('Email is required.');
    expect(validateEmail('ahmed@')).toBe('Enter a valid email address.');
    expect(validateEmail('ahmed example.com')).toBe('Enter a valid email address.');
    expect(validateEmail('ahmed@example.c')).toBe('Enter a valid email address.');
  });
});

describe('validateEgyptianMobile', () => {
  it('accepts 11-digit numbers on Egyptian networks', () => {
    ['01001234567', '01112345678', '01212345678', '01512345678', '010 0123 4567'].forEach((n) =>
      expect(validateEgyptianMobile(n)).toBeNull(),
    );
  });

  it('rejects wrong length, wrong prefix and letters', () => {
    expect(validateEgyptianMobile('')).toBe('Mobile number is required.');
    expect(validateEgyptianMobile('0100123456')).not.toBeNull(); // 10 digits
    expect(validateEgyptianMobile('01312345678')).not.toBeNull(); // 013 is not a network
    expect(validateEgyptianMobile('0100abc4567')).toBe('Mobile number can only contain digits.');
  });
});

describe('password rules', () => {
  it('requires 8+ characters with letters and numbers', () => {
    expect(validateNewPassword('short1')).toBe('Password must be at least 8 characters.');
    expect(validateNewPassword('12345678')).toBe('Password must contain at least one letter.');
    expect(validateNewPassword('password')).toBe('Password must contain at least one number.');
    expect(validateNewPassword('password123')).toBeNull();
  });

  it('checks the confirmation matches', () => {
    expect(validatePasswordMatch('password123', '')).toBe('Please confirm your password.');
    expect(validatePasswordMatch('password123', 'password124')).toBe('Passwords do not match.');
    expect(validatePasswordMatch('password123', 'password123')).toBeNull();
  });
});

describe('validateName', () => {
  it('accepts English and Arabic names, rejects digits and symbols', () => {
    expect(validateName('Ahmed Moawad')).toBeNull();
    expect(validateName('عمار تامر')).toBeNull();
    expect(validateName('Al')).toBe('Name must be at least 3 characters.');
    expect(validateName('Adam_99')).toBe('Name can only contain letters, spaces, dots and hyphens.');
  });
});

describe('collectErrors (profile form)', () => {
  it('returns only the fields that failed', () => {
    const errors = collectErrors({
      fullName: validateName('Aya Tamer'),
      email: validateEmail('not-an-email'),
      phone: validateEgyptianMobile('01001234567'),
      address: validateAddress('Cairo'),
    });
    expect(Object.keys(errors).sort()).toEqual(['address', 'email']);
    expect(errors.address).toBe('Please enter a full address (street, area and city).');
  });

  it('returns an empty object for a valid profile', () => {
    const errors = collectErrors({
      fullName: validateName('Adam Mattar'),
      email: validateEmail('adam242575@bue.edu.eg'),
      phone: validateEgyptianMobile('01212345678'),
      address: validateAddress('5 Tahrir Square, Downtown, Cairo'),
    });
    expect(errors).toEqual({});
  });
});
