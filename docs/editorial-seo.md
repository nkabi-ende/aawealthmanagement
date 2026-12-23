# AA Wealth editorial publishing and discovery

Publish Markdown in content/insights through Pages CMS. Each article needs a stable slug, title, excerpt, real author, publication date, category and published flag. For substantive updates, set dateModified to the actual update date. Place a unique 1200 × 630 cover in public/images/insights and set image and imageAlt.

The shared editorial module generates BlogPosting, publisher/author identifiers, mainEntityOfPage, dates, image, word count, citations from visible links and BreadcrumbList. The Insights hub includes Blog markup; Brandon's author archive includes ProfilePage and Person. Legacy Brandon Nkabinde bylines resolve to the same identity. New contributors should receive a reviewed profile before publishing.

The post-build script validates editorial canonical links, structured data, author/index links and image assets. It generates sitemap.xml (lastmod for articles), robots.txt and llms.txt. The llms.txt file is optional guidance, not an indexing guarantee. Google controls indexing and automatic sitelinks. Submit the sitemap via Search Console and request indexing for new canonical URLs after live verification. Do not use Google's Indexing API for ordinary blogs.

Before deployment: install locked dependencies, type-check, run tests and npm run build. Verify live article, author, index, cover, robots/sitemap and metadata. CMS updates must pass the same build checks.
