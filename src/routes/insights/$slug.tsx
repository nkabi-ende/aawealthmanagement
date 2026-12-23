import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, BookOpen, ShieldCheck, Share2 } from "lucide-react";
import { useState } from "react";
import SiteLayout from "@/components/SiteLayout";
import InsightBody from "@/components/InsightBody";
import { getInsight, getInsights, prettyInsightDate } from "@/lib/insights";
import { articleSchema, articleUrl, articleImage, AUTHOR_PATH, AUTHOR_BIO, AUTHOR_URL, isBrandon, readMinutes } from "@/lib/editorial";

export const Route = createFileRoute("/insights/$slug")({
  loader: ({ params }) => {
    const article = getInsight(params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ title: "AA Wealth Insights" }] };
    const article = loaderData;
    const url = articleUrl(article);
    const image = articleImage(article);
    return {
      meta: [
        { title: article.title + " | AA Wealth Insights" },
        { name: "description", content: article.excerpt },
        { name: "author", content: article.author },
        { property: "article:published_time", content: article.date },
        { property: "article:modified_time", content: article.dateModified },
        { property: "article:section", content: article.category },
        ...(isBrandon(article.author) ? [{ property: "article:author", content: AUTHOR_URL }] : []),
        { property: "og:type", content: "article" },
        { property: "og:title", content: article.title },
        { property: "og:description", content: article.excerpt },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { property: "og:image:alt", content: article.imageAlt },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: article.title },
        { name: "twitter:description", content: article.excerpt },
        { name: "twitter:image", content: image },
        { name: "twitter:image:alt", content: article.imageAlt },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [{ type: "application/ld+json", children: JSON.stringify(articleSchema(article)) }],
    };
  },
  component: InsightArticle,
});

function InsightArticle() {
  const article = Route.useLoaderData();
  const [shareStatus, setShareStatus] = useState("");
  const url = articleUrl(article);
  async function share() {
    try {
      if (navigator.share) {
        await navigator.share({ title: article.title, text: article.excerpt, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
        setShareStatus("Link copied");
      } else setShareStatus("Copy this URL: " + url);
    } catch (error) {
      if ((error as Error).name !== "AbortError") setShareStatus("Copy this URL: " + url);
    }
  }
  return (
    <SiteLayout>
      <article className="insight-article">
        <header className="insight-article-hero">
          <div className="wrap insight-article-hero-wrap">
            <Link to="/insights" className="insight-back"><ArrowLeft size={15} aria-hidden="true" /> All insights</Link>
            <p className="insights-eyebrow"><span /> {article.category.toUpperCase()} / AA WEALTH</p>
            <h1>{article.title}</h1>
            <p className="insight-article-lead">{article.excerpt}</p>
            <div className="insight-byline">
              <span className="insight-author-mark" aria-hidden="true">{isBrandon(article.author) ? "BN" : "AA"}</span>
              <div><strong>{isBrandon(article.author) ? <Link to={AUTHOR_PATH}>{article.author}</Link> : article.author}</strong><span>AA Wealth Management · <time dateTime={article.date}>{prettyInsightDate(article.date)}</time> · {readMinutes(article)} min read</span>{article.dateModified !== article.date && <span>Updated <time dateTime={article.dateModified}>{prettyInsightDate(article.dateModified)}</time></span>}</div>
              <BookOpen size={21} aria-hidden="true" />
            </div>
          </div>
        </header>
        <div className="wrap insight-article-grid">
          <aside className="insight-article-side">
            <span>AA / EDITORIAL</span>
            <p>Perspectives on insurance, financial wellbeing and responsible distribution.</p>
            <div className="insight-article-rule"/>
            <Link to="/insights">More perspectives <ArrowRight size={15} aria-hidden="true" /></Link>
          </aside>
          <div>
            {article.image !== "/og-image.png" && <figure className="editorial-cover"><img src={article.image} alt={article.imageAlt} width={1200} height={630} fetchPriority="high" /></figure>}
            <div className="editorial-share" aria-label="Share article">
              <button type="button" onClick={share}><Share2 size={16} aria-hidden="true"/> Share or copy link</button>
              <a href={"https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url)} target="_blank" rel="noopener noreferrer">LinkedIn</a>
              <a href={"https://wa.me/?text=" + encodeURIComponent(article.title + "\n" + url)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
              <span role="status">{shareStatus}</span>
            </div>
            <InsightBody content={article.body} />
            {isBrandon(article.author) && <section className="editorial-author-card"><p className="eyebrow">About the author</p><h2><Link to={AUTHOR_PATH}>{article.author}</Link></h2><p>{AUTHOR_BIO}</p><Link to={AUTHOR_PATH}>View author profile and articles <ArrowRight size={16}/></Link></section>}
            <div className="insight-editorial-disclaimer">
              <ShieldCheck size={21} aria-hidden="true" />
              <p>AA Wealth Management · FSP 50739. Information is general in nature and is not personal financial or legal advice. {article.category === "Consumer protection" && "For a suspected unauthorised deduction, contact SASSA and the insurer directly."}</p>
            </div>
            <section className="editorial-related"><h2>More AA Wealth Insights</h2>{getInsights().filter(a => a.slug !== article.slug).slice(0, 3).map(a => <p key={a.slug}><Link to="/insights/$slug" params={{slug:a.slug}}>{a.title} <ArrowRight size={15}/></Link></p>)}</section>
            <div className="insight-article-end">
              <Link to="/insights" className="insight-end-link"><ArrowLeft size={16} aria-hidden="true" /> Back to Insights</Link>
              {article.category === "Consumer protection" ? <a href="mailto:support@aawealthmanagement.co.za?subject=Policy%20servicing%20enquiry" className="insight-end-link">Contact our support team <ArrowRight size={16} aria-hidden="true" /></a> : <Link to="/contact" className="insight-end-link">Speak to our team <ArrowRight size={16} aria-hidden="true" /></Link>}
            </div>
          </div>
        </div>
      </article>
    </SiteLayout>
  );
}
