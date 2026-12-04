"use client";

import { buttonClass } from "@/components/admin/ui";

export default function SettingsError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="mx-auto w-full max-w-2xl px-4 py-12 sm:px-6">
      <h2 className="text-lg font-semibold text-admin-ink">Your settings could not be loaded</h2>
      <p className="mt-2 text-sm leading-6 text-admin-ink-muted">
        Nothing has been changed. The website’s server may be switched off or restarting. Wait a moment and try again; if
        this keeps happening, contact the person who maintains your website.
      </p>
      <button type="button" onClick={() => retry()} className={`${buttonClass.primary} mt-4`}>
        Try again
      </button>
    </div>
  );
}
