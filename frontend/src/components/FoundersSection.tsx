"use client";

import Image from "next/image";
import { useId, useState } from "react";
import InViewReveal from "@/components/InViewReveal";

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

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

interface FoundersSectionProps {
  founderAjayBio?: string;
  founderHoneyBio?: string;
}

/**
 * Collapsible Founders panel for the bottom of the About page.
 *
 * - Collapsed by default.
 * - Smoothly expands to reveal the founder profiles.
 * - Shows each photograph in a 3:4 box, the shape of the source portraits, so
 *   heads are not cropped. `framing` enlarges a photo whose subject is further away.
 * - Supports keyboard interaction and accessible expanded-state attributes.
 * - Respects reduced-motion preferences.
 * - Reuses existing RASAM design tokens and styling.
 */
export default function FoundersSection({
  founderAjayBio,
  founderHoneyBio,
}: FoundersSectionProps) {
  const [open, setOpen] = useState(false);

  const idBase = useId();
  const triggerId = `${idBase}-trigger`;
  const panelId = `${idBase}-panel`;

  // Build founders array with potentially overridden bios
  const founders: Founder[] = [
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
    <section aria-labelledby={triggerId} className="bg-parchment">
      <div className="mx-auto max-w-4xl px-6 pb-16 pt-10 lg:px-10 lg:pb-20 lg:pt-14">
        {/* Collapsible heading */}
        <button
          type="button"
          id={triggerId}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className="group flex w-full items-center justify-between gap-6 rounded-card border border-turmeric/40 bg-ivory px-6 py-5 text-left shadow-card transition-colors hover:border-turmeric hover:bg-ivory-deep/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-turmeric sm:px-8 sm:py-6"
        >
          <div className="min-w-0">
            <p className="eyebrow">Leadership</p>

            <h2 className="display-heading mt-2 text-3xl text-earth sm:text-4xl">
              Founders
            </h2>

            <p className="mt-2 max-w-prose text-base leading-7 text-earth-muted">
              Meet the people behind RASAM and the vision driving our journey.
            </p>
          </div>

          <span
            aria-hidden="true"
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-turmeric/50 bg-ivory text-earth transition-transform duration-300 ease-out motion-reduce:transition-none ${
              open ? "rotate-180" : ""
            }`}
          >
            <ChevronIcon />
          </span>
        </button>

        {/* Animated collapsible content */}
        <div
          id={panelId}
          role="region"
          aria-labelledby={triggerId}
          aria-hidden={!open}
          inert={!open}
          className={`grid overflow-hidden transition-[grid-template-rows,margin-top,opacity] duration-500 ease-in-out motion-reduce:transition-none ${
            open
              ? "mt-6 grid-rows-[1fr] opacity-100"
              : "mt-0 grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="min-h-0">
            <div className="rounded-card border border-turmeric/30 bg-ivory p-6 shadow-card sm:p-8">
              <p className="text-base leading-7 text-earth-muted">
                Our leadership team brings a wealth of experience and expertise:
              </p>

              <ul className="mt-6 divide-y divide-turmeric/20">
                {founders.map((founder) => (
                  <li key={founder.id} className="py-8 first:pt-0 last:pb-0">
                    <InViewReveal className="founder-reveal">
                      <div className="grid gap-5 sm:grid-cols-[120px_1fr] sm:items-start sm:gap-6">
                        {/* Founder photograph */}
                        <div className="relative mx-auto aspect-[3/4] w-28 overflow-hidden rounded-xl bg-white ring-1 ring-turmeric/30 sm:mx-0 sm:w-[120px]">
                          <Image
                            src={founder.image.src}
                            alt={founder.image.alt}
                            fill
                            sizes="150px"
                            quality={90}
                            className={`object-cover object-top ${founder.image.framing ?? ""}`}
                          />
                        </div>

                        {/* Founder information */}
                        <div className="text-center sm:text-left">
                          <h3 className="display-heading text-2xl text-earth sm:text-3xl">
                            {founder.name}
                          </h3>

                          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.18em] text-green">
                            — {founder.role}
                          </p>

                          <p className="mt-4 text-base leading-7 text-earth-muted">
                            {founder.description}
                          </p>
                        </div>
                      </div>
                    </InViewReveal>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
