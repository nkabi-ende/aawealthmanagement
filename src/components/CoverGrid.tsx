import { Link } from "@tanstack/react-router";
import { ReviewButton } from "./ReviewDialog";
import type { ReactNode } from "react";

type Item = {
  slug: string;
  interest: string;
  title: string;
  desc: string;
  icon: ReactNode;
  feature?: boolean;
  ribbon?: string;
};

const ITEMS: Item[] = [
  {
    slug: "funeral-cover",
    interest: "Funeral cover",
    title: "Funeral Cover",
    desc: "Help with funeral expenses. Ask us about family members, premiums, waiting periods and claim requirements.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M3 11l9-8 9 8v10a2 2 0 01-2 2h-4v-7H9v7H5a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    slug: "pensioners-funeral-cover",
    interest: "Pensioners funeral cover",
    title: "Advanced Pensioners Funeral Plan",
    desc: "Explore funeral cover for parents and grandparents. Entry ages, premiums and eligibility depend on the insurer’s current product terms.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M12 2l8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    feature: true,
    ribbon: "For pensioners",
  },
  {
    slug: "life-cover",
    interest: "Life cover",
    title: "Life Cover",
    desc: "Help your loved ones with home loans, school fees and living costs through a life-cover payout, subject to policy terms.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
  {
    slug: "income-protection",
    interest: "Income protection",
    title: "Income Protection",
    desc: "Explore a monthly benefit if illness or injury prevents you from working, subject to policy terms.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
      </svg>
    ),
  },
  {
    slug: "critical-illness-cover",
    interest: "Critical illness",
    title: "Critical Illness",
    desc: "Explore a lump sum for specified serious illnesses. Definitions, severity requirements and exclusions apply.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
      </svg>
    ),
  },
  {
    slug: "disability-cover",
    interest: "Disability cover",
    title: "Disability Cover",
    desc: "Explore financial support if you meet your policy’s disability definition. Benefits and exclusions vary.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" />
      </svg>
    ),
  },
  {
    slug: "savings-and-retirement",
    interest: "Savings & retirement",
    title: "Savings & Retirement",
    desc: "Discuss savings and retirement goals, costs, investment risks and suitable options with your advisor.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M3 3v18h18M7 14l4-4 4 4 6-6" />
      </svg>
    ),
  },
  {
    slug: "group-and-stokvel-cover",
    interest: "Group & stokvel",
    title: "Group & Stokvel",
    desc: "Explore group cover options for your society, stokvel or employees, subject to the insurer’s requirements.",
    icon: (
      <svg
        width="22"
        height="22"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
      </svg>
    ),
  },
];

const PRODUCT_VISUALS: Record<string, { src: string; alt: string }> = {
  "Funeral Cover": {
    src: "family",
    alt: "Illustrative multigenerational South African family together in a garden",
  },
  "Advanced Pensioners Funeral Plan": {
    src: "seniors",
    alt: "Illustrative portrait of a smiling older South African couple on a garden patio",
  },
  "Life Cover": {
    src: "family",
    alt: "Illustrative parents, children and grandparents enjoying family time",
  },
  "Income Protection": {
    src: "income",
    alt: "Illustrative South African small-business owner working in her studio",
  },
  "Critical Illness": {
    src: "health",
    alt: "Illustrative reassuring conversation between a woman and a healthcare professional",
  },
  "Disability Cover": {
    src: "health",
    alt: "Illustrative consultation about health and support needs",
  },
  "Savings & Retirement": {
    src: "planning",
    alt: "Illustrative couple planning their financial future together at home",
  },
  "Group & Stokvel": {
    src: "group",
    alt: "Illustrative South African community members at a garden-table group meeting",
  },
};
export default function CoverGrid() {
  return (
    <div className="grid cards7">
      {ITEMS.map((it) => (
        <article key={it.title} className={`card${it.feature ? " feature" : ""}`}>
          <img
            className="product-photo"
            src={"/images/aa-" + PRODUCT_VISUALS[it.title].src + "-640.webp"}
            alt={PRODUCT_VISUALS[it.title].alt}
            width="640"
            height="427"
            loading="lazy"
            decoding="async"
          />
          {it.ribbon && <div className="ribbon">{it.ribbon}</div>}
          <div className="ic">{it.icon}</div>
          <h3>{it.title}</h3>
          <p>{it.desc}</p>
          <Link className="more cover-card-link" to="/services/$slug" params={{ slug: it.slug }}>
            Explore {it.interest.toLowerCase()} →
          </Link>
          <ReviewButton className="more cover-card-review" cover={it.interest}>
            Discuss this cover
          </ReviewButton>
        </article>
      ))}
      <article className="card cta-card">
        <h3>Not sure what you need?</h3>
        <p>Let us map your gaps in a free 15-minute review.</p>
        <ReviewButton className="btn btn-gold" style={{ alignSelf: "flex-start", marginTop: 6 }}>
          Start free
        </ReviewButton>
      </article>
    </div>
  );
}
