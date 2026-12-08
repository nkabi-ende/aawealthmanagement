# Cloudflare AI Search — AA Wealth public website

This setup provisions a dedicated, private-by-default Cloudflare AI Search instance for the public marketing website. It does not change the existing static website deployment, lead forms, Zoho integration, or intake Worker.

## Activate

1. In Cloudflare, open the account that owns aawealthmanagement.co.za. Copy its account ID.
2. Create an account-scoped API token with **AI Search:Edit** and **AI Search:Run** permissions. Keep the token out of source code and chat.
3. From the repository root, using Node 20 or newer, set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_AI_SEARCH_TOKEN in your environment (or use the manual GitHub Actions workflow if present, with those repository secrets).
4. Run:

```sh
node scripts/cloudflare-ai-search.mjs plan
node scripts/cloudflare-ai-search.mjs apply
node scripts/cloudflare-ai-search.mjs status
node scripts/cloudflare-ai-search.mjs search "What insurance services does AA Wealth Management offer?"
```

The apply command creates the instance only if missing. If an existing instance differs in the checked scope, it stops instead of overwriting account configuration. Automatic indexing begins upon creation; wait until the dashboard reports successful indexing before querying. No public endpoint is enabled by this script.

## Scope and safeguards

- Instance: aawealth-public, namespace: default.
- Source: aawealthmanagement.co.za; sitemap-only crawl, explicit allowlist for the eight existing sitemap URLs, text-only extraction, daily sync.
- Hybrid keyword and vector retrieval. Browser rendering is disabled because the existing site prerenders static HTML.
- No R2, CRM, private documents, policyholder data, form submission endpoints or other account data.
- The allowlist is intentionally exact. New pages require a reviewed configuration change. Before activation, confirm that the eight pages do not render personal information and that the live sitemap and canonical URL paths match the repository.
- Keep the public endpoint disabled until indexing is verified and a separate public-search launch is approved. Do not use AI-generated insurance advice, premium quotes or eligibility determinations. Any later assistant must cite published sources, avoid soliciting ID/policy/medical details, and route personal advice and policy enquiries to an authorised representative.
- Cloudflare AI Search is not a submission mechanism for Google, ChatGPT or other external search engines.

## Acceptance checks

In Cloudflare AI Search > aawealth-public, inspect Jobs and Items. Confirm that all eight intended pages index and that no other URLs, forms with personal data, or private endpoints are indexed. If a path is skipped, inspect Cloudflare's matching logs before changing the rules; do not broaden the scope indiscriminately. Check WAF/bot rules only if the crawler is blocked; avoid globally disabling protections.

Run the status and search commands. Review source URLs for funeral cover, life cover, claims assistance, contact information and FSP information (only where supported by published content). Validate that a query for a specific client's policy cannot retrieve any private information. Test the existing website and lead submission flow independently. Do not enable public search/chat or MCP until separately reviewed.

Official references:
- https://developers.cloudflare.com/ai-search/configuration/data-source/website/
- https://developers.cloudflare.com/ai-search/configuration/indexing/path-filtering/
- https://developers.cloudflare.com/ai-search/api/instances/rest-api/
- https://developers.cloudflare.com/ai-search/api/search/rest-api/
