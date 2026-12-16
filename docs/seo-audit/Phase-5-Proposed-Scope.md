<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

# Proposed Phase 5 — Owner-Approved SEO Remediation

**Status:** Owner authorized Phase 5 (“GO Green”) on 2026-12-14. The approved About FAQ content update is complete. Remaining work is proposed or deferred based on evidence availability and scope.

## Entry conditions

For remaining implementation work:

1. Relevant owner decisions are recorded in [Owner-Decision-Worksheet.md](Owner-Decision-Worksheet.md). OD-1 through OD-5 are now recorded; broader location copy changes were not needed for this inconsistency.
2. Search Console and Bing exports are supplied or an owner explicitly accepts that data-dependent work will remain deferred.
3. The AI visibility benchmark is run or an owner explicitly accepts that AI visibility outcomes remain unmeasured.
4. The owner confirms which backlog items and pages are in scope for the release.

## Completed work

- Removed the `$166–$599` range from the About FAQ and linked to `/project-support` for current services, scope, and pricing.
- Updated the canonical HTML and Markdown mirror together: `about-us/index.html` and `about-us/index.md`.
- Preserved the 24-service count. No catalog price, structured data, AI discovery file, or location copy was changed.
- Corrected the Phase 4 record: Resource Center source already states 24 services; the earlier observation that it said 23 was an audit error.
- Recorded the owner's decisions and preserved the changelog count as historical.

## Proposed remaining sequence

### Remaining Workstream A — Representation review

- Keep the About FAQ range removed and retain its catalog link across HTML and Markdown.
- Preserve existing location “starting at $166” wording; it does not state a maximum.
- Leave Resource Center copy unchanged because source files already say 24 services.
- Preserve the changelog's 23-service note as historical; README already says 24.
- Only revise machine-readable summaries if a source-of-truth comparison finds an actual contradiction; current summaries explicitly identify the $1,599 offer or say “starting at $166.”
- Recheck Offer/FAQ structured data during any future price/content changes.

**Acceptance:** no stale $166–$599 statement remains in current About copy; links direct visitors to the canonical catalog; historical entries remain identifiable as historical.

### Workstream B — Data-led technical and search fixes

- Analyze supplied GSC/Bing exports and classify pages by search intent and business importance.
- Fix only confirmed indexing, canonical, sitemap, redirect, crawl, or metadata defects.
- Prioritize high-impression low-CTR and positions 5–20 pages using actual export evidence.

**Acceptance:** each change maps to a documented platform issue or measured opportunity; before/after comparison uses equivalent filters and date ranges.

### Workstream C — Evidence improvements on priority pages

- Review the five training and five support pages listed in the Phase 4 report.
- Add approved, verifiable project examples, deliverables, author/instructor credentials, methodology, and limitations where useful.
- Do not publish confidential client details or unsupported results.

**Acceptance:** claims are attributable and documented; page intent, internal links, and visible/schema consistency remain clear.

### Workstream D — Entity and AI discovery consistency

- Reconcile organization/founder/contact facts across the homepage schema, About, Contact, credential verification, and authoritative profiles.
- Validate `ai.txt`, `llms.txt`, `llms-full.txt`, `llms-small.txt`, page summaries, and sitemap destinations against canonical pages.
- Run and archive the fixed Phase 4 AI benchmark before/after using identical prompts and scoring.

**Acceptance:** entity data agrees across sources; AI discovery files resolve to relevant canonical URLs; measured benchmark includes run counts and raw evidence.

## Regression and release gate

Use the complete [Phase 4 regression test plan](Phase-4-Remediation-Plan.md#regression-test-plan): repository claim scan, HTML/Markdown parity, catalog and offer checks, structured-data validation, metadata/canonical checks, internal links, discovery files, mobile/desktop rendering, post-release GSC/Bing inspection, and repeated AI benchmark.

## Explicit exclusions until separately authorized

- No unapproved pricing/count decisions.
- No invented or estimated GSC/Bing metrics, backlink counts, or AI citations.
- No broad crawl directives, DNS, Cloudflare, deployment, or tracking changes without evidence and separate scope approval.
- No automated remediation, commit, push, or deployment as part of this proposal.
