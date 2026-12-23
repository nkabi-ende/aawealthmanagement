import type { Insight } from "./insights";

export const SITE = "https://aawealthmanagement.co.za";
export const INSIGHTS_URL = SITE + "/insights";
export const AUTHOR_PATH = "/authors/brandon-tj-nkabinde" as const;
export const AUTHOR_URL = SITE + AUTHOR_PATH;
export const AUTHOR_NAME = "Brandon TJ Nkabinde";
export const AUTHOR_BIO = "Brandon TJ Nkabinde works across life insurance operations, technology entrepreneurship, product architecture and AI development. At AA Wealth Management, his focus is on operations and innovation, responsible distribution and accessible financial protection in South Africa.";
export const AUTHOR_LINKS = [
  { label: "LinkedIn", url: "https://za.linkedin.com/in/brandon-tj-nkabinde" },
  { label: "GitHub", url: "https://github.com/nkabi-ende" },
  { label: "Professional profile", url: "https://brandon-tj-nkabinde.angel-nkabinde73.chatgpt.site/" },
];
export const isBrandon = (name: string) => ["Brandon Nkabinde", AUTHOR_NAME].includes(name);
export const person = () => ({
  "@type": "Person", "@id": AUTHOR_URL + "#person", name: AUTHOR_NAME,
  url: AUTHOR_URL, description: AUTHOR_BIO,
  alternateName: "Brandon Nkabinde",
  worksFor: { "@id": SITE + "/#organisation" },
  sameAs: AUTHOR_LINKS.map((link) => link.url),
});
export const publisher = () => ({
  "@type": "InsuranceAgency", "@id": SITE + "/#organisation",
  name: "AA Wealth Management", url: SITE + "/",
  logo: { "@type": "ImageObject", url: SITE + "/favicon-512.png", width: 512, height: 512 },
});
export const articleUrl = (article: Insight) => INSIGHTS_URL + "/" + article.slug;
export const articleImage = (article: Insight) => SITE + article.image;
export const articleAuthor = (article: Insight) =>
  isBrandon(article.author) ? { "@type": "Person", "@id": AUTHOR_URL + "#person", name: AUTHOR_NAME, url: AUTHOR_URL } : { "@type": "Person", name: article.author };
export const readMinutes = (article: Insight) => Math.max(1, Math.ceil(article.body.trim().split(/\s+/).length / 220));
export function breadcrumb(items: { name: string; url: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem", position: index + 1, name: item.name, item: item.url,
    })),
  };
}
const first = { name: "Home", url: SITE + "/" };
const second = { name: "Insights", url: INSIGHTS_URL };
const graph = (nodes: object[]) => ({ "@context": "https://schema.org", "@graph": nodes });
export function articleSchema(article: Insight) {
  const url = articleUrl(article);
  const sources = Array.from(new Set(Array.from(article.body.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g), (match) => match[1]).filter((link) => !link.startsWith(SITE + "/"))));
  return graph([
    publisher(), ...(isBrandon(article.author) ? [person()] : []),
    {
      "@type": "BlogPosting", "@id": url + "#article", url,
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      headline: article.title, description: article.excerpt,
      image: { "@type": "ImageObject", url: articleImage(article), width: 1200, height: 630, caption: article.imageAlt },
      datePublished: article.date, dateModified: article.dateModified,
      author: articleAuthor(article), publisher: { "@id": SITE + "/#organisation" },
      isPartOf: { "@id": INSIGHTS_URL + "#blog" },
      articleSection: article.category, inLanguage: "en-ZA",
      wordCount: article.body.trim().split(/\s+/).length,
      ...(sources.length ? { citation: sources } : {}),
    },
    breadcrumb([first, second, { name: article.title, url }]),
  ]);
}
export function blogSchema(articles: Insight[]) {
  return graph([publisher(), {
    "@type": "Blog", "@id": INSIGHTS_URL + "#blog", url: INSIGHTS_URL,
    name: "AA Wealth Insights", description: "Insurance, financial wellbeing and responsible distribution perspectives from AA Wealth Management.",
    publisher: { "@id": SITE + "/#organisation" },
    inLanguage: "en-ZA",
    blogPost: articles.map((article) => ({ "@type": "BlogPosting", "@id": articleUrl(article) + "#article", url: articleUrl(article), headline: article.title, datePublished: article.date, author: articleAuthor(article) })),
  }, breadcrumb([first, second])]);
}
export function profileSchema(articles: Insight[]) {
  return graph([publisher(), person(), {
    "@type": "ProfilePage", "@id": AUTHOR_URL, url: AUTHOR_URL, name: AUTHOR_NAME,
    mainEntity: { "@id": AUTHOR_URL + "#person" }, inLanguage: "en-ZA",
    hasPart: articles.filter((article) => isBrandon(article.author)).map((article) => ({ "@type": "BlogPosting", "@id": articleUrl(article) + "#article", url: articleUrl(article), headline: article.title, author: { "@id": AUTHOR_URL + "#person" } })),
  }, breadcrumb([first, second, { name: AUTHOR_NAME, url: AUTHOR_URL }])]);
}
