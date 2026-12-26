/**
 * Password requirements shown while typing. The backend
 * (backend/src/modules/auth/password.service.ts) enforces the same rules and has
 * the final say.
 */
export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 256;

export function passwordRules(values: {
  username: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}) {
  const { username, currentPassword, newPassword, confirmPassword } = values;
  const typed = newPassword.length > 0;
  return [
    {
      label: `At least ${MIN_PASSWORD_LENGTH} characters`,
      met: newPassword.length >= MIN_PASSWORD_LENGTH && newPassword.length <= MAX_PASSWORD_LENGTH,
    },
    { label: "At least 5 different characters", met: new Set(newPassword).size >= 5 },
    { label: "No space at the start or end", met: typed && newPassword === newPassword.trim() },
    {
      label: "Does not contain your username",
      met: typed && (username.length < 3 || !newPassword.toLowerCase().includes(username.toLowerCase())),
    },
    { label: "Different from your current password", met: typed && newPassword !== currentPassword },
    { label: "Both new password boxes match", met: typed && newPassword === confirmPassword },
  ];
}
