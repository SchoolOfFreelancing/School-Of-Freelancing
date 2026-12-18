

# SEO, AEO, GEO, Entity SEO, and AI Discovery Remediation Audit

**Audit date:** 2026-12-18
**Scope:** Static Cloudflare Workers site source in this repository.  
**Visual content:** No visible page copy, layout, styling, or images were changed.

## Evidence and limits

This is a source-level audit, not a live crawl. It checks HTML metadata, local markdown/discovery assets, Worker routing and headers, robots directives, sitemap structure, and JSON-LD syntax. Live status codes, edge cache behavior, Cloudflare zone rules, external search indexing, rich result eligibility, and AI answer citations cannot be established from repository files; recheck those against production after deployment.

## Findings and remediations

### Technical SEO

- **Observed:** 87 `index.html` documents exist. All have canonical links. The XML sitemap has 86 unique URLs; each maps to an existing local `index.html` source.
- **Observed:** All 87 pages have a title, canonical link, and description meta tag. Attribute order differs across templates, so checks must not assume `name` precedes `content`.
- **Remediated:** No page metadata needed changing in this audit.
- **Still requires production verification:** Check canonical redirects and actual response status for every sitemap URL; inspect `X-Robots-Tag`, `robots.txt`, and edge cache behavior at the deployed host.

### AEO (answer extraction)

- **Observed:** Page markdown mirrors and AI-readable page summaries exist. Question-led FAQ content appears on some relevant pages; coverage and factual consistency are not certified by this technical audit.
- **Remediated:** No FAQ or answer copy was rewritten. All 87 HTML pages have description metadata in the source; meta tags remain available to systems that consume page HTML.
- **Next review:** Audit page-specific answers, prices, delivery ranges, dates, and FAQ structured data against the current visible page before changing content. Do not assume FAQ markup guarantees a search feature.

### GEO (generative search visibility)

- **Observed:** Root `llms.txt`, `llms-small.txt`, `llms-full.txt`, `ai.txt`, and Markdown mirrors are present. Discovery paths are served through a dedicated Worker route with explicit MIME types and CORS.
- **Remediated:** The dedicated Worker route now returns `no-cache, max-age=0, must-revalidate`, preventing compliant clients from treating discovery snapshots as fresh for a fixed TTL. Worker route remains authoritative for the declared document types.
- **Limit:** This improves freshness semantics but cannot guarantee immediate retrieval through every intermediary cache or inclusion/citation by a generative search provider.

### Entity SEO

- **Observed:** Root and `.well-known` AI guidance declare the same `https://schooloffreelancing.com/#organization` identifier and point to the root LLM index. Their `Last-Updated` markers were both `2026-12-16` at the time of this audit.
- **Remediated:** Synchronized both guidance files' `Last-Updated` markers to the audit date.
- **Limit:** Identity claims, `sameAs` profiles, credentials, review counts, and service coverage are source assertions. This audit did not independently validate those claims with external registries or profile owners.

### AI discovery and crawler access

- **Observed:** `robots.txt` allowed general access (with explicit blocked paths and named bot blocks) and declared the XML sitemap. It did not reference the root AI discovery files. The site emits discovery `Link` headers and content signals.
- **Remediated:** Added comment references to the AI discovery files in `robots.txt`, and a root `ai.txt` relation in `_headers`. These references supplement rather than replace the actual discovery documents.
- **Source-verified:** The Worker routes `robots.txt`, `sitemap.xml`, `ai.txt`, and all three `llms` files through a dedicated GET/HEAD handler. It sets explicit MIME types, wildcard CORS, `nosniff`, and revalidation cache headers. `index.md` is served by the normal static asset route. The local test suite includes worker routing coverage for the discovery resources.
- **Still requires production verification:** Confirm the deployed Worker returns 200 for `ai.txt`, all three `llms` files, `index.md`, `robots.txt`, and `sitemap.xml` for both GET and HEAD; verify MIME, CORS, no unexpected HTML fallback, and body freshness. Local source checks cannot establish Cloudflare edge configuration or deployed response behavior.
- **AI citation frequency: not independently verified; measurement required.** No platform citation frequency can be established from robots rules, sitemap presence, or repository files. Measure using a dated, repeatable prompt benchmark across the target AI search products, record citations and run denominators, then update this assessment from the collected results.

## Validation snapshot

- HTML source pages: 87 (excluding dependency files).
- Canonical tags: 87 present.
- Description metadata: 87 present before and after remediation; no page metadata change was needed.
- Sitemap URLs: 86 unique; 0 missing local page sources.
- Crawler policy: general access and `search`, `ai-input`, and `ai-train` content signals are enabled; the XML sitemap is declared. Named disallowed bots remain blocked by explicit rules.
- AI citation frequency: not independently verified; no benchmark dataset is present in the repository.
- Visible page content, CSS, JavaScript, and image assets: unchanged by this remediation.
