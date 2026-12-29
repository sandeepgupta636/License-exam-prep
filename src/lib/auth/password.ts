import "server-only";

import { compare, hash } from "bcryptjs";

const BCRYPT_ROUNDS = 12;

export async function hashPassword(password: string): Promise<string> {
  const passwordBytes = new TextEncoder().encode(password).length;
  if (passwordBytes === 0 || passwordBytes > 72) {
    throw new Error("Passwords must be between 1 and 72 bytes.");
  }

  return hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return compare(password, passwordHash);
}
