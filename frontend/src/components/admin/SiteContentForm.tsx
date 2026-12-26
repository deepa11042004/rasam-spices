"use client";

import { useState, useTransition } from "react";
import { upsertManySiteContent } from "@/lib/settings-actions";
import { CONTENT_LIMIT } from "@/lib/settings-validation";
import { buttonClass, textareaClass } from "@/components/admin/ui";
import {
  Field,
  SaveBar,
  SettingsSection,
  describedBy,
  runSave,
  useUnsavedChanges,
  type Feedback,
} from "@/components/admin/settings-ui";

export interface ContentField {
  key: string;
  label: string;
  description: string;
  appears: string;
  rows?: number;
  /** The wording the website shows while nothing of your own is saved. */
  standardText: string;
  /** Start with an empty box instead of the standard text (see the home story). */
  startEmpty?: boolean;
}

interface SiteContentFormProps {
  id: string;
  title: string;
  intro: string;
  viewLink: { label: string; href: string };
  fields: ContentField[];
  /** Saved text, keyed by content key. A missing key has never been saved. */
  savedContent: Record<string, string>;
  saveLabel: string;
}

export default function SiteContentForm({
  id,
  title,
  intro,
  viewLink,
  fields,
  savedContent,
  saveLabel,
}: SiteContentFormProps) {
  const startingText = (field: ContentField, saved: Record<string, string>) =>
    saved[field.key] ?? (field.startEmpty ? "" : field.standardText);

  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(savedContent);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, startingText(f, savedContent)])),
  );
  const [feedback, setFeedback] = useState<Feedback>(null);

  const changed = fields.filter((f) => values[f.key] !== startingText(f, saved));
  useUnsavedChanges(id, changed.length > 0);

  function setValue(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setFeedback(null);
  }

  function handleCancel() {
    setValues(Object.fromEntries(fields.map((f) => [f.key, startingText(f, saved)])));
    setFeedback({ ok: true, message: "Changes cancelled. Showing your saved text." });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    // Only edited boxes are saved, so untouched ones keep following the
    // website's standard text (and the launch date).
    const items = changed.map((f) => ({
      key: f.key,
      title: f.label,
      content: (values[f.key] ?? "").trim(),
    }));
    if (items.length === 0) return;

    setFeedback(null);
    startTransition(async () => {
      const result = await runSave(
        () => upsertManySiteContent(items),
        "Saved. Your website now shows the new text.",
      );
      if (result.ok) {
        setSaved((prev) => ({ ...prev, ...Object.fromEntries(items.map((i) => [i.key, i.content])) }));
        setValues((prev) => ({ ...prev, ...Object.fromEntries(items.map((i) => [i.key, i.content])) }));
      }
      setFeedback(result);
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate data-settings-form className="space-y-3">
      <SettingsSection id={id} title={title} intro={intro} viewLinks={[viewLink]}>
        {fields.map((field) => {
          const inputId = `content-${field.key}`;
          const value = values[field.key] ?? "";
          const own = saved[field.key];
          // The story paragraph stops following the launch date once any text is saved.
          const usingStandard = !own || (!field.startEmpty && own === field.standardText);

          return (
            <Field
              key={field.key}
              id={inputId}
              label={field.label}
              changed={value !== startingText(field, saved)}
              description={field.description}
              appears={field.appears}
              after={
                <>
                  <p>
                    <span className="font-medium">On the website now: </span>
                    {usingStandard ? "the standard text." : "your own saved text."}
                  </p>
                  {!value.trim() && (
                    <p className="whitespace-pre-line break-words">
                      <span className="font-medium">Blank, so the website shows: </span>
                      {field.standardText}
                    </p>
                  )}
                </>
              }
            >
              <textarea
                {...describedBy(inputId, false)}
                value={value}
                disabled={isPending}
                maxLength={CONTENT_LIMIT}
                rows={field.rows ?? 4}
                placeholder={field.startEmpty ? "Leave blank to keep the standard paragraph" : "Leave blank to use the standard text"}
                onChange={(e) => setValue(field.key, e.target.value)}
                className={`${textareaClass} max-w-2xl leading-6`}
              />
              <div className="mt-1 flex flex-wrap gap-1">
                {field.startEmpty && !value.trim() && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setValue(field.key, field.standardText)}
                    className={`${buttonClass.ghost} !px-2 !py-1`}
                  >
                    Copy the standard text here to edit it
                  </button>
                )}
                {value.trim() && value !== field.standardText && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() =>
                      setValue(field.key, own === undefined ? startingText(field, saved) : "")
                    }
                    className={`${buttonClass.ghost} !px-2 !py-1`}
                  >
                    Go back to the standard text
                  </button>
                )}
              </div>
            </Field>
          );
        })}
      </SettingsSection>
      <SaveBar
        changedLabels={changed.map((f) => f.label)}
        pending={isPending}
        feedback={feedback}
        onCancel={handleCancel}
        saveLabel={saveLabel}
      />
    </form>
  );
}
