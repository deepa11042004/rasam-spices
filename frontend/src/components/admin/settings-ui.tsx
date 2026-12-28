"use client";

/**
 * Building blocks for the admin Settings page: sections, labelled fields,
 * the save/cancel bar, and protection against losing unsaved edits.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { buttonClass, cardClass, hintClass, FormFeedback } from "@/components/admin/ui";
import type { ActionResult } from "@/lib/settings-actions";

// ---------------------------------------------------------------------------
// Unsaved changes protection
// ---------------------------------------------------------------------------

const LEAVE_MESSAGE =
  "You have changes that are not saved yet. Leave this page and lose them?";

const UnsavedContext = createContext<(id: string, dirty: boolean) => void>(() => {});

/**
 * Warns before unsaved edits are lost by refreshing, closing the tab, following
 * a link or logging out. (The browser's Back button cannot be intercepted
 * within the app.)
 */
export function UnsavedChangesGuard({ children }: { children: ReactNode }) {
  const dirty = useRef(new Set<string>());
  const register = useCallback((id: string, isDirty: boolean) => {
    if (isDirty) dirty.current.add(id);
    else dirty.current.delete(id);
  }, []);

  useEffect(() => {
    function onBeforeUnload(event: BeforeUnloadEvent) {
      if (dirty.current.size === 0) return;
      event.preventDefault();
      event.returnValue = "";
    }

    function onClick(event: MouseEvent) {
      if (dirty.current.size === 0 || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link || link.target === "_blank" || !/^https?:$/.test(link.protocol)) return;
      // Jumping to a section of this page loses nothing.
      if (link.origin === location.origin && link.pathname === location.pathname) return;
      if (!window.confirm(LEAVE_MESSAGE)) {
        event.preventDefault();
        event.stopPropagation();
      } else {
        dirty.current.clear();
      }
    }

    // Forms that are not part of Settings (such as Log out) leave the page.
    function onSubmit(event: SubmitEvent) {
      if (dirty.current.size === 0) return;
      if ((event.target as Element | null)?.closest?.("[data-settings-form]")) return;
      if (!window.confirm(LEAVE_MESSAGE)) {
        event.preventDefault();
        event.stopPropagation();
      } else {
        dirty.current.clear();
      }
    }

    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("click", onClick, true);
    window.addEventListener("submit", onSubmit, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("submit", onSubmit, true);
    };
  }, []);

  return <UnsavedContext.Provider value={register}>{children}</UnsavedContext.Provider>;
}

export function useUnsavedChanges(id: string, isDirty: boolean) {
  const register = useContext(UnsavedContext);
  useEffect(() => {
    register(id, isDirty);
    return () => register(id, false);
  }, [register, id, isDirty]);
}

// ---------------------------------------------------------------------------
// Save results
// ---------------------------------------------------------------------------

export type Feedback = { ok: boolean; message: string } | null;

/** Run a save and always come back with a message an administrator can act on. */
export async function runSave(
  save: () => Promise<ActionResult>,
  successMessage: string,
): Promise<{ ok: boolean; message: string }> {
  const kept = "Your changes are still on screen.";
  try {
    const result = await save();
    if (result.ok) return { ok: true, message: successMessage };
    if (result.message === "Unauthorized") {
      return {
        ok: false,
        message: `Not saved: your sign-in has expired. ${kept} Sign in again in a new browser tab, then press Save here.`,
      };
    }
    return { ok: false, message: `Not saved: ${result.message.replace(/\.$/, "")}. ${kept}` };
  } catch {
    return {
      ok: false,
      message: `Not saved: the server could not be reached. ${kept} Check your connection and try again.`,
    };
  }
}

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

export function SettingsSection({
  id,
  title,
  intro,
  viewLinks,
  children,
}: {
  id: string;
  title: string;
  intro: ReactNode;
  viewLinks?: { label: string; href: string }[];
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`${cardClass} scroll-mt-24`}>
      <header className="rounded-t-lg border-b border-admin-border bg-admin-ivory px-4 py-4 sm:px-6">
        <h2
          id={`${id}-title`}
          className="font-[family-name:var(--font-display)] text-xl font-semibold text-admin-ink"
        >
          {title}
        </h2>
        <p className="mt-1 max-w-2xl text-sm leading-6 text-admin-ink-muted">{intro}</p>
        {viewLinks && (
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {viewLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-admin-spice underline-offset-4 hover:text-admin-spice-dark hover:underline"
              >
                {link.label} ↗<span className="sr-only"> (opens in a new tab)</span>
              </a>
            ))}
          </p>
        )}
      </header>
      <div className="space-y-7 px-4 py-6 sm:px-6">{children}</div>
    </section>
  );
}

function Badge({ children, tone }: { children: ReactNode; tone: "plain" | "required" | "changed" }) {
  const tones = {
    plain: "border-admin-border bg-admin-surface text-admin-ink-muted",
    required: "border-admin-spice/40 bg-admin-surface text-admin-spice-dark",
    changed: "border-admin-gold bg-admin-gold/20 text-admin-ink",
  };
  return (
    <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 ${tones[tone]}`}>
      {children}
    </span>
  );
}

/** ids that connect a control to its explanation and error for screen readers. */
export function describedBy(id: string, hasError: boolean) {
  return {
    id,
    "aria-describedby": `${id}-help${hasError ? ` ${id}-error` : ""}`,
    "aria-invalid": hasError || undefined,
  };
}

export function Field({
  id,
  label,
  required = false,
  changed = false,
  description,
  appears,
  error,
  warning,
  children,
  after,
}: {
  id: string;
  label: string;
  required?: boolean;
  changed?: boolean;
  /** What the setting is and what to enter. */
  description: ReactNode;
  /** Where visitors see it. */
  appears: ReactNode;
  error?: string | null;
  warning?: string | null;
  /** The input itself. */
  children: ReactNode;
  /** Notes under the input, such as what shows while it is blank. */
  after?: ReactNode;
}) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor={id} className="text-sm font-semibold text-admin-ink">
          {label}
        </label>
        <Badge tone={required ? "required" : "plain"}>{required ? "Required" : "Optional"}</Badge>
        {changed && <Badge tone="changed">Changed, not saved</Badge>}
      </div>
      <div id={`${id}-help`} className="mb-2 mt-1 max-w-2xl text-sm leading-6 text-admin-ink-muted">
        <p>{description}</p>
        <p>
          <span className="font-medium text-admin-ink">Where it appears: </span>
          {appears}
        </p>
      </div>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-sm font-medium text-red-700">
          {error}
        </p>
      )}
      {!error && warning && <p className="mt-1.5 text-sm text-amber-800">Please check: {warning}</p>}
      {after && <div className={`${hintClass} space-y-1 leading-5`}>{after}</div>}
    </div>
  );
}

/** Sticks to the bottom of the screen while its form is in view. */
export function SaveBar({
  changedLabels,
  pending,
  feedback,
  onCancel,
  saveLabel,
}: {
  changedLabels: string[];
  pending: boolean;
  feedback: Feedback;
  onCancel: () => void;
  saveLabel: string;
}) {
  const count = changedLabels.length;
  return (
    <div className="sticky bottom-0 z-20 rounded-lg border border-admin-border-strong bg-admin-surface px-4 py-3 shadow-md sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1 basis-60 text-sm">
          <p className="font-medium text-admin-ink">
            {pending
              ? "Saving your changes…"
              : count === 0
                ? "No unsaved changes"
                : `${count} unsaved ${count === 1 ? "change" : "changes"}`}
          </p>
          {count > 0 && (
            <p className="line-clamp-2 text-xs text-admin-ink-muted">{changedLabels.join(", ")}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onCancel} disabled={pending || count === 0} className={buttonClass.secondary}>
            Cancel changes
          </button>
          <button type="submit" disabled={pending || count === 0} className={buttonClass.primary}>
            {pending ? "Saving…" : saveLabel}
          </button>
        </div>
      </div>
      {feedback && (
        <p className="mt-2">
          <FormFeedback ok={feedback.ok} message={feedback.message} />
        </p>
      )}
    </div>
  );
}
