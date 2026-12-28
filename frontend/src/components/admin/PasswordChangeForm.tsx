"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FormFeedback, buttonClass, hintClass, inputClass, labelClass } from "@/components/admin/ui";
import type { PasswordChangeResult } from "@/lib/admin-auth";
import { changePasswordAction } from "@/lib/password-actions";
import { MAX_PASSWORD_LENGTH, passwordRules } from "@/lib/password-rules";

type FieldName = NonNullable<PasswordChangeResult["field"]>;

const EMPTY: Record<FieldName, string> = { currentPassword: "", newPassword: "", confirmPassword: "" };

const FIELDS: { name: FieldName; label: string; autoComplete: string }[] = [
  { name: "currentPassword", label: "Current password", autoComplete: "current-password" },
  { name: "newPassword", label: "New password", autoComplete: "new-password" },
  { name: "confirmPassword", label: "Type the new password again", autoComplete: "new-password" },
];

const CONFIRM_MESSAGE =
  "Change your password? Anyone else signed in to this account, including your other devices, will be signed out.";

export default function PasswordChangeForm({ username }: { username: string }) {
  const [values, setValues] = useState(EMPTY);
  const [shown, setShown] = useState<Partial<Record<FieldName, boolean>>>({});
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<PasswordChangeResult | null>(null);
  const submitting = useRef(false);
  const inputs = useRef<Partial<Record<FieldName, HTMLInputElement | null>>>({});

  // After a wrong current password, go back to that box once it is enabled again.
  useEffect(() => {
    if (!pending && result?.field === "currentPassword") inputs.current.currentPassword?.focus();
  }, [pending, result]);

  const rules = passwordRules({ username, ...values });
  const ready = values.currentPassword.length > 0 && rules.every((rule) => rule.met);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || !ready) return;
    if (!window.confirm(CONFIRM_MESSAGE)) return;

    submitting.current = true;
    setPending(true);
    setResult(null);
    const data = new FormData();
    for (const { name } of FIELDS) data.set(name, values[name]);

    let outcome: PasswordChangeResult;
    try {
      outcome = await changePasswordAction(data);
    } catch {
      outcome = {
        ok: false,
        message:
          "The password change could not be confirmed. Try signing in with your new password before changing it again.",
      };
    }
    submitting.current = false;
    setPending(false);
    setResult(outcome);

    if (outcome.ok) {
      setValues(EMPTY);
      setShown({});
    } else if (outcome.field === "currentPassword") {
      setValues((previous) => ({ ...previous, currentPassword: "" }));
    }
  }

  return (
    // data-settings-form: submitting this does not leave the page. method="post" keeps the
    // passwords out of the address bar if the form is ever submitted without scripts.
    <form method="post" onSubmit={onSubmit} data-settings-form className="max-w-md space-y-4" noValidate>
      {/* Lets password managers know which account is being updated. */}
      <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />

      {FIELDS.map(({ name, label, autoComplete }) => {
        const id = `password-${name}`;
        const invalid = !result?.ok && result?.field === name;
        return (
          <div key={name}>
            <label htmlFor={id} className={labelClass}>
              {label}
            </label>
            <div className="flex gap-2">
              <input
                id={id}
                name={name}
                ref={(element) => {
                  inputs.current[name] = element;
                }}
                type={shown[name] ? "text" : "password"}
                autoComplete={autoComplete}
                autoCapitalize="none"
                spellCheck={false}
                maxLength={MAX_PASSWORD_LENGTH}
                value={values[name]}
                disabled={pending}
                aria-invalid={invalid || undefined}
                aria-describedby={name === "newPassword" ? "password-rules" : undefined}
                onChange={(event) => {
                  const { value } = event.target;
                  setValues((previous) => ({ ...previous, [name]: value }));
                  setResult(null);
                }}
                className={`${inputClass} min-w-0 flex-1`}
              />
              <button
                type="button"
                onClick={() => setShown((previous) => ({ ...previous, [name]: !previous[name] }))}
                aria-pressed={Boolean(shown[name])}
                aria-controls={id}
                aria-label={`Show ${label.toLowerCase()}`}
                className={`${buttonClass.secondary} w-20 shrink-0 !px-2`}
              >
                {shown[name] ? "Hide" : "Show"}
              </button>
            </div>
          </div>
        );
      })}

      <div id="password-rules" className="rounded-md border border-admin-border bg-admin-ivory px-4 py-3 text-sm">
        <p className="font-medium text-admin-ink">Your new password needs:</p>
        <ul className="mt-1 space-y-0.5">
          {rules.map((rule) => (
            <li key={rule.label} className={rule.met ? "text-green-800" : "text-admin-ink-muted"}>
              <span aria-hidden="true" className="inline-block w-5">
                {rule.met ? "✓" : "○"}
              </span>
              {rule.label}
              <span className="sr-only">{rule.met ? " (done)" : " (not yet)"}</span>
            </li>
          ))}
        </ul>
      </div>

      <button type="submit" disabled={pending || !ready} className={buttonClass.primary}>
        {pending ? "Changing password…" : "Change password"}
      </button>

      <div aria-live="polite">
        {result && (
          <p>
            <FormFeedback
              ok={result.ok}
              message={
                result.ok
                  ? "Password changed. You are still signed in here; all other sign-ins have ended."
                  : (result.message ?? "The password could not be changed.")
              }
            />
          </p>
        )}
      </div>
      <p className={hintClass}>
        No confirmation email is sent, because email is not set up for this website.
      </p>
    </form>
  );
}
