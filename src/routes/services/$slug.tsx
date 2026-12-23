import { getInsight } from "@/lib/insights";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import SiteLayout from "@/components/SiteLayout";
import { ReviewButton } from "@/components/ReviewDialog";
import services from "@/lib/cover-services.json";

const origin = "https://aawealthmanagement.co.za";

export const Route = createFileRoute("/services/$slug")({
  loader: ({ params }) => {
    const service = services.find((entry) => entry.slug === params.slug);
    if (!service) throw notFound();
    return service;
  },
  head: ({ loaderData: service }) => {
    if (!service)
      return {
        meta: [{ title: "Cover not found | AA Wealth" }, { name: "robots", content: "noindex" }],
      };
    const url = origin + "/services/" + service.slug;
    const title = service.title + " in Durban | AA Wealth Management";
    return {
      meta: [
        { title },
        { name: "description", content: service.description },
        { property: "og:title", content: title },
        { property: "og:description", content: service.description },
        { property: "og:url", content: url },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: service.description },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [
              {
                "@type": "WebPage",
                name: title,
                url,
                description: service.description,
                isPartOf: { "@id": origin + "/#website" },
              },
              {
                "@type": "Service",
                name: service.title,
                description: service.description,
                url,
                provider: { "@id": origin + "/#organisation" },
                areaServed: { "@type": "Country", name: "South Africa" },
              },
              {
                "@type": "BreadcrumbList",
                itemListElement: [
                  { "@type": "ListItem", position: 1, name: "Home", item: origin + "/" },
                  {
                    "@type": "ListItem",
                    position: 2,
                    name: "Cover & Services",
                    item: origin + "/services",
                  },
                  { "@type": "ListItem", position: 3, name: service.title, item: url },
                ],
              },
            ],
          }),
        },
      ],
    };
  },
  component: ServicePage,
});

function ServicePage() {
  const service = Route.useLoaderData();
  const related = services.filter((entry) => service.related.includes(entry.slug));
  return (
    <SiteLayout>
      <section className="page-hero cover-detail-hero">
        <div className="wrap">
          <nav className="cover-breadcrumb" aria-label="Breadcrumb">
            <Link to="/">Home</Link>
            <span aria-hidden="true">/</span>
            <Link to="/services">Cover &amp; services</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{service.title}</span>
          </nav>
          <h1>{service.title}</h1>
          <p>{service.intro}</p>
          <div className="cover-detail-actions">
            <ReviewButton cover={service.interest} className="btn btn-gold">
              Get my free review <ArrowRight size={17} />
            </ReviewButton>
            <Link to="/contact" className="btn btn-ghost on-dark">
              Contact an advisor
            </Link>
          </div>
        </div>
      </section>
      <section className="sec white">
        <div className="wrap cover-detail-grid">
          <div>
            <p className="eyebrow">Understand your options</p>
            <h2>What we can discuss with you</h2>
            <ul className="cover-detail-points">
              {service.points.map((point) => (
                <li key={point}>
                  <Check size={20} aria-hidden="true" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <p className="cover-detail-assurance">
              <ShieldCheck size={21} aria-hidden="true" /> AA Wealth Management · Authorised FSP
              50739. Cover is subject to insurer acceptance and applicable policy terms. General
              information, not personal financial advice.
            </p>
          </div>
          <img
            className="cover-detail-photo"
            src={"/images/aa-" + service.image + "-640.webp"}
            alt={service.imageAlt}
            width="640"
            height="427"
            decoding="async"
          />
        </div>
      </section>
      <section className="sec ivory">
        <div className="wrap question-grid">
          <div>
            <p className="eyebrow">Frequently asked</p>
            <h2>Before you apply</h2>
            <Link to="/faq" className="text-link">
              More questions <ArrowRight size={17} />
            </Link>
          </div>
          <div className="cover-detail-answer">
            <h3>{service.question}</h3>
            <p>{service.answer}</p>
            <p>
              If you already have a policy, discuss any replacement, costs and waiting periods
              before cancelling it.
            </p>
            <ReviewButton cover={service.interest} className="btn btn-green">
              Discuss my options
            </ReviewButton>
          </div>
        </div>
      </section>
      <section className="sec white">
        <div className="wrap">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Explore related cover</p>
              <h2>Other protection options</h2>
            </div>
            <Link to="/services" className="text-link">
              All cover options <ArrowRight size={17} />
            </Link>
          </div>
          <div className="cover-related-grid">
            {related.map((entry) => (
              <Link
                key={entry.slug}
                to="/services/$slug"
                params={{ slug: entry.slug }}
                className="cover-related-link"
              >
                {entry.title}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            ))}
          </div>
        </div>
      </section>
      {["life-cover", "funeral-cover", "income-protection"].includes(service.slug) && getInsight("micro-life-insurance-south-africa") && <section className="sec ivory"><div className="wrap">
        <p className="eyebrow">From AA Wealth Insights</p>
        <h2>Beyond the funeral</h2>
        <p>Explore how micro life insurance and responsible payment innovation could improve financial protection for South African households.</p>
        <Link to="/insights/$slug" params={{slug: "micro-life-insurance-south-africa"}} className="text-link">Read the article <ArrowRight size={17}/></Link>
      </div></section>}
    </SiteLayout>
  );
}
