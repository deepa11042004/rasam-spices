/**
 * Checks for the admin Settings forms. Length limits match what the database
 * and backend accept, so a long value is reported instead of silently cut off
 * or rejected with a generic error.
 */
import type { CompanySettingsData } from "@/lib/settings-actions";
import { isPublishableSocialUrl } from "@/lib/social-url";

export const COMPANY_LIMITS: Record<keyof CompanySettingsData, number> = {
  companyName: 191,
  email: 191,
  address: 2000,
  fssaiNumber: 100,
  phone: 50,
  phoneHref: 100,
  brandLine: 191,
  launchDate: 100,
  websiteDisplay: 191,
  websiteHref: 191,
  siteDescription: 2000,
  footerTagline: 2000,
};

export const CONTENT_LIMIT = 50000;
export const SOCIAL_URL_LIMIT = 1000;

const digits = (value: string) => value.replace(/\D/g, "");

/** A problem that must be fixed before this value can be saved, or null. */
export function companyFieldError(key: keyof CompanySettingsData, raw: string): string | null {
  const value = raw.trim();
  if (key === "companyName" && !value) return "Enter your company name. This one is required.";
  if (!value) return null;
  if (value.length > COMPANY_LIMITS[key]) {
    return `This is too long. Use ${COMPANY_LIMITS[key]} characters or fewer.`;
  }
  switch (key) {
    case "email":
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
        ? null
        : "Enter a complete email address, like name@company.com.";
    case "phone":
      return /^[+\d\s().-]+$/.test(value) && digits(value).length >= 7 && digits(value).length <= 15
        ? null
        : "Enter a phone number using digits, spaces, +, - or brackets.";
    case "phoneHref":
      return /^tel:\+?\d{7,15}$/i.test(value)
        ? null
        : "Type the number with its country code and no spaces. “tel:” is added for you.";
    case "websiteHref":
      return isWebAddress(value)
        ? null
        : "Enter a complete web address, like https://www.yourcompany.com.";
    default:
      return null;
  }
}

/** Advice that does not stop saving. */
export function companyFieldWarning(
  key: keyof CompanySettingsData,
  values: CompanySettingsData,
): string | null {
  const value = values[key].trim();
  if (!value) return null;
  if (key === "companyName" && /\bspices$/i.test(value)) {
    return "The website adds the word “Spices” to browser tab titles, so it would appear twice.";
  }
  if (key === "fssaiNumber" && !/^\d{14}$/.test(value.replace(/\s/g, ""))) {
    return "FSSAI licence numbers normally have 14 digits. Please check it against your licence.";
  }
  if (key === "phoneHref" && values.phone.trim()) {
    const shown = digits(values.phone);
    const dialled = digits(value);
    if (shown && dialled && !shown.endsWith(dialled) && !dialled.endsWith(shown)) {
      return "This dials a different number from the one visitors see. Leave it blank to keep them the same.";
    }
  }
  if (key === "siteDescription" && value.length > 160) {
    return "Search engines usually cut descriptions off after about 160 characters.";
  }
  return null;
}

/** Tidy a value the way an administrator is likely to mean it. */
export function tidyCompanyValue(key: keyof CompanySettingsData, raw: string): string {
  const value = raw.trim();
  if (!value) return "";
  if (key === "phoneHref") {
    const number = value.replace(/^tel:/i, "").replace(/[\s().-]/g, "");
    return /^\+?\d+$/.test(number) ? `tel:${number}` : value;
  }
  if (key === "websiteHref") return withHttps(value);
  return value;
}

/** Add https:// when someone types a bare address such as instagram.com/name. */
export function withHttps(raw: string): string {
  const value = raw.trim();
  if (!value || /^[a-z][a-z0-9+.-]*:/i.test(value)) return value;
  return /^[^\s/]+\.[^\s]+$/.test(value) ? `https://${value}` : value;
}

function isWebAddress(value: string): boolean {
  if (/\s/.test(value)) return false;
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

export function socialUrlError(platform: string, url: string): string | null {
  if (!url.trim()) return "Paste the address of your profile page.";
  if (url.trim().length > SOCIAL_URL_LIMIT) return "This address is too long.";
  if (!isWebAddress(url.trim()) || !isPublishableSocialUrl(platform, url)) {
    return `This isn’t a ${platform || "social media"} address, so the website would not show it. Copy it from your ${platform || "profile"} page.`;
  }
  return null;
}
