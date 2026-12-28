/**
 * Which addresses may be published as a social profile link: the host has to
 * belong to the platform the link is labelled with. This keeps an advertising
 * or unrelated URL from appearing behind a brand icon.
 *
 * It cannot tell whether a profile is really RASAM's; that is the admin's call.
 */
const PLATFORM_HOSTS: Record<string, string[]> = {
  facebook: ["facebook.com", "fb.com", "fb.me"],
  instagram: ["instagram.com", "instagr.am"],
  twitter: ["x.com", "twitter.com"],
  linkedin: ["linkedin.com", "lnkd.in"],
  youtube: ["youtube.com", "youtu.be"],
  whatsapp: ["wa.me", "whatsapp.com"],
  pinterest: ["pinterest.com", "pin.it"],
  telegram: ["t.me", "telegram.me"],
};

export function isPublishableSocialUrl(platform: string, url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;

  const hosts = PLATFORM_HOSTS[platform.trim().toLowerCase()];
  // A platform not listed above has no known host to compare against.
  if (!hosts) return true;

  return hosts.some((host) => parsed.hostname === host || parsed.hostname.endsWith(`.${host}`));
}
