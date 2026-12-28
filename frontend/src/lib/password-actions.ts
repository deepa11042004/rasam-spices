"use server";

import { changeAdminPassword, type PasswordChangeResult } from "@/lib/admin-auth";

/** The backend checks the session, validates the passwords and limits attempts. */
export async function changePasswordAction(formData: FormData): Promise<PasswordChangeResult> {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : ""; // passwords are never trimmed
  };
  return changeAdminPassword({
    currentPassword: text("currentPassword"),
    newPassword: text("newPassword"),
    confirmPassword: text("confirmPassword"),
  });
}
