import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, BookOpen } from "lucide-react";
import SiteLayout from "@/components/SiteLayout";
import { getInsights, prettyInsightDate } from "@/lib/insights";
import { AUTHOR_NAME, AUTHOR_BIO, AUTHOR_LINKS, AUTHOR_URL, isBrandon, profileSchema, SITE } from "@/lib/editorial";

export const Route = createFileRoute("/authors/brandon-tj-nkabinde")({
  head: () => ({
    meta: [
      { title: AUTHOR_NAME + " | Author | AA Wealth Insights" },
      { name: "description", content: AUTHOR_BIO },
      { property: "og:type", content: "profile" },
      { property: "og:title", content: AUTHOR_NAME + " | AA Wealth Insights" },
      { property: "og:description", content: AUTHOR_BIO },
      { property: "og:url", content: AUTHOR_URL },
      { property: "og:image", content: SITE + "/og-image.png" },
      { name: "twitter:title", content: AUTHOR_NAME + " | AA Wealth Insights" },
      { name: "twitter:description", content: AUTHOR_BIO },
    ],
    links: [{ rel: "canonical", href: AUTHOR_URL }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify(profileSchema(getInsights())) }],
  }),
  component: AuthorPage,
});
function AuthorPage() {
  const articles = getInsights().filter((article) => isBrandon(article.author));
  return <SiteLayout>
    <header className="insight-article-hero">
      <div className="wrap insight-article-hero-wrap">
        <Link to="/insights" className="insight-back"><ArrowLeft size={15} /> All insights</Link>
        <p className="insights-eyebrow"><span /> AA WEALTH / AUTHOR</p>
        <h1>{AUTHOR_NAME}</h1>
        <p className="insight-article-lead">{AUTHOR_BIO}</p>
        <p className="editorial-author-links">{AUTHOR_LINKS.map((link) => <a key={link.url} href={link.url} rel="noopener noreferrer" target="_blank">{link.label} <ArrowUpRight size={14}/></a>)}</p>
      </div>
    </header>
    <section className="sec white"><div className="wrap">
      <div className="insights-list-heading"><div><p className="eyebrow">Editorial archive</p><h2>Articles by Brandon.</h2></div></div>
      <div className="insights-article-list">{articles.map((article) => <article key={article.slug} className="insights-card">
        <div className="insights-card-marker"><span>AA</span><BookOpen size={23}/></div>
        <div className="insights-card-copy">
          <p className="insights-card-meta">{article.category} · {prettyInsightDate(article.date)}</p>
          <h3><Link to="/insights/$slug" params={{ slug: article.slug }}>{article.title}</Link></h3>
          <p>{article.excerpt}</p>
          <div className="insights-card-bottom"><Link to="/insights/$slug" params={{ slug: article.slug }}>Read article <ArrowUpRight size={17} /></Link></div>
        </div>
      </article>)}</div>
    </div></section>
  </SiteLayout>;
}
