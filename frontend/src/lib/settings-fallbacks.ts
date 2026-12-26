/**
 * What the public website shows for each company setting, including the
 * standard text used while a setting is blank.
 *
 * Pure functions, so the public pages and the admin Settings page share one
 * set of rules and the admin preview can never drift from the live website.
 */
import { company as defaults } from "@/data/company";
import type { CompanySettingsRecord } from "@/lib/api-types";

export type PublicCompanySettings = {
  displayName: string;
  brandLine: string;
  launchDate: string;
  phone: { display: string; href: string };
  email: string;
  website: { display: string; href: string };
  address: { lines: string[] };
  fssaiLicence: string;
  siteDescription: string;
  footerTagline: string;
};

export type CompanySettingsValues = Partial<
  Pick<
    CompanySettingsRecord,
    | "companyName"
    | "email"
    | "address"
    | "fssaiNumber"
    | "phone"
    | "phoneHref"
    | "brandLine"
    | "launchDate"
    | "websiteDisplay"
    | "websiteHref"
    | "siteDescription"
    | "footerTagline"
  >
>;

const DEFAULT_SITE_DESCRIPTION =
  "Authentic Indian ground spices and blended masalas by RASAM. Retail, wholesale and distributorship enquiries welcome.";

const DEFAULT_FOOTER_TAGLINE =
  "Authentic Indian spices and masalas for every home. For retail, wholesale and distributorship enquiries, get in touch.";

export function resolvePublicSettings(row: CompanySettingsValues | null): PublicCompanySettings {
  // A number or website saved in only one of its two fields fills in the other,
  // so the visible text and the link can never point to different places.
  const phoneDisplay = row?.phone || row?.phoneHref?.replace(/^tel:/i, "");
  const phoneHref =
    row?.phoneHref || (row?.phone ? `tel:${row.phone.replace(/[^\d+]/g, "")}` : undefined);
  const websiteDisplay = row?.websiteDisplay || row?.websiteHref?.replace(/^https?:\/\//i, "");
  const websiteHref =
    row?.websiteHref ||
    (row?.websiteDisplay ? `https://${row.websiteDisplay.replace(/^https?:\/\//i, "")}` : undefined);

  return {
    displayName: row?.companyName || defaults.displayName,
    brandLine: row?.brandLine || defaults.brandLine,
    launchDate: row?.launchDate || defaults.launchDate,
    phone: {
      display: phoneDisplay || defaults.phone.display,
      href: phoneHref || defaults.phone.href,
    },
    email: row?.email || defaults.email,
    website: {
      display: websiteDisplay || defaults.website.display,
      href: websiteHref || defaults.website.href,
    },
    address: {
      lines: row?.address
        ? row.address.split("\n").map((l) => l.trim()).filter(Boolean)
        : [...defaults.address.lines],
    },
    fssaiLicence: row?.fssaiNumber || defaults.fssaiLicence,
    siteDescription: row?.siteDescription || DEFAULT_SITE_DESCRIPTION,
    footerTagline: row?.footerTagline || DEFAULT_FOOTER_TAGLINE,
  };
}

/** The homepage "Our story" paragraph used while it has no saved text of its own. */
export function standardHomeStory(launchDate: string): string {
  return `Launched on ${launchDate}, RASAM Spices was founded with a simple vision: to bring the authentic taste of India to every home through spices that make everyday cooking more delicious and memorable.`;
}
