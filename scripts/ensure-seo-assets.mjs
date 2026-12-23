import {
  copyFileSync,
  existsSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { resolve } from "node:path";

// Cloudflare's wrangler.jsonc serves static assets from dist/client.
// Make sitemap and robots delivery explicit rather than relying on the
// framework's public-folder copying behavior.
const outputDir = resolve("dist/client");
if (!existsSync(outputDir) || !statSync(outputDir).isDirectory()) {
  throw new Error("Missing dist/client after build; cannot publish SEO assets.");
}

const sitemap = readFileSync("public/sitemap.xml", "utf8");
const serviceCatalog = JSON.parse(readFileSync("src/lib/cover-services.json", "utf8"));
const serviceUrls = serviceCatalog.map(
  (service) => "https://aawealthmanagement.co.za/services/" + service.slug,
);
const expectedUrls = [
  "https://aawealthmanagement.co.za/",
  "https://aawealthmanagement.co.za/services",
  "https://aawealthmanagement.co.za/about",
  "https://aawealthmanagement.co.za/faq",
  "https://aawealthmanagement.co.za/contact",
  "https://aawealthmanagement.co.za/for-agents",
  "https://aawealthmanagement.co.za/for-brokers",
  "https://aawealthmanagement.co.za/insights",
  ...serviceUrls,
];
if (
  !sitemap.startsWith('<?xml version="1.0"') ||
  !sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">') ||
  !sitemap.includes("</urlset>") ||
  expectedUrls.some((url) => !sitemap.includes("<loc>" + url + "</loc>"))
) {
  throw new Error("Sitemap validation failed: expected XML and all public routes.");
}

// Navigation must expose these pages as ordinary links in the prerendered HTML.
const hubFiles = [
  resolve(outputDir, "index.html"),
  [resolve(outputDir, "services/index.html"), resolve(outputDir, "services.html")].find(existsSync),
];
for (const hub of hubFiles) {
  if (!hub || !existsSync(hub)) throw new Error("Cover navigation hub was not prerendered.");
  const html = readFileSync(hub, "utf8");
  const anchors = html.match(/<a\b[^>]*>/gi) || [];
  for (const service of serviceCatalog) {
    if (!anchors.some((tag) => tag.includes('href="/services/' + service.slug + '"'))) {
      throw new Error("Missing crawlable service link in " + hub + ": " + service.slug);
    }
  }
}

// Static hosting must serve real, unique documents for each service, not a generic SPA shell.
for (const service of serviceCatalog) {
  const url = "https://aawealthmanagement.co.za/services/" + service.slug;
  const path = "services/" + service.slug;
  const file = [resolve(outputDir, path + "/index.html"), resolve(outputDir, path + ".html")].find(
    existsSync,
  );
  if (!file) throw new Error("Service page was not prerendered: " + url);
  const html = readFileSync(file, "utf8");
  const canonical = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi) || [];
  if (
    canonical.length !== 1 ||
    !canonical[0].includes('href="' + url + '"') ||
    !html.includes(
      "<title>" +
        service.title.replaceAll("&", "&amp;") +
        " in Durban | AA Wealth Management</title>",
    ) ||
    !html.includes("<h1>" + service.title.replaceAll("&", "&amp;") + "</h1>")
  ) {
    throw new Error("Service page SEO metadata or heading missing: " + url);
  }
}

const robots = readFileSync("public/robots.txt", "utf8");
if (!robots.includes("Sitemap: https://aawealthmanagement.co.za/sitemap.xml")) {
  throw new Error("robots.txt must declare the canonical sitemap URL.");
}

// Every new published CMS article gets a discoverable sitemap URL on the next build.
const contentDir = resolve("content/insights");
const articleUrls = existsSync(contentDir)
  ? readdirSync(contentDir)
      .filter((name) => /^[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.test(name))
      .filter((name) => {
        const source = readFileSync(resolve(contentDir, name), "utf8");
        return /^published:\s*true\s*$/m.test(source.split(/\n---\s*\n/, 1)[0] || source);
      })
      .map((name) => "https://aawealthmanagement.co.za/insights/" + name.slice(0, -3))
  : [];
copyFileSync(resolve("public/robots.txt"), resolve(outputDir, "robots.txt"));

// Editorial pages must be static documents with real anchors, canonical metadata,
// valid structured data and accessible article imagery. Fail the deploy if any diverge.
const site = "https://aawealthmanagement.co.za";
const authorUrl = site + "/authors/brandon-tj-nkabinde";
const insightsUrl = site + "/insights";
const prerendered = (url) => {
  const path = url.slice(site.length).replace(/^\//, "");
  const file = [resolve(outputDir, path + "/index.html"), resolve(outputDir, path + ".html")].find(existsSync);
  if (!file) throw new Error("Editorial page not prerendered: " + url);
  return readFileSync(file, "utf8");
};
const editorialGraph = (url) => {
  const html = prerendered(url);
  const links = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*>/gi) || [];
  if (links.length !== 1 || !links[0].includes('href="' + url + '"')) throw new Error("Invalid canonical: " + url);
  const records = Array.from(html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi), (m) => JSON.parse(m[1])).flatMap((entry) => entry["@graph"] || [entry]);
  return { html, records };
};
const blog = editorialGraph(insightsUrl);
if (!blog.records.some((node) => node["@type"] === "Blog")) throw new Error("Missing Blog schema");
const author = editorialGraph(authorUrl);
if (!author.records.some((node) => node["@type"] === "ProfilePage") || !author.records.some((node) => node["@type"] === "Person" && node.url === authorUrl)) throw new Error("Missing author profile schema");
const urlsAndDates = [];
for (const url of articleUrls) {
  const { html, records } = editorialGraph(url);
  const post = records.find((node) => node["@type"] === "BlogPosting");
  if (!post || post.url !== url || post.mainEntityOfPage?.["@id"] !== url || !post.datePublished || !post.dateModified || !post.author?.name || !post.publisher || !post.image?.url || !records.some((node) => node["@type"] === "BreadcrumbList")) throw new Error("Incomplete article JSON-LD: " + url);
  if (post.author.url && (!html.includes('href="' + post.author.url.slice(site.length) + '"') || !author.html.includes('href="' + url.slice(site.length) + '"'))) throw new Error("Author/article links not reciprocal: " + url);
  if (!blog.html.includes('href="' + url.slice(site.length) + '"')) throw new Error("Article not linked from Insights index: " + url);
  if (!html.match(/<meta\b[^>]*property="og:image"[^>]*>/g)?.some(tag => tag.includes(post.image.url)) || !html.match(/<meta\b[^>]*name="twitter:image"[^>]*>/g)?.some(tag => tag.includes(post.image.url))) throw new Error("Social image metadata mismatch: " + url);
  if (!existsSync(resolve(outputDir, post.image.url.slice(site.length + 1)))) throw new Error("Article social image missing: " + url);
  urlsAndDates.push({ url, date: post.dateModified, title: post.headline, excerpt: post.description });
}
const editorialEntries = [
  { url: authorUrl },
  ...urlsAndDates,
].map(({url, date}) => "  <url><loc>" + url + "</loc>" + (date ? "<lastmod>" + date + "</lastmod>" : "") + "</url>").join("\n");
writeFileSync(resolve(outputDir, "sitemap.xml"), sitemap.replace("</urlset>", editorialEntries + "\n</urlset>"), "utf8");
const llms = [
  "# AA Wealth Management",
  "",
  "> South African insurance advisory and intermediary services, FSP 50739. AA Wealth Insights publishes perspectives on life insurance, financial wellbeing and responsible distribution. Articles are general information, not personalised financial advice.",
  "",
  "## Core pages",
  ...expectedUrls.map((url) => "- [" + (url === site + "/" ? "Home" : url.split("/").pop().replaceAll("-", " ")) + "](" + url + ")"),
  "",
  "## Editorial",
  "- [Brandon TJ Nkabinde, author profile](" + authorUrl + ")",
  ...urlsAndDates.map(({url, title, excerpt}) => "- [" + title + "](" + url + "): " + excerpt.replace(/\n/g, " ")),
  "",
  "- [XML sitemap](" + site + "/sitemap.xml)",
  "",
].join("\n");
writeFileSync(resolve(outputDir, "llms.txt"), llms, "utf8");
console.log("Validated " + articleUrls.length + " editorial pages, Blog, author profile, canonical social images, sitemap and llms.txt.");
