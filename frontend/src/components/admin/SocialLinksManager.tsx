"use client";

import { useState, useTransition } from "react";
import { upsertSocialLink, deleteSocialLink, type SocialLinkData } from "@/lib/settings-actions";
import { isPublishableSocialUrl } from "@/lib/social-url";
import { socialUrlError, withHttps, SOCIAL_URL_LIMIT } from "@/lib/settings-validation";
import { glyphFor } from "@/data/social-glyphs";
import { buttonClass, inputClass, selectClass, EmptyState, FormFeedback } from "@/components/admin/ui";
import {
  Field,
  SettingsSection,
  describedBy,
  runSave,
  useUnsavedChanges,
  type Feedback,
} from "@/components/admin/settings-ui";

interface SocialLinkItem {
  id: string;
  platform: string;
  url: string;
  isVisible: boolean;
  sortOrder: number;
}

const PLATFORMS = [
  "Facebook",
  "Instagram",
  "Twitter",
  "LinkedIn",
  "YouTube",
  "WhatsApp",
  "Pinterest",
  "Telegram",
];

const platformName = (platform: string) => (platform === "Twitter" ? "X (Twitter)" : platform);

const EXAMPLES: Record<string, string> = {
  Facebook: "https://www.facebook.com/yourpage",
  Instagram: "https://www.instagram.com/yourname",
  Twitter: "https://x.com/yourname",
  LinkedIn: "https://www.linkedin.com/company/yourcompany",
  YouTube: "https://www.youtube.com/@yourchannel",
  WhatsApp: "https://wa.me/ followed by your number with country code",
  Pinterest: "https://www.pinterest.com/yourname",
  Telegram: "https://t.me/yourname",
};

export default function SocialLinksManager({ initialLinks }: { initialLinks: SocialLinkItem[] }) {
  // The list always reflects what is saved: each save refreshes this page's data.
  const links = [...initialLinks].sort(
    (a, b) => a.sortOrder - b.sortOrder || a.platform.localeCompare(b.platform),
  );
  const [isPending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Feedback>(null);
  /** null: closed. "new": adding. Otherwise the id of the link being edited. */
  const [editing, setEditing] = useState<string | null>(null);

  const used = new Set(links.map((l) => l.platform));
  const nextPosition = links.length ? Math.max(...links.map((l) => l.sortOrder)) + 1 : 1;

  function save(data: SocialLinkData, message: string, done?: () => void) {
    setFeedback(null);
    startTransition(async () => {
      const result = await runSave(() => upsertSocialLink(data), message);
      if (result.ok) done?.();
      setFeedback(result);
    });
  }

  function remove(link: SocialLinkItem) {
    const name = platformName(link.platform);
    if (!window.confirm(`Delete the ${name} link? It will be removed from the website. This cannot be undone.`)) return;
    setFeedback(null);
    startTransition(async () => {
      setFeedback(await runSave(() => deleteSocialLink(link.id), `${name} link deleted.`));
    });
  }

  return (
    <div data-settings-form>
      <SettingsSection
        id="social"
        title="Social media"
        intro="Links to your official profiles. Each visible link appears as a small icon at the bottom of every page, under your contact details, and opens in a new tab. Changes here are saved one link at a time."
        viewLinks={[{ label: "View website footer", href: "/" }]}
      >
        {links.length === 0 && editing !== "new" && (
          <EmptyState
            title="No social media links yet"
            description="The website shows no social icons until you add one. Add only profiles that officially belong to your business."
          />
        )}

        {links.length > 0 && (
          <ul className="space-y-3">
            {links.map((link) => {
              const name = platformName(link.platform);
              const valid = isPublishableSocialUrl(link.platform, link.url);
              const status = !valid
                ? "Not shown: wrong address"
                : link.isVisible
                  ? "Shown on the website"
                  : "Hidden";

              return (
                <li key={link.id} className="rounded-lg border border-admin-border p-4">
                  {editing === link.id ? (
                    <LinkEditor
                      link={link}
                      used={used}
                      pending={isPending}
                      onCancel={() => setEditing(null)}
                      onSave={(data) => save(data, `${platformName(data.platform)} link saved.`, () => setEditing(null))}
                    />
                  ) : (
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-1 basis-64 gap-3">
                        <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-admin-ink" fill="currentColor" aria-hidden="true">
                          <path d={glyphFor(link.platform).path} />
                        </svg>
                        <div className="min-w-0">
                          <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-admin-ink">
                            {name}
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                !valid
                                  ? "border-red-300 text-red-700"
                                  : link.isVisible
                                    ? "border-green-300 text-green-800"
                                    : "border-admin-border-strong text-admin-ink-muted"
                              }`}
                            >
                              {status}
                            </span>
                          </p>
                          <p className="break-all text-sm text-admin-ink-muted">{link.url}</p>
                          <p className="text-xs text-admin-ink-muted">Position {link.sortOrder}</p>
                          {!valid && (
                            <p className="mt-1 text-sm text-red-700">
                              This is not a {name} address. Press Edit and paste the correct one.
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {valid && (
                          <a href={link.url} target="_blank" rel="noopener noreferrer" className={buttonClass.ghost}>
                            Test link<span className="sr-only"> for {name} (opens in a new tab)</span>
                          </a>
                        )}
                        <button type="button" disabled={isPending || editing !== null} className={buttonClass.secondary} onClick={() => { setEditing(link.id); setFeedback(null); }}>
                          Edit<span className="sr-only"> {name} link</span>
                        </button>
                        <button
                          type="button"
                          disabled={isPending || editing !== null}
                          className={buttonClass.secondary}
                          onClick={() =>
                            save(
                              { ...link, isVisible: !link.isVisible },
                              link.isVisible ? `${name} link hidden from the website.` : `${name} link switched on.`,
                            )
                          }
                        >
                          {link.isVisible ? "Hide" : "Show"}<span className="sr-only"> {name} link</span>
                        </button>
                        <button type="button" disabled={isPending || editing !== null} className={buttonClass.danger} onClick={() => remove(link)}>
                          Delete<span className="sr-only"> {name} link</span>
                        </button>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {editing === "new" ? (
          <div className="rounded-lg border border-admin-border-strong bg-admin-ivory p-4">
            <LinkEditor
              position={nextPosition}
              used={used}
              pending={isPending}
              onCancel={() => setEditing(null)}
              onSave={(data) => save(data, `${platformName(data.platform)} link added.`, () => setEditing(null))}
            />
          </div>
        ) : PLATFORMS.some((p) => !used.has(p)) ? (
          <button
            type="button"
            disabled={isPending || editing !== null}
            onClick={() => { setEditing("new"); setFeedback(null); }}
            className={buttonClass.secondary}
          >
            + Add a social media link
          </button>
        ) : (
          <p className="text-sm text-admin-ink-muted">Every available platform has a link. Use Edit to change one.</p>
        )}

        {feedback && (
          <p>
            <FormFeedback ok={feedback.ok} message={feedback.message} />
          </p>
        )}
      </SettingsSection>
    </div>
  );
}

function LinkEditor({
  link,
  position = 1,
  used,
  pending,
  onSave,
  onCancel,
}: {
  /** The link being edited; omitted when adding. */
  link?: SocialLinkItem;
  position?: number;
  used: Set<string>;
  pending: boolean;
  onSave: (data: SocialLinkData) => void;
  onCancel: () => void;
}) {
  const initial = {
    platform: link?.platform ?? "",
    url: link?.url ?? "",
    isVisible: link?.isVisible ?? true,
    order: String(link?.sortOrder ?? position),
  };
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<{ platform?: string; url?: string; order?: string }>({});

  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  useUnsavedChanges("social", dirty);

  // One link per platform, so platforms that already have one are not offered.
  const options = PLATFORMS.filter((p) => !used.has(p) || p === link?.platform);
  if (link && !options.includes(link.platform)) options.unshift(link.platform);

  const prefix = link ? `social-${link.id}` : "social-new";

  function submit() {
    const url = withHttps(draft.url);
    const found = {
      platform: draft.platform ? undefined : "Choose a platform.",
      url: socialUrlError(draft.platform, url) ?? undefined,
      order: /^\d{1,4}$/.test(draft.order.trim()) ? undefined : "Enter a whole number from 0 to 9999.",
    };
    setDraft((d) => ({ ...d, url }));
    setErrors(found);
    if (found.platform || found.url || found.order) return;
    onSave({
      id: link?.id,
      platform: draft.platform,
      url,
      isVisible: draft.isVisible,
      sortOrder: Number(draft.order),
    });
  }

  return (
    <form
      noValidate
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <h3 className="text-sm font-semibold text-admin-ink">
        {link ? `Edit ${platformName(link.platform)} link` : "New social media link"}
      </h3>
      <Field
        id={`${prefix}-platform`}
        label="Platform"
        required
        description="The social network this profile is on."
        appears="Decides which icon is shown. LinkedIn uses a general link icon."
        error={errors.platform}
      >
        <select
          {...describedBy(`${prefix}-platform`, Boolean(errors.platform))}
          value={draft.platform}
          disabled={pending}
          onChange={(e) => { setDraft({ ...draft, platform: e.target.value }); setErrors({}); }}
          className={`${selectClass} max-w-xs`}
        >
          <option value="">Choose…</option>
          {options.map((p) => (
            <option key={p} value={p}>{platformName(p)}</option>
          ))}
        </select>
      </Field>
      <Field
        id={`${prefix}-url`}
        label="Profile address"
        required
        description="Open your profile in a browser, copy the address from the top of the window and paste it here."
        appears="Opens when a visitor clicks the icon."
        error={errors.url}
        after={draft.platform && <p>Looks like: {EXAMPLES[draft.platform] ?? "https://…"}</p>}
      >
        <input
          {...describedBy(`${prefix}-url`, Boolean(errors.url))}
          type="url"
          value={draft.url}
          maxLength={SOCIAL_URL_LIMIT}
          disabled={pending}
          placeholder="https://"
          onChange={(e) => { setDraft({ ...draft, url: e.target.value }); setErrors({}); }}
          className={`${inputClass} max-w-xl`}
        />
      </Field>
      <Field
        id={`${prefix}-order`}
        label="Position"
        description="Controls the order of the icons: the smallest number comes first."
        appears="Order of the icons at the bottom of every page."
        error={errors.order}
      >
        <input
          {...describedBy(`${prefix}-order`, Boolean(errors.order))}
          inputMode="numeric"
          value={draft.order}
          disabled={pending}
          onChange={(e) => { setDraft({ ...draft, order: e.target.value }); setErrors({}); }}
          className={`${inputClass} max-w-24`}
        />
      </Field>
      <label className="flex items-start gap-2 text-sm text-admin-ink">
        <input
          type="checkbox"
          checked={draft.isVisible}
          disabled={pending}
          onChange={(e) => setDraft({ ...draft, isVisible: e.target.checked })}
          className="mt-0.5 h-4 w-4 accent-[var(--admin-spice)]"
        />
        <span>
          <span className="font-semibold">Show on the website</span>
          <span className="block text-admin-ink-muted">Untick to keep the link saved but hidden.</span>
        </span>
      </label>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending || (Boolean(link) && !dirty)} className={buttonClass.primary}>
          {pending ? "Saving…" : link ? "Save link" : "Add link"}
        </button>
        <button type="button" disabled={pending} onClick={onCancel} className={buttonClass.secondary}>
          Cancel
        </button>
      </div>
    </form>
  );
}
