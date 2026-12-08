import { getDatabase } from '@/core/db/database';
import { AppError, withDbErrors } from '@/core/errors/AppError';
import { createSalt, hashPassword, verifyPassword } from '@/core/security/password';
import { mapUser, USER_COLUMNS, type UserRow } from '@/features/profile/model/profileRepository';
import type { User } from '@/features/profile/model/types';

export type NewAccount = { fullName: string; email: string; password: string };

export async function createAccount(account: NewAccount): Promise<User> {
  return withDbErrors('createAccount', async () => {
    const db = await getDatabase();
    const email = account.email.trim();
    const exists = await db.getFirstAsync<{ id: string }>('SELECT id FROM users WHERE email = ? COLLATE NOCASE', email);
    if (exists) throw new AppError('DUPLICATE', 'An account with this email already exists.');

    const salt = createSalt();
    const user: User = {
      id: `u-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      fullName: account.fullName.trim(),
      email,
      phone: '',
      address: '',
      role: 'customer',
      createdAt: new Date().toISOString(),
    };
    await db.runAsync(
      `INSERT INTO users (id, full_name, email, phone, address, role, password_hash, password_salt, created_at)
       VALUES (?, ?, ?, '', '', 'customer', ?, ?, ?)`,
      user.id, user.fullName, user.email, await hashPassword(account.password, salt), salt, user.createdAt,
    );
    return user;
  });
}

export async function signIn(email: string, password: string): Promise<User> {
  return withDbErrors('signIn', async () => {
    const db = await getDatabase();
    const row = await db.getFirstAsync<UserRow & { password_hash: string; password_salt: string }>(
      `SELECT ${USER_COLUMNS}, password_hash, password_salt FROM users WHERE email = ? COLLATE NOCASE`,
      email.trim(),
    );
    // Same message for "no such email" and "wrong password" so accounts cannot be guessed.
    if (!row || !(await verifyPassword(password, row.password_salt, row.password_hash))) {
      throw new AppError('AUTH_FAILED');
    }
    await db.runAsync('INSERT OR REPLACE INTO session (id, user_id) VALUES (1, ?)', row.id);
    return mapUser(row);
  });
}

/** Returns the user that was logged in last time the app was open (or null). */
export async function restoreSession(): Promise<User | null> {
  return withDbErrors('restoreSession', async () => {
    const db = await getDatabase();
    const row = await db.getFirstAsync<UserRow>(
      `SELECT ${USER_COLUMNS.split(', ').map((c) => `u.${c}`).join(', ')}
       FROM session s JOIN users u ON u.id = s.user_id WHERE s.id = 1`,
    );
    return row ? mapUser(row) : null;
  });
}

export async function signOut(): Promise<void> {
  return withDbErrors('signOut', async () => {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM session');
  });
}
