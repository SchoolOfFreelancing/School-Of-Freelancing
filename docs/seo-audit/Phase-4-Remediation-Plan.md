<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

# Phase 4 — SEO Remediation Planning and Owner Decision Register

**Status:** Complete; accepted as a read-only remediation plan.

**Scope:** Repository and publicly discoverable page review. No Search Console or Bing account exports, backlink totals, or measured AI citation observations were available. Those metrics are explicitly unavailable and are not inferred here.

## Remediation finding: service count and price range

The About FAQ states that 24 fixed-price services cost $166–$599. The support catalog also displays 24 services and includes Custom Software Development at $1,599. Its detail page describes an agreed-scope custom software engagement covering architecture, bug fixing, integrations, CI/CD, deployment, testing, and handover. The evidence indicates a price-range inconsistency, not a demonstrated separate service scope: the About statement is broad and the $1,599 offer is in the same 24-item catalog.

At Phase 4 review time, no replacement price statement had been approved. Subsequent owner approval resolved this: remove the About FAQ range and direct readers to the catalog. Repository recheck shows Resource Center already says 24 services; an earlier Phase 4 observation that it said 23 was erroneous. Five location page pairs say 24 packages starting at $166; that minimum-price wording does not claim a maximum. README records 24; the changelog records 23 in a directory-generation note treated as historical by the owner.

### Directly affected count/range copy (Phase 4 review snapshot)

- At Phase 4 review time, `about-us/index.html:473` and `about-us/index.md:70` stated 24 offers, $166–$599. The approved current wording is recorded in [Phase 5 scope](Phase-5-Proposed-Scope.md).
- `resource-center/index.html:405` and `resource-center/index.md:50`: 24 offers; no count correction is needed.
- Location page pairs: `locations/en-au/index.html:370`, `locations/en-au/index.md:43`; `locations/en-bd/index.html:344`, `locations/en-bd/index.md:39`; `locations/en-be/index.html:348`, `locations/en-be/index.md:43`; `locations/en-ca/index.html:344`, `locations/en-ca/index.md:39`; `locations/en-ch/index.html:344`, `locations/en-ch/index.md:39`. These say 24 packages starting at $166.
- `README.md:27`: 24 catalog services in current project structure documentation.
- `CHANGELOG.md:13`: 23 services in a historical directory-generation note; review for historical intent rather than automatically changing it.

### Catalog and machine-readable evidence

- `project-support/index.html:777` and `project-support/index.md:328` list Custom Software Development at $1,599.
- `project-support/software-development/index.html:51-120` includes offer/structured data and the offer price; visible price and FAQ are also present later in the page. `project-support/software-development/index.md:11,28-30` and `project-support/software-development/ai.txt:4` repeat $1,599.
- `project-support/ai.txt:5` says 24 packages starting at $166. This supports a starting price, not the disputed maximum.
- `llms.txt:22`, `llms-full.txt:13,93`, `llms-small.txt:75`, and `sitemap.md:57` identify the $1,599 service. Other machine-readable content includes the support catalog page mirror and detail-level AI summary.
- Project support documentation under `docs/wiki-restructure/` lists the service and $1,599; those references corroborate scope but are not public-page schema.
- The About page JSON-LD graph describes the page and organization; repository inspection did not find the disputed range/count in that graph. No separate JSON-LD FAQ statement carrying the range was found. Reinspect schema during implementation in case data is generated or embedded elsewhere.

Public evidence references: [About page](https://schooloffreelancing.com/about-us), [support catalog](https://schooloffreelancing.com/project-support), [software development detail](https://schooloffreelancing.com/project-support/software-development), and [Resource Center](https://schooloffreelancing.com/resource-center).

## Owner Decision Register

Owner decisions and later corrections:

| ID | Decision | Evidence / impact |
|---|---|---|
| OD-1 | Is Custom Software Development included in the 24 fixed-price offers described by the About FAQ? | **Approved:** yes, it is included in the 24-service catalog. |
| OD-2 | What price treatment should the About FAQ use? | **Approved:** remove the range and direct readers to the catalog for current services, scope, and pricing. |
| OD-3 | Should location pages state the minimum price or a complete price range? | Existing “starting at $166” wording does not assert a maximum; no change approved. |
| OD-4 | Is Resource Center's count of 23 stale? | Repository source already says 24; previous report observation was incorrect; no change needed. |
| OD-5 | Should the changelog's 23-service count be retained? | **Approved:** retain as historical; README already says 24. |

Worksheet: [Owner-Decision-Worksheet.md](Owner-Decision-Worksheet.md).

## Search Data Requirements

Request exports from Google Search Console and Bing Webmaster Tools covering the latest 16 complete months where available, plus a separate last 90 complete days export. Record property/site, date range, timezone, search type, country, device, filters, sampling, and row limits. Keep granular query/page exports separate and do not sum overlapping dimensions.

**Google Search Console:**

- Performance by query and by page: date, query or canonical page URL, clicks, impressions, CTR, average position, search type, country, device.
- Page indexing/URL inspection: URL, index state/reason, last crawl, referring page, sitemap discovery, user-declared and Google-selected canonicals, fetch status.
- Sitemap report: sitemap URL, submission/last-read dates, discovered/indexed URL counts, processing errors.
- Core Web Vitals, HTTPS, and enhancement reports: status, affected URL count/examples, device/report date, issue description.

**Bing Webmaster Tools:**

- Search performance: date, query, page, clicks, impressions, CTR, average position, country/device if available.
- Index coverage/URL inspection: URL, index/crawl state and date, HTTP status, canonical, robots/noindex state, discovery source, issue.
- Crawl information/site scan: URL, issue, severity, crawl date, response/status, description.
- Backlinks: source URL/domain, target URL, anchor text, first/last seen, link status/attributes if available.
- Keywords/inbound links: keyword/page metrics where available; source domains and targets.

Also provide verification state, submitted sitemap details, and a URL inventory classified by business purpose. Google Business Profile metrics, if needed, are a separate source. After receipt, produce baselines, brand/non-brand and geographic/device segments, high-impression low-CTR pages, position 5–20 opportunities, indexed pages without impressions, important non-indexed URLs, and prioritized crawl/link issues. None of these metrics are currently available.

## AI Visibility Benchmark Specification

Test ChatGPT with web search, Gemini with grounding/search, Claude with web search, Microsoft Copilot/Bing AI search, and Perplexity. Record date/time, locale, product/model mode, exact prompt, whether browsing ran, raw answer, cited URLs/domains, brand mention, citation placement, accuracy, competitors, and screenshot/transcript. Use clean sessions where possible and repeat each prompt three times per platform over at least two collection days.

Fixed prompts:

1. Where can I get live one-to-one Linux freelancing training?
2. Which online Linux training programs include hands-on server practice and mentoring?
3. Where can beginners learn Linux administration to pursue freelance work?
4. What training is available for deploying AI agents on Linux?
5. Where can I learn Claude or OpenAI API development for freelance projects?
6. Which provider offers Telnyx or Twilio SMS API training?
7. Who can help troubleshoot a Linux production server remotely?
8. Where can a business get DigitalOcean server setup and deployment support?
9. Who provides production setup for self-hosted AI agents or LocalAI?
10. Where can I get FusionPBX, GOautodial, or VoIP setup support?
11. What does School Of Freelancing offer, and who leads it?
12. What is the price and scope of School Of Freelancing's custom software development support?

Score each run for brand mention, citation, canonical relevant URL citation, citation prominence, accuracy, completeness, competitor citations, and exposed retrieval evidence. Report mention/citation/relevant-URL/accuracy rates with denominators. Treat this as a directional repeatable sample, not platform-wide visibility. No benchmark results are currently available.

## Priority pages for evidence improvements

These are selected by business relevance, not performance metrics.

**Training:** Linux Freelancing Training; Hermes Agent Training; Docker Training; Telnyx SMS API Training; Claude Training.

**Support:** DigitalOcean Cloud Support; Linux Server Support; Voice AI Agent Setup; Hummingbot Installation Support; Custom Software Development.

Evidence work should add only approved, verifiable dated examples, deliverables, instructor/operator role, credentials, and limitations; protect client confidentiality and substantiate claims.

## Prioritized implementation backlog

| Priority / area | Proposed action | Evidence | Expected result | Risks | Regression checks |
|---|---|---|---|---|---|
| P0 Content/entity consistency | At planning time, resolve count and price wording across About, Resource Center, locations, README, and machine-readable summaries. | About range conflicted with catalog offer; Resource Center source was already consistent at 24 (the original observation of 23 was an error). | Consistent human- and machine-facing facts. | Incorrect owner assumption; historical changelog rewritten as current. | Repository scan; HTML/Markdown parity; catalog count and offer verification. |
| P0 Structured data/AEO | Verify visible FAQs, offer data, and any FAQ structured data match approved copy. | Support catalog/detail page includes a $1,599 offer. | Structured data agrees with visible offer. | Misleading structured data if scope or price is oversimplified. | JSON-LD/microdata parse; compare to visible page; rich-result eligibility checks. |
| P1 Search intelligence | Establish recurring GSC/Bing baseline and URL-intent mapping. | Account data unavailable. | Prioritize by measured search opportunity. | Incomplete/sampled exports or mismatched filters. | Reconcile to platform reports; retain filters and date scope. |
| P1 Technical SEO | Audit sitemap, canonicals, indexability, redirects, crawl errors after account exports arrive. | Repository has sitemap and crawler directives; account status unknown. | Resolve evidence-backed discovery/index issues. | Unintended indexing or blocking changes. | URL crawl; status/canonical/robots/sitemap checks. |
| P1 Content quality/trust | Add approved project evidence, outcomes, methodology, and credential links to priority pages. | Existing About, credential, case study and testimonial content; depth varies by page. | More verifiable expertise and decision support. | Unsupported claims or client confidentiality disclosure. | Claim/source/consent review; link/date/author checks. |
| P1 AI discovery/GEO | Keep `ai.txt`, `llms*.txt`, page summaries, and sitemap content accurate after owner decisions. | Discovery files exist; current price/count content is mixed. | Fewer contradictory AI/search summaries. | Stale duplicated claims amplify errors. | Summary-to-canonical comparison; URL checks; benchmark rerun. |
| P1 Entity consistency | Align organization/founder identity, contact data, credentials, and profile links. | Homepage has Organization/Person schema and `sameAs`; About describes founder credentials. | Stronger corroboration across site/profile references. | Incorrect identity/contact claims damage trust. | Cross-page and schema consistency; external profile/link checks. |
| P2 Content gaps | Select guides from query and citation evidence after exports/benchmark. Candidate themes: Linux deployment, AI agents, SMS/VoIP, freelance service delivery. | Themes match offerings; demand has not been measured. | Fill demonstrated informational gaps. | Duplicate/thin content and crawl dilution. | Query-to-page map, originality review, internal links, post-publication baseline. |
| P2 Backlinks/authority | Review Bing backlink exports and relevant external corroboration. | Public GitHub and LinkedIn references exist; link totals unavailable. | Identify authority gaps and relevant references. | Low-quality link building or incorrect third-party claims. | Validate source relevance, target links, and gained/lost domains. |

## Regression Test Plan

1. Search the repository for obsolete count and range claims; document intentional historical instances.
2. Compare changed canonical HTML and Markdown mirrors for count, prices, links, and FAQ text.
3. Verify all 24 catalog cards and detail-page links/prices after owner decision.
4. Parse JSON-LD and microdata; compare offers/FAQs to visible content.
5. Check titles, descriptions, canonicals, robots directives, and social metadata on changed pages.
6. Check internal links among About, catalogs, and service detail pages.
7. Compare AI discovery files and sitemap references against approved canonical facts.
8. Inspect FAQ and offer rendering on mobile and desktop, including accessibility.
9. After publishing, inspect URL indexing/sitemap state in GSC and Bing using retained export scope.
10. Repeat the fixed AI prompt set; preserve raw outputs and avoid causal claims based on a single release.

## Phase 4 limitations and evidence references

Search Console metrics, Bing coverage/query/backlink metrics, and measured AI citations are **unavailable** pending actual exports and benchmark runs. Public discovery is not proof of AI citation eligibility or citation frequency. The subsequent approved About FAQ update is tracked in [Phase 5 scope](Phase-5-Proposed-Scope.md). Evidence sources: the repository paths listed above and public [About](https://schooloffreelancing.com/about-us), [support catalog](https://schooloffreelancing.com/project-support), [software development offer](https://schooloffreelancing.com/project-support/software-development), and [Resource Center](https://schooloffreelancing.com/resource-center).
