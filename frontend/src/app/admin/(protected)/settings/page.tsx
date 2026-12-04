import type { Metadata } from "next";
import Link from "next/link";
import { getAdminSettings } from "@/lib/admin-data";
import { resolvePublicSettings, standardHomeStory } from "@/lib/settings-fallbacks";
import CompanySettingsForm from "@/components/admin/CompanySettingsForm";
import SocialLinksManager from "@/components/admin/SocialLinksManager";
import SiteContentForm, { type ContentField } from "@/components/admin/SiteContentForm";
import { SettingsSection, UnsavedChangesGuard } from "@/components/admin/settings-ui";
import { PageHeader, buttonClass } from "@/components/admin/ui";

export const metadata: Metadata = { title: "Settings" };

// ---------------------------------------------------------------------------
// Page wording that can be edited.
// Each standardText matches what the public page shows when nothing is saved.
// ---------------------------------------------------------------------------

const PARAGRAPHS = "Leave an empty line between paragraphs.";

function homepageFields(launchDate: string): ContentField[] {
  return [
    {
      key: "home.heroHeading",
      label: "Main headline, first line",
      description: "A very short phrase. It is the largest text visitors see first.",
      appears: "Homepage top banner.",
      rows: 2,
      standardText: "Rich aroma.",
    },
    {
      key: "home.heroHighlight",
      label: "Main headline, second line",
      description: "Completes the headline. It is shown in gold.",
      appears: "Homepage top banner, under the first line.",
      rows: 2,
      standardText: "Authentic flavours.",
    },
    {
      key: "home.partnerStatement",
      label: "Invitation to business partners",
      description: "One welcoming sentence for retailers, distributors and other partners.",
      appears: "Middle of the homepage, in large italic text that types itself out.",
      rows: 4,
      standardText:
        "Whether you’re a retailer, distributor, wholesaler, or business partner, we’d love to grow together and bring the authentic taste of RASAM to more kitchens.",
    },
    {
      key: "home.aboutText",
      label: "“Our story” summary paragraph",
      description:
        "A short introduction to the business. The standard paragraph includes your Launch date automatically; your own text replaces it completely.",
      appears: "Lower part of the homepage, beside the spice photograph.",
      rows: 5,
      standardText: standardHomeStory(launchDate),
      startEmpty: true,
    },
  ];
}

const ABOUT_FIELDS: ContentField[] = [
  {
    key: "about.storyIntro",
    label: "Our story",
    description: `How the business began. ${PARAGRAPHS}`,
    appears: "Top of the About page, under “Rooted in Our Roots”.",
    rows: 12,
    standardText:
      "Every great journey begins with a dream. Ours began in the heart of rural India, with a simple belief — that a small beginning should never limit a big ambition.\n\nRASAM Spices was born from our desire to bring authentic flavours, dependable quality, and the richness of Indian spices to every kitchen.\n\nComing from a rural background, we understand the value of hard work, trust, and building something with our own hands. We believe that meaningful businesses are not built overnight; they are built through dedication, honest relationships, and the courage to dream beyond boundaries.\n\nWe started RASAM Spices with a vision that goes beyond selling spices. We want to build a brand that people recognise, trust, and proudly welcome into their homes. From everyday cooking to the needs of retailers, wholesalers, hotels, and food businesses, our goal is to make quality spices accessible to more people and more markets.",
  },
  {
    key: "about.smallBeginnings",
    label: "Our ambition",
    description: `Where the business is heading. ${PARAGRAPHS}`,
    appears: "About page, dark band headed “Small Beginnings. Big Ambitions.”",
    rows: 7,
    standardText:
      "Our journey is just beginning, but our vision is much bigger. We aspire to grow from our roots in rural India into a recognised name across the country, creating opportunities, building lasting partnerships, and taking the richness of Indian spices to new markets.\n\nFor us, success is not just about how far a business grows. It is also about the trust it earns, the relationships it builds, and the opportunities it creates along the way.",
  },
  {
    key: "about.promise",
    label: "Our promise",
    description: `What customers and partners can expect from you. ${PARAGRAPHS}`,
    appears: "About page, section headed “More Than Spices. A Promise We Grow With.”",
    rows: 7,
    standardText:
      "At RASAM Spices, we believe that every strong brand begins with a clear purpose. Ours is to grow with integrity, remain committed to quality, and build relationships that last.\n\nWe may have started small, but we are building with a bigger vision — one that honours our roots while reaching for new possibilities.\n\nFrom rural India to kitchens across the nation, this is only the beginning of our journey.",
  },
  {
    key: "about.founderAjay",
    label: "Founder biography: Ajay Ruhela",
    description: "A short professional introduction. The name and photograph are not changed here.",
    appears: "About page, in the Founders panel near the bottom (visitors open it to read).",
    rows: 6,
    standardText:
      "An accomplished business professional with an MBA and over 11 years of business experience, Ajay Ruhela brings valuable expertise in business development, strategic planning, and operations. As Co-Founder, he focuses on driving sustainable growth, strengthening business relationships, and building a strong foundation for long-term success through strategic thinking and effective leadership.",
  },
  {
    key: "about.founderHoney",
    label: "Founder biography: Honey",
    description: "A short professional introduction. The name and photograph are not changed here.",
    appears: "About page, in the Founders panel near the bottom (visitors open it to read).",
    rows: 6,
    standardText:
      "A dynamic leader with a strong academic foundation in B.Tech and MBA, Honey brings expertise in the FMCG industry, with a vision to build a trusted and innovative brand. As Co-Founder & CEO, Honey drives business strategy, product excellence, and brand development, focusing on delivering quality products and creating lasting customer relationships.",
  },
];

const CONTACT_FIELDS: ContentField[] = [
  {
    key: "contact.heading",
    label: "Contact page headline",
    description: "The large heading. Press Enter to start a second line.",
    appears: "Top of the Contact page.",
    rows: 3,
    standardText: "Let’s Grow Together.\nLet’s Spice Up Every Kitchen.",
  },
  {
    key: "contact.subtext",
    label: "Contact page welcome message",
    description: "One or two sentences inviting visitors to get in touch.",
    appears: "Top of the Contact page, under the headline.",
    rows: 3,
    standardText:
      "Whether you’re exploring a business partnership, curious about a product, or just saying hello — we’d love to hear from you.",
  },
];

const SECTION_LINKS = [
  { href: "#company", label: "Company profile" },
  { href: "#brand", label: "Brand identity" },
  { href: "#website", label: "Website information" },
  { href: "#contact", label: "Contact information" },
  { href: "#social", label: "Social media" },
  { href: "#content", label: "Website content" },
  { href: "#security", label: "Security" },
];

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------

export default async function SettingsPage() {
  const { settings, socialLinks, siteContent: siteContentRows } = await getAdminSettings();

  // Build a lookup of saved content values
  const savedContent: Record<string, string> = {};
  for (const row of siteContentRows) {
    savedContent[row.key] = row.content;
  }
  const saved = (fields: ContentField[]) =>
    Object.fromEntries(fields.filter((f) => f.key in savedContent).map((f) => [f.key, savedContent[f.key]]));

  const site = resolvePublicSettings(settings);
  const homeFields = homepageFields(site.launchDate);
  const homeStory = savedContent["home.aboutText"];

  return (
    <UnsavedChangesGuard>
      <div data-settings-page className="mx-auto w-full max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:py-10">
        <div>
          <PageHeader
            title="Website settings"
            description="Change your business details and the wording on your public website. Each setting explains what to enter and where visitors will see it."
          />
          <div className="-mt-4 rounded-lg border border-admin-gold/60 bg-admin-cream px-4 py-4 text-sm leading-6 text-admin-ink sm:px-6">
            <h2 className="font-semibold">How saving works</h2>
            <ul className="mt-1 list-disc space-y-0.5 pl-5 text-admin-ink-muted">
              <li>Nothing changes on the website until you press a Save button.</li>
              <li>The first four sections share one button, “Save business details”.</li>
              <li>Homepage, About page and Contact page wording each have their own Save button.</li>
              <li>Social media links are saved one at a time.</li>
              <li>A blank optional setting is not an error: the website shows its standard text instead.</li>
            </ul>
          </div>
          <nav aria-label="Settings sections" className="mt-4">
            <ul className="flex flex-wrap gap-2">
              {SECTION_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={`${buttonClass.secondary} !px-3 !py-1.5`}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <CompanySettingsForm
          initialData={{
            companyName: settings?.companyName ?? "",
            email: settings?.email ?? "",
            address: settings?.address ?? "",
            fssaiNumber: settings?.fssaiNumber ?? "",
            phone: settings?.phone ?? "",
            phoneHref: settings?.phoneHref ?? "",
            brandLine: settings?.brandLine ?? "",
            launchDate: settings?.launchDate ?? "",
            websiteDisplay: settings?.websiteDisplay ?? "",
            websiteHref: settings?.websiteHref ?? "",
            siteDescription: settings?.siteDescription ?? "",
            footerTagline: settings?.footerTagline ?? "",
          }}
          homeStoryHasOwnText={Boolean(homeStory)}
        />

        <SocialLinksManager
          initialLinks={socialLinks.map((l) => ({
            id: l.id,
            platform: l.platform,
            url: l.url,
            isVisible: l.isVisible,
            sortOrder: l.sortOrder,
          }))}
        />

        <div id="content" className="scroll-mt-24 border-t border-admin-border-strong pt-6">
          <h2 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-admin-ink">
            Website content
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-admin-ink-muted">
            The longer wording on your pages, grouped by page. Products are managed under{" "}
            <Link href="/admin/products" className="font-medium text-admin-spice underline">Products</Link>, and
            the rotating plate of dishes on the homepage under{" "}
            <Link href="/admin/dish-platter" className="font-medium text-admin-spice underline">
              Homepage Dish Platter
            </Link>
            .
          </p>
        </div>

        <SiteContentForm
          id="content-homepage"
          title="Homepage wording"
          intro="The headline and two pieces of text on your front page."
          viewLink={{ label: "View homepage", href: "/" }}
          fields={homeFields}
          savedContent={saved(homeFields)}
          saveLabel="Save homepage wording"
        />
        <SiteContentForm
          id="content-about"
          title="About page wording"
          intro="Your story, ambition, promise and founder biographies."
          viewLink={{ label: "View About page", href: "/about" }}
          fields={ABOUT_FIELDS}
          savedContent={saved(ABOUT_FIELDS)}
          saveLabel="Save About page wording"
        />
        <SiteContentForm
          id="content-contact"
          title="Contact page wording"
          intro="The welcome at the top of the Contact page. Phone, email and address come from the settings above."
          viewLink={{ label: "View Contact page", href: "/contact" }}
          fields={CONTACT_FIELDS}
          savedContent={saved(CONTACT_FIELDS)}
          saveLabel="Save Contact page wording"
        />

        <SettingsSection
          id="security"
          title="Security"
          intro="Your admin sign-in. There is nothing to change or save in this section."
        >
          <dl className="max-w-2xl space-y-4 text-sm leading-6">
            <div>
              <dt className="font-semibold text-admin-ink">Password</dt>
              <dd className="text-admin-ink-muted">
                Changing your password is not available in this admin panel. If you need it changed, or think someone
                else knows it, contact the person who maintains your website.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-admin-ink">Staying signed in</dt>
              <dd className="text-admin-ink-muted">
                A sign-in lasts up to 8 hours. On a shared computer, press “Log out” when you finish.
              </dd>
            </div>
          </dl>
        </SettingsSection>
      </div>
    </UnsavedChangesGuard>
  );
}
