import { getDatabase } from '@/core/db/database';
import { AppError, withDbErrors } from '@/core/errors/AppError';
import {
  collectErrors,
  validateAddress,
  validateEgyptianMobile,
  validateEmail,
  validateName,
} from '@/core/validation/validators';
import type { ProfileForm, User, UserRole } from '@/features/profile/model/types';

export type UserRow = {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  address: string;
  role: UserRole;
  created_at: string;
};

export function mapUser(row: UserRow): User {
  return {
    id: row.id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    address: row.address,
    role: row.role,
    createdAt: row.created_at,
  };
}

export const USER_COLUMNS = 'id, full_name, email, phone, address, role, created_at';

export async function getUserById(id: string): Promise<User | null> {
  return withDbErrors('getUserById', async () => {
    const db = await getDatabase();
    const row = await db.getFirstAsync<UserRow>(`SELECT ${USER_COLUMNS} FROM users WHERE id = ?`, id);
    return row ? mapUser(row) : null;
  });
}

export function validateProfile(values: ProfileForm) {
  return collectErrors({
    fullName: validateName(values.fullName),
    email: validateEmail(values.email),
    phone: validateEgyptianMobile(values.phone),
    address: validateAddress(values.address),
  });
}

export async function updateProfile(user: User): Promise<User> {
  return withDbErrors('updateProfile', async () => {
    const db = await getDatabase();
    const taken = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM users WHERE email = ? COLLATE NOCASE AND id <> ?',
      user.email,
      user.id,
    );
    if (taken) throw new AppError('DUPLICATE', 'Another account already uses this email.');

    const result = await db.runAsync(
      'UPDATE users SET full_name = ?, email = ?, phone = ?, address = ? WHERE id = ?',
      user.fullName, user.email, user.phone, user.address, user.id,
    );
    if (result.changes === 0) throw new AppError('NOT_FOUND', 'Your account could not be found.');
    return user;
  });
}
