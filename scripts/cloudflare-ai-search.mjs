// AA Wealth public-site search provisioning. Node 20+; no dependencies.
const domain = "aawealthmanagement.co.za";
const id = "aawealth-public";
const pages = ["/", "/services", "/about", "/faq", "/contact", "/for-agents", "/for-brokers", "/insights"];
const config = {
  id,
  type: "web-crawler",
  source: domain,
  source_params: {
    include_items: pages.map(path => "**" + domain + path),
    exclude_items: ["**/api/**", "**/admin/**", "**/private/**", "**/portal/**", "**/login*", "**/intake/**"],
    web_crawler: {
      parse_type: "sitemap",
      parse_options: {
        specific_sitemaps: ["https://" + domain + "/sitemap.xml"],
        include_images: false,
        use_browser_rendering: false
      }
    }
  },
  sync_interval: 86400,
  public_endpoint_params: { enabled: false },
  index_method: { keyword: true, vector: true }
};
const mode = process.argv[2] ?? "plan";
if (!["plan", "apply", "status", "search"].includes(mode)) {
  console.error("Usage: node scripts/cloudflare-ai-search.mjs [plan|apply|status|search]");
  process.exit(1);
}
if (mode === "plan") {
  console.log(JSON.stringify(config, null, 2));
} else {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID;
  const token = process.env.CLOUDFLARE_AI_SEARCH_TOKEN;
  if (!account || !/^[a-f0-9]{32}$/i.test(account) || !token) {
    throw new Error("Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_SEARCH_TOKEN securely.");
  }
  const base = "https://api.cloudflare.com/client/v4/accounts/" + account + "/ai-search/namespaces/default/instances";
  const instance = "/" + id;
  async function api(path, method = "GET", body, allow404 = false) {
    const res = await fetch(base + path, {
      method, headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal: AbortSignal.timeout(30000)
    });
    if (res.status === 404 && allow404) return null;
    const payload = await res.json();
    if (!res.ok || payload.success !== true) {
      throw new Error("Cloudflare API " + res.status + ": " + JSON.stringify(payload.errors ?? []));
    }
    return payload.result;
  }
  if (mode === "apply") {
    const existing = await api(instance, "GET", undefined, true);
    if (existing) {
      const same = existing.type === config.type &&
        [domain, "https://" + domain, "https://" + domain + "/"].includes(existing.source) &&
        JSON.stringify([...(existing.source_params?.include_items ?? [])].sort()) === JSON.stringify([...config.source_params.include_items].sort()) &&
        JSON.stringify([...(existing.source_params?.exclude_items ?? [])].sort()) === JSON.stringify([...config.source_params.exclude_items].sort()) &&
        existing.source_params?.web_crawler?.parse_type === "sitemap" &&
        JSON.stringify(existing.source_params?.web_crawler?.parse_options?.specific_sitemaps) === JSON.stringify(config.source_params.web_crawler.parse_options.specific_sitemaps) &&
        existing.sync_interval === config.sync_interval &&
        existing.public_endpoint_params?.enabled !== true;
      if (!same) throw new Error("Existing instance differs from restricted configuration. Review in Cloudflare; no changes made.");
      console.log("Instance already exists with matching source restrictions.");
    } else {
      const created = await api("", "POST", config);
      console.log("Created:", created.id);
    }
    console.log("Check indexing using status; inspect Jobs and Items before exposing search.");
  } else if (mode === "status") {
    console.log(JSON.stringify(await api(instance + "/stats"), null, 2));
  } else {
    const query = process.argv.slice(3).join(" ") || "What insurance services does AA Wealth Management offer?";
    const result = await api(instance + "/search", "POST", { messages: [{ role: "user", content: query }] });
    console.log(JSON.stringify(result, null, 2));
  }
}
