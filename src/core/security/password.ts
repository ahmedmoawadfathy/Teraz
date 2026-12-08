import * as Crypto from 'expo-crypto';

/**
 * Passwords are never stored in plain text.
 * We store SHA-256(salt + password) and a random salt per user.
 */
export function createSalt(): string {
  return Crypto.randomUUID();
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);
}

export async function verifyPassword(password: string, salt: string, expectedHash: string): Promise<boolean> {
  return (await hashPassword(password, salt)) === expectedHash;
}
