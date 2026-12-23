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
const articleEntries = articleUrls.map((url) => "  <url><loc>" + url + "</loc></url>").join("\n");
const compiledSitemap = sitemap.replace(
  "</urlset>",
  (articleEntries ? articleEntries + "\n" : "") + "</urlset>",
);
writeFileSync(resolve(outputDir, "sitemap.xml"), compiledSitemap, "utf8");
copyFileSync(resolve("public/robots.txt"), resolve(outputDir, "robots.txt"));
console.log("Published sitemap.xml with " + articleUrls.length + " insight URLs and robots.txt");
