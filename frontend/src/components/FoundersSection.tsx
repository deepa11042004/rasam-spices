import Image from "next/image";
import InViewReveal from "@/components/InViewReveal";
import OrnamentDivider from "@/components/OrnamentDivider";

type Founder = {
  id: string;
  name: string;
  role: string;
  description: string;
  image: {
    src: string;
    alt: string;
    /** Per-photo framing so head size and eye line match across portraits. */
    framing?: string;
  };
};

// Default bios used when no prop is provided.
const DEFAULT_AJAY_BIO =
  "An accomplished business professional with an MBA and over 11 years of business experience, Ajay Ruhela brings valuable expertise in business development, strategic planning, and operations. As Co-Founder, he focuses on driving sustainable growth, strengthening business relationships, and building a strong foundation for long-term success through strategic thinking and effective leadership.";

const DEFAULT_HONEY_BIO =
  "A dynamic leader with a strong academic foundation in B.Tech and MBA, Honey brings expertise in the FMCG industry, with a vision to build a trusted and innovative brand. As Founder & CEO, Honey drives business strategy, product excellence, and brand development, focusing on delivering quality products and creating lasting customer relationships.";

const SAMRIDDHI_BIO =
  "A qualified professional with B.Tech and M.Tech degrees and over 5 years of corporate experience, Samriddhi brings valuable industry knowledge and a strategic perspective to the team. As Co-Founder, she contributes to business planning, organizational development, and strategic decision-making, helping the company pursue innovation, operational excellence, and sustainable growth.";

interface FoundersSectionProps {
  founderAjayBio?: string;
  founderHoneyBio?: string;
}

/**
 * Founders section for the bottom of the About page.
 *
 * Always visible: each founder gets a large portrait beside their introduction,
 * with the photograph alternating sides from tablet width upwards. Each profile
 * fades and rises in the first time it is scrolled to (.founder-reveal).
 *
 * The portraits have white backgrounds, so they are multiplied onto the ivory
 * frame to sit naturally on the page. They are anchored to the top so heads are
 * never cropped; `framing` enlarges a photo whose subject is further away.
 */
export default function FoundersSection({
  founderAjayBio,
  founderHoneyBio,
}: FoundersSectionProps) {
  // Build founders array with potentially overridden bios
  const founders: Founder[] = [
    {
      id: "ajay",
      name: "Ajay Ruhela",
      role: "Co-Founder",
      description: founderAjayBio || DEFAULT_AJAY_BIO,
      image: {
        src: "/images/Founder 1.jpeg",
        alt: "Portrait of Ajay Ruhela, Co-Founder of RASAM Spices",
      },
    },
    {
      id: "honey",
      name: "Honey",
      role: "Founder & CEO",
      // A biography saved in admin Settings may still use the old title. This
      // corrects it on screen only, until the saved text is updated.
      description: (founderHoneyBio || DEFAULT_HONEY_BIO).replace(
        "As Co-Founder & CEO, Honey",
        "As Founder & CEO, Honey",
      ),
      image: {
        src: "/images/Founder 2.jpeg",
        alt: "Portrait of Honey, Founder & CEO of RASAM Spices",
        framing: "translate-y-[4.9%] scale-[1.22] origin-top",
      },
    },
    {
      id: "samriddhi",
      name: "Samriddhi Singh",
      role: "Co-Founder",
      description: SAMRIDDHI_BIO,
      image: {
        src: "/images/Founder 3.jpeg",
        alt: "Portrait of Samriddhi Singh, Co-Founder of RASAM Spices",
      },
    },
  ];

  return (
    <section
      aria-labelledby="founders-heading"
      className="border-t border-[#c79a53]/40 bg-[#f2ebdd] text-[#30231d]"
    >
      <div className="mx-auto max-w-6xl px-6 py-20 lg:px-10 lg:py-28">
        <header className="mx-auto max-w-2xl text-center">
          <p className="eyebrow justify-center">Leadership</p>
          <h2
            id="founders-heading"
            className="display-heading mt-4 text-4xl sm:text-5xl lg:text-6xl"
          >
            Founders
          </h2>
          <OrnamentDivider className="mx-auto mt-5 !text-[#c79a53]" />
          <p className="mt-6 text-lg leading-8 text-[#65574d]">
            Meet the people behind RASAM and the vision driving our journey.
          </p>
          <p className="mt-2 text-base leading-7 text-[#65574d]">
            Our leadership team brings a wealth of experience and expertise.
          </p>
        </header>

        <div className="mt-16 space-y-20 lg:mt-20 lg:space-y-28">
          {founders.map((founder, index) => {
            const flipped = index % 2 === 1;
            return (
              <InViewReveal key={founder.id} className="founder-reveal">
                <article
                  aria-labelledby={`founder-${founder.id}`}
                  className="grid items-center gap-10 md:grid-cols-2 md:gap-12 lg:gap-20"
                >
                  {/* Founder photograph, with an offset gold keyline behind it */}
                  <div
                    className={`relative mx-auto w-full max-w-sm md:max-w-none ${
                      flipped ? "md:order-2" : ""
                    }`}
                  >
                    <div
                      aria-hidden="true"
                      className={`absolute inset-0 translate-y-3 rounded-frame border border-[#c79a53] ${
                        flipped ? "translate-x-3" : "-translate-x-3"
                      }`}
                    />
                    <div className="relative isolate overflow-hidden rounded-frame bg-[#faf7f0] pt-5 shadow-lift ring-1 ring-[#c79a53]/40">
                      <div className="relative aspect-[3/4]">
                        <Image
                          src={founder.image.src}
                          alt={founder.image.alt}
                          fill
                          sizes={
                            founder.image.framing
                              ? "(min-width: 1152px) 605px, (min-width: 768px) 55vw, (min-width: 432px) 469px, 110vw"
                              : "(min-width: 1152px) 496px, (min-width: 768px) 45vw, (min-width: 432px) 384px, 90vw"
                          }
                          quality={90}
                          className={`object-cover object-top mix-blend-multiply ${founder.image.framing ?? ""}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Founder introduction */}
                  <div className={flipped ? "md:order-1" : ""}>
                    <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#a63d26] sm:text-sm">
                      {founder.role}
                    </p>
                    <h3
                      id={`founder-${founder.id}`}
                      className="display-heading mt-3 text-4xl sm:text-5xl"
                    >
                      {founder.name}
                    </h3>
                    <div aria-hidden="true" className="mt-5 h-0.5 w-16 bg-[#c79a53]" />
                    <p className="mt-6 max-w-prose text-base leading-8 text-[#65574d] lg:text-lg lg:leading-9">
                      {founder.description}
                    </p>
                  </div>
                </article>
              </InViewReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
