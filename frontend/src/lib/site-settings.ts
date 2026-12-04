/**
 * Public-facing helpers that read company settings and site content from the
 * database, falling back to the hardcoded defaults in src/data/company.ts
 * when a value hasn't been set in the admin panel yet.
 *
 * These are server-only functions (no "use server" — they're not actions,
 * just data fetchers called from Server Components).
 */
import { cache } from "react";
import { api, rethrowNextSignal } from "@/lib/api";
import type {
  CompanySettingsRecord,
  SiteContentRecord,
} from "@/lib/api-types";
import { resolvePublicSettings, type PublicCompanySettings } from "@/lib/settings-fallbacks";
import { isPublishableSocialUrl } from "@/lib/social-url";

// ---------------------------------------------------------------------------
// Company settings
// ---------------------------------------------------------------------------

export type { PublicCompanySettings };

/**
 * Fetch company settings once per request (React `cache` deduplicates within
 * a single render pass). Falls back to the standard text for any field not
 * yet saved in the database (see lib/settings-fallbacks.ts).
 */
export const getPublicSettings = cache(async (): Promise<PublicCompanySettings> => {
  const row = await api<CompanySettingsRecord | null>("/api/settings/company");
  return resolvePublicSettings(row);
});

// ---------------------------------------------------------------------------
// Social links
// ---------------------------------------------------------------------------

export type PublicSocialLink = { platform: string; url: string };

/**
 * Visible social links for the public site, in the order an admin arranged
 * them. These are the SocialLink records managed in admin Settings: the single
 * source of truth, with no duplicate configuration anywhere.
 *
 * A platform with no saved URL simply has no record, so nothing is rendered
 * for it. A database problem resolves to an empty list rather than throwing,
 * because missing icons must never take down the footer.
 */
export const getPublicSocialLinks = cache(
  async (): Promise<PublicSocialLink[]> => {
    try {
      // The backend returns visible links in the order an admin arranged them.
      const rows = await api<PublicSocialLink[]>("/api/settings/social-links");

      // Drop blank, placeholder and wrong-site URLs (for example an advert
      // saved under a platform name).
      return rows.filter(
        (r) => typeof r.url === "string" && isPublishableSocialUrl(r.platform, r.url),
      );
    } catch (err) {
      rethrowNextSignal(err);
      console.error("[getPublicSocialLinks]", err);
      return [];
    }
  },
);

// ---------------------------------------------------------------------------
// Site content (page blocks)
// ---------------------------------------------------------------------------

/**
 * Known content keys used across the site. When adding a new editable text
 * section, add its key here as documentation.
 */
export const SITE_CONTENT_KEYS = {
  // Homepage
  "home.heroHeading": "Homepage hero heading (line 1)",
  "home.heroHighlight": "Homepage hero heading highlight (line 2)",
  "home.partnerStatement": "Homepage partner statement",
  "home.aboutText": "Homepage about section paragraph",

  // About page
  "about.storyIntro": "About page — Our Story introduction paragraphs",
  "about.smallBeginnings": "About page — Small Beginnings section",
  "about.promise": "About page — More Than Spices section",
  "about.founderAjay": "About page — Ajay Ruhela bio",
  "about.founderHoney": "About page — Honey bio",

  // Contact page
  "contact.heading": "Contact page main heading",
  "contact.subtext": "Contact page subtitle paragraph",
} as const;

export type SiteContentKey = keyof typeof SITE_CONTENT_KEYS;

/**
 * Fetch a single content block by key. Returns the DB value or the provided
 * fallback string.
 */
export const getSiteContent = cache(
  async (key: string, fallback: string): Promise<string> => {
    const rows = await api<SiteContentRecord[]>("/api/settings/content", {
      query: { keys: key },
    });
    return rows.find((row) => row.key === key)?.content || fallback;
  },
);

/**
 * Fetch multiple content blocks in one query. Returns a map of key → content,
 * using provided defaults for any missing keys.
 */
export const getSiteContentBatch = cache(
  async (defaults: Record<string, string>): Promise<Record<string, string>> => {
    const keys = Object.keys(defaults);
    const rows = await api<SiteContentRecord[]>("/api/settings/content", {
      query: { keys: keys.join(",") },
    });

    const map: Record<string, string> = { ...defaults };
    for (const row of rows) {
      if (row.content) {
        map[row.key] = row.content;
      }
    }
    return map;
  },
);
