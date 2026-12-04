"use client";

import { useState, useTransition } from "react";
import { updateCompanySettings, type CompanySettingsData } from "@/lib/settings-actions";
import { resolvePublicSettings, type PublicCompanySettings } from "@/lib/settings-fallbacks";
import {
  COMPANY_LIMITS,
  companyFieldError,
  companyFieldWarning,
  tidyCompanyValue,
} from "@/lib/settings-validation";
import { buttonClass, inputClass, textareaClass } from "@/components/admin/ui";
import {
  Field,
  SaveBar,
  SettingsSection,
  describedBy,
  runSave,
  useUnsavedChanges,
  type Feedback,
} from "@/components/admin/settings-ui";

type Key = keyof CompanySettingsData;

type FieldConfig = {
  key: Key;
  label: string;
  description: string;
  appears: string;
  placeholder: string;
  type?: "text" | "email" | "tel";
  rows?: number;
  required?: boolean;
  /** What the website shows while this field is blank. */
  whenBlank: (site: PublicCompanySettings) => string;
};

type SectionConfig = {
  id: string;
  title: string;
  intro: string;
  viewLinks: { label: string; href: string }[];
  fields: FieldConfig[];
};

const HOME = { label: "View homepage", href: "/" };
const CONTACT = { label: "View Contact page", href: "/contact" };

const SECTIONS: SectionConfig[] = [
  {
    id: "company",
    title: "Company profile",
    intro:
      "The basic facts about your business. Your email address and phone number are under Contact information below.",
    viewLinks: [CONTACT],
    fields: [
      {
        key: "companyName",
        label: "Company name",
        required: true,
        description:
          "Your brand name, without the word “Spices”. This does not change the logo or the RASAM wordmark.",
        appears: "Browser tab titles on every page, and the © copyright line at the bottom of every page.",
        placeholder: "Your brand name",
        whenBlank: (s) => s.displayName,
      },
      {
        key: "fssaiNumber",
        label: "FSSAI licence number",
        description: "The food business licence number issued to you by FSSAI. Copy it exactly from the licence.",
        appears: "Bottom of every page, and the bottom of the Contact page.",
        placeholder: "14-digit licence number",
        whenBlank: (s) => s.fssaiLicence,
      },
      {
        key: "address",
        label: "Business address",
        description:
          "Your postal address. Press Enter to start a new line, for example: building and area, city and PIN code, state and country.",
        appears:
          "Bottom of every page (line by line), and the bottom of the Contact page (joined with commas).",
        placeholder: "Building, area\nCity and PIN code\nState, country",
        rows: 3,
        whenBlank: (s) => s.address.lines.join(", "),
      },
    ],
  },
  {
    id: "brand",
    title: "Brand identity",
    intro: "Short pieces of wording that express your brand.",
    viewLinks: [HOME],
    fields: [
      {
        key: "brandLine",
        label: "Brand line",
        description: "Your slogan: a few memorable words.",
        appears:
          "Top banner of the homepage, in script lettering under the logo. (The About page has its own fixed tagline.)",
        placeholder: "Your slogan",
        whenBlank: (s) => s.brandLine,
      },
      {
        key: "footerTagline",
        label: "Footer introduction",
        description: "One or two sentences introducing the business. This is the “footer tagline”.",
        appears: "Bottom of every page, under the RASAM name.",
        placeholder: "A sentence or two about what you offer and who should get in touch",
        rows: 3,
        whenBlank: (s) => s.footerTagline,
      },
      {
        key: "launchDate",
        label: "Launch date",
        description: "The date the business or brand launched, written exactly as visitors should read it.",
        appears:
          "In the standard “Our story” paragraph on the homepage. It is not used if that paragraph has your own saved text.",
        placeholder: "Day Month Year, for example 1 January 2025",
        whenBlank: (s) => s.launchDate,
      },
    ],
  },
  {
    id: "website",
    title: "Website information",
    intro:
      "How your website address is written, and how the site is described to search engines.",
    viewLinks: [CONTACT],
    fields: [
      {
        key: "websiteDisplay",
        label: "Website display name",
        description: "The short, readable form of your web address: the words visitors see.",
        appears: "Bottom of the Contact page.",
        placeholder: "yourcompany.com",
        whenBlank: (s) => s.website.display,
      },
      {
        key: "websiteHref",
        label: "Website link address",
        description:
          "The full address opened when someone clicks the display name above. Leave it blank to build it from the display name.",
        appears: "Not visible itself. It is behind the website name at the bottom of the Contact page.",
        placeholder: "https://www.yourcompany.com",
        whenBlank: (s) => s.website.href,
      },
      {
        key: "siteDescription",
        label: "Search engine description",
        description:
          "A summary of the business for Google and other search engines. Aim for 160 characters or fewer.",
        appears:
          "Not visible on the page. Used for search results and link previews of pages without their own description, such as Home and About. Search engines may choose different text.",
        placeholder: "What you sell and who you serve",
        rows: 3,
        whenBlank: (s) => s.siteDescription,
      },
    ],
  },
  {
    id: "contact",
    title: "Contact information",
    intro: "How visitors reach you. These are public: anyone visiting the website can see them.",
    viewLinks: [CONTACT],
    fields: [
      {
        key: "email",
        label: "Public email address",
        type: "email",
        description:
          "The inbox you want customers to write to. Changing it does not change your admin sign-in.",
        appears: "Bottom of every page, and “Prefer to talk directly?” on the Contact page.",
        placeholder: "name@yourcompany.com",
        whenBlank: (s) => s.email,
      },
      {
        key: "phone",
        label: "Public phone number",
        type: "tel",
        description: "The number as visitors should read it. Spaces are fine.",
        appears: "Bottom of every page, the “Call” button on the homepage, and the Contact page.",
        placeholder: "+91 followed by your number",
        whenBlank: (s) => s.phone.display,
      },
      {
        key: "phoneHref",
        label: "Phone link (click to call)",
        type: "tel",
        description:
          "The number a phone dials when a visitor taps your phone number. Usually leave this blank and it is made from the number above. If you fill it in, include the country code; “tel:” is added for you.",
        appears: "Not visible itself. It works behind every place the phone number is shown.",
        placeholder: "Leave blank, or type +91 and the number",
        whenBlank: (s) => s.phone.href,
      },
    ],
  },
];

const ALL_FIELDS = SECTIONS.flatMap((section) => section.fields);

const fieldId = (key: Key) => `setting-${key}`;

export default function CompanySettingsForm({
  initialData,
  homeStoryHasOwnText,
}: {
  initialData: CompanySettingsData;
  /** The homepage story paragraph has saved text, so the launch date is not used there. */
  homeStoryHasOwnText: boolean;
}) {
  const [isPending, startTransition] = useTransition();
  const [saved, setSaved] = useState(initialData);
  const [values, setValues] = useState(initialData);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});

  const changed = ALL_FIELDS.filter((f) => values[f.key] !== saved[f.key]);
  useUnsavedChanges("company", changed.length > 0);

  const site = resolvePublicSettings(values);

  function setValue(key: Key, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFeedback(null);
  }

  /** Tidy and check one field when the administrator moves on from it. */
  function finishField(key: Key) {
    const tidy = tidyCompanyValue(key, values[key]);
    if (tidy !== values[key]) setValues((prev) => ({ ...prev, [key]: tidy }));
    if (tidy !== saved[key]) {
      setErrors((prev) => ({ ...prev, [key]: companyFieldError(key, tidy) ?? undefined }));
    }
  }

  function handleCancel() {
    setValues(saved);
    setErrors({});
    setFeedback({ ok: true, message: "Changes cancelled. Showing your saved settings." });
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const next = { ...values };
    for (const { key } of ALL_FIELDS) next[key] = tidyCompanyValue(key, next[key]);

    // Only edited fields are checked (plus the required name), so an older
    // value elsewhere never blocks an unrelated change.
    const found: Partial<Record<Key, string>> = {};
    for (const { key } of ALL_FIELDS) {
      if (key !== "companyName" && next[key] === saved[key]) continue;
      const error = companyFieldError(key, next[key]);
      if (error) found[key] = error;
    }
    setValues(next);
    setErrors(found);

    const invalid = ALL_FIELDS.filter((f) => found[f.key]);
    if (invalid.length > 0) {
      setFeedback({
        ok: false,
        message: `Not saved. Please fix: ${invalid.map((f) => f.label).join(", ")}.`,
      });
      document.getElementById(fieldId(invalid[0].key))?.focus();
      return;
    }

    setFeedback(null);
    startTransition(async () => {
      const result = await runSave(
        () => updateCompanySettings(next),
        "Saved. Your website now shows the new details.",
      );
      if (result.ok) setSaved(next);
      setFeedback(result);
    });
  }

  return (
    <form onSubmit={handleSubmit} noValidate data-settings-form className="space-y-6">
      {SECTIONS.map((section) => (
        <SettingsSection
          key={section.id}
          id={section.id}
          title={section.title}
          intro={section.intro}
          viewLinks={section.viewLinks}
        >
          {section.fields.map((field) => {
            const id = fieldId(field.key);
            const value = values[field.key];
            const error = errors[field.key];
            const limit = COMPANY_LIMITS[field.key];
            const common = {
              ...describedBy(id, Boolean(error)),
              value,
              placeholder: field.placeholder,
              disabled: isPending,
              required: field.required,
              onBlur: () => finishField(field.key),
            };

            return (
              <Field
                key={field.key}
                id={id}
                label={field.label}
                required={field.required}
                changed={value !== saved[field.key]}
                description={field.description}
                appears={field.appears}
                error={error}
                warning={companyFieldWarning(field.key, values)}
                after={
                  <>
                    {!value.trim() && !field.required && (
                      <p className="break-words">
                        <span className="font-medium">Blank, so the website shows: </span>
                        {field.whenBlank(site)}
                      </p>
                    )}
                    {field.required && !saved[field.key] && (
                      <p>
                        Not saved yet. The website currently shows “{field.whenBlank(resolvePublicSettings(saved))}”.
                      </p>
                    )}
                    {field.key === "companyName" && (
                      <p>
                        Browser tab title preview: <span className="font-medium">{site.displayName} Spices</span>
                      </p>
                    )}
                    {field.key === "siteDescription" && <p>{value.length} characters</p>}
                    {field.key === "launchDate" && homeStoryHasOwnText && (
                      <p className="text-amber-800">
                        Not visible at the moment: the homepage “Our story” paragraph has its own saved text.{" "}
                        <a href="#content-home.aboutText" className="font-medium underline">
                          Go to that paragraph
                        </a>
                      </p>
                    )}
                  </>
                }
              >
                {field.rows ? (
                  <textarea
                    {...common}
                    rows={field.rows}
                    maxLength={limit}
                    onChange={(e) => setValue(field.key, e.target.value)}
                    className={`${textareaClass} max-w-2xl aria-invalid:border-red-600`}
                  />
                ) : (
                  <input
                    {...common}
                    type={field.type ?? "text"}
                    maxLength={limit}
                    onChange={(e) => setValue(field.key, e.target.value)}
                    className={`${inputClass} max-w-xl aria-invalid:border-red-600`}
                  />
                )}
                {field.key === "phoneHref" && value && (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setValue("phoneHref", "")}
                    className={`${buttonClass.ghost} mt-1 !px-2 !py-1`}
                  >
                    Clear and make it from the phone number
                  </button>
                )}
              </Field>
            );
          })}
        </SettingsSection>
      ))}

      <SaveBar
        changedLabels={changed.map((f) => f.label)}
        pending={isPending}
        feedback={feedback}
        onCancel={handleCancel}
        saveLabel="Save business details"
      />
    </form>
  );
}
