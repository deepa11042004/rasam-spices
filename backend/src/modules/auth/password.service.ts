/**
 * Changing the signed-in administrator's password.
 *
 * Passwords are only ever held in memory here: they are not stored, logged or
 * returned.
 */
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { createAttemptLimiter } from "@/lib/attempt-limiter";
import {
  MAX_PASSWORD_LENGTH,
  SESSION_MAX_AGE_MS,
  TOKEN_BYTES,
  hashAdminPassword,
  sha256,
  verifyAdminPassword,
  type SafeAdmin,
} from "./auth.service";

/** Same minimum as scripts/create-admin.ts. */
export const MIN_PASSWORD_LENGTH = 12;

/** Attempts with the current password allowed per administrator in each window. */
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

const limiter = createAttemptLimiter(MAX_ATTEMPTS, WINDOW_MS);
const inProgress = new Set<string>();

export type PasswordField = "currentPassword" | "newPassword" | "confirmPassword";

export type PasswordChangeResult =
  | { ok: true; token: string; expiresAt: Date }
  | { ok: false; status: 200 | 409 | 429; message: string; field?: PasswordField };

function fail(message: string, field?: PasswordField, status: 200 | 409 | 429 = 200): PasswordChangeResult {
  return { ok: false, status, message, field };
}

/** Why a proposed password is not acceptable, or null when it is. */
export function newPasswordProblem(newPassword: string, currentPassword: string, username: string): string | null {
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    return `The new password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
  }
  if (newPassword.length > MAX_PASSWORD_LENGTH) {
    return `The new password must be no more than ${MAX_PASSWORD_LENGTH} characters.`;
  }
  if (newPassword !== newPassword.trim()) {
    return "The new password cannot start or end with a space.";
  }
  if (newPassword === currentPassword) {
    return "The new password must be different from the current one.";
  }
  if (username.length >= 3 && newPassword.toLowerCase().includes(username.toLowerCase())) {
    return "The new password cannot contain your username.";
  }
  if (new Set(newPassword).size < 5) {
    return "The new password must use at least 5 different characters.";
  }
  return null;
}

/**
 * Change the password after checking the current one. Every existing session of
 * this administrator is ended, and a new one is issued for the caller.
 */
export async function changePassword(admin: SafeAdmin, input: unknown): Promise<PasswordChangeResult> {
  const { currentPassword, newPassword, confirmPassword } = (input ?? {}) as Record<string, unknown>;

  if (typeof currentPassword !== "string" || !currentPassword || currentPassword.length > MAX_PASSWORD_LENGTH) {
    return fail("Enter your current password.", "currentPassword");
  }
  if (typeof newPassword !== "string" || !newPassword) {
    return fail("Enter a new password.", "newPassword");
  }
  const problem = newPasswordProblem(newPassword, currentPassword, admin.username);
  if (problem) return fail(problem, "newPassword");
  if (confirmPassword !== newPassword) {
    return fail("The two new passwords do not match.", "confirmPassword");
  }

  if (inProgress.has(admin.id)) {
    return fail("A password change is already in progress.", undefined, 409);
  }
  inProgress.add(admin.id);
  try {
    if (!limiter.take(admin.id)) {
      return fail("Too many attempts. Wait 15 minutes, then try again.", undefined, 429);
    }

    const record = await prisma.adminUser.findUnique({
      where: { id: admin.id },
      select: { passwordHash: true },
    });
    const valid = record
      ? await verifyAdminPassword(record.passwordHash, currentPassword).catch(() => false)
      : false;
    if (!record || !valid) return fail("Your current password is not correct.", "currentPassword");

    const passwordHash = await hashAdminPassword(newPassword);
    const token = randomBytes(TOKEN_BYTES).toString("hex");
    const expiresAt = new Date(Date.now() + SESSION_MAX_AGE_MS);

    const changed = await prisma.$transaction(async (tx) => {
      // Matching on the old hash means two changes cannot both succeed.
      const { count } = await tx.adminUser.updateMany({
        where: { id: admin.id, passwordHash: record.passwordHash },
        data: { passwordHash },
      });
      if (count !== 1) return false;
      await tx.adminSession.deleteMany({ where: { adminUserId: admin.id } });
      await tx.adminSession.create({
        data: { tokenHash: sha256(token), adminUserId: admin.id, expiresAt },
      });
      return true;
    });
    if (!changed) return fail("The password was changed elsewhere at the same time. Please try again.", undefined, 409);

    limiter.reset(admin.id);
    return { ok: true, token, expiresAt };
  } catch (err) {
    // Database errors can quote the query, so only the error type is logged.
    console.error("[changePassword] failed:", err instanceof Error ? err.name : "unknown error");
    throw new Error("Password change failed");
  } finally {
    inProgress.delete(admin.id);
  }
}
