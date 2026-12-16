<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

# GitHub Wiki Migration Plan

**Status:** Proposed; no live Wiki pages changed.  
**Website consistency rule:** Use current public website facts for program descriptions, but do not copy legacy claims that conflict with the owner's newer policy decisions.

## Objectives

- Replace outdated and contradictory policy wording.
- Define training completion by educational requirements and state that career outcomes depend on individual skills, effort, experience and market demand.
- Require a dedicated native Linux installation as the primary workstation for Linux system administration training.
- Keep one central approved policy document and link topic pages to it.
- Preserve useful historical material without presenting superseded rules as current.
- Reconcile website, Wiki, enrollment and repository information before publication.

## Website-aligned navigation reference

The website homepage primary menu contains:
- Home (logo)
- Freelancing Training
- Project Support
- Testimonials
- About Us
- Contact Us

The inspected primary navigation contains no dropdown submenu markup. Do not invent dropdowns or present footer links as primary-menu dropdowns.

The footer has three link groups:
- Freelancing Training: six featured program links plus View All Training.
- Project Support: six featured service links plus View All Support.
- Legal & Resources: FAQs, Locations, Refund Policy, Privacy Policy, Resource Center, Terms & Conditions and Credential Verification.

The complete link-by-link map, including all 21 training detail pages, all 24 project-support detail pages, Resource Center children, legal pages and location directory, is maintained in [Website Navigation and Page Directory](Website-Navigation.md).

The Wiki information architecture should mirror the website's two main offerings while keeping policies and technical prerequisites easy to find:
- [Home](Home.md)
- [Website Navigation](Website-Navigation.md)
- [Training Programs](Training-Programs.md)
- [Project Support Services](Project-Support-Services.md)
- [Training Agreement and Student Policies](Training-Agreement-and-Policies.md)
- [Linux Workstation Requirements](Linux-Workstation-Requirements.md)
- Featured program guides for Linux, Hermes Agent and Telnyx SMS API
- Governance documents: Policy Audit, Website–Wiki Consistency and Migration Plan

## Legacy page mapping

| Existing page | Proposed destination | Action |
|---|---|---|
| Home | Home | Replace after approval |
| Communication | Communication and Support | Rewrite and link to central policy |
| Conditions AnyDesk | Remote Access and Security | Replace |
| FAQs | FAQ | Review and rewrite |
| Freelancer ID Bangladesh | Bangladesh Freelancer ID resources | Verify official current process and links |
| Six-month completion failure | Program Duration and Completion | Consolidate; remove income condition |
| Interrupt | Attendance and Leave | Consolidate |
| Linux Freelancing Training | Linux Freelancing Training | Align with current course listing and educational completion policy |
| Prerequisites | Linux Workstation Requirements | Replace with dedicated native Linux requirement |
| Price | Fees and Payments | Link to live program listing; avoid stale duplicated prices |
| Refund Policy | Refund and Cancellation | Reconcile with website Terms and owner-approved terms |
| Official Wiki | Wiki Documentation Guide | Retain/update if useful |
| Risks of Freelancing | Freelancing Risks | Update |
| Training Modules | Training Modules | Rewrite and verify curriculum |
| Training Rules | Training Agreement and Student Policies | Supersede with approved replacement |
| Update | Historical Updates | Archive or remove from active navigation |
| Training completion deadline | Program Duration and Completion | Consolidate |
| Wiki School Of Freelancing | About School Of Freelancing | Rewrite |
| Winning bid | Proposal Writing | Update |
| বাংলা | Bengali documentation | Translate and review against approved English policies |

Confirm exact page titles and slugs against the live Wiki before migration.

## Website source-of-truth rules

1. Use the current public training catalogue for program names, descriptions, session counts, duration and displayed starting prices.
2. Recheck those details immediately before publishing; catalogue content may change.
3. Link to the relevant website program page rather than duplicating a long list of prices in the Wiki.
4. Use the owner's newer policy decisions where current website copy is outdated or contradictory, and flag the website page for coordinated correction.
5. Do not promise employment, freelance projects, clients or income; do not make income a training completion condition.
6. Do not invent refund, attendance, leave, support or payment terms when the website does not clearly establish them.
7. Keep the Wiki's technical prerequisites consistent with the approved dedicated native Linux workstation policy.

## Required website alignment work

1. Homepage and training catalogue: keep course descriptions focused on curriculum and practical skills; avoid outcome promises.
2. Linux training page: preserve course structure and ensure workstation prerequisites match the approved policy.
3. Training Rules: replace legacy attendance, readmission, first-income, availability and completion terms.
4. FAQ: ensure career outcomes are described accurately and reconcile payment information with the actual enrollment process.
5. Terms and Conditions: align contact details and ensure training policies use consistent career-outcome language.
6. Refund Policy: reconcile with Terms, enrollment offer and the new Wiki policy.
7. Structured data, metadata, downloadable files and promotional pages: search for and remove outdated career outcome claims.
8. Training repositories: update README and prerequisites to match dedicated native Linux requirements.

## Safe publishing sequence

1. Finish the website-menu and catalogue page-by-page Wiki audit.
2. Confirm open business decisions in Policy-Audit.md.
3. Approve the central policy and commercial terms.
4. Update conflicting website pages in a coordinated release.
5. Publish the central Training Agreement and policy pages.
6. Publish curriculum and workstation documentation.
7. Update Wiki Home and sidebar navigation from Website-Navigation.md.
8. Add notices and links to superseded Wiki pages; archive useful history.
9. Update relevant training repositories and enrollment material.
10. Verify internal links, external links, mobile readability and website/Wiki consistency.

## Rollback and records

Before replacing a live page, preserve its prior content in version history or a clearly labeled archive. Keep a migration log recording old title, new destination, date, reviewer and publication status. Do not delete historical pages until the owner explicitly approves their removal and confirms that useful information has been retained.
