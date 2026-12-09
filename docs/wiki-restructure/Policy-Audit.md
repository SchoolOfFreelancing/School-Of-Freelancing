# School Of Freelancing Wiki — Policy Audit

**Audit status:** Repository-source revalidation of homepage navigation, catalogue pages and sitemap; production deployment status is owner-reported  
**Audit date:** 7 December 2026  
**Owner decisions:** Replace outdated policies; remove first-income guarantees; require a dedicated native Linux installation.

## Confirmed owner decisions

1. Replace outdated policies rather than lightly edit legacy wording.
2. Remove first-income / guaranteed-income policies and all income-dependent completion conditions.
3. Require a dedicated native Linux installation on the trainee's physical computer for Linux system administration training. VM/WSL/container/browser Linux may be supplementary lab tools only when specifically approved.
4. Retain career guidance and mentorship as educational support, without promising employment, clients, project awards or income.

## Live website conflicts identified


| Website location | Current public statement observed | Conflict / required action |
|---|---|---|
| Training catalogue | Program cards currently show session counts, training-hour allocations, durations and starting prices | Treat as current public listing snapshot, but recheck at publication; do not duplicate all dynamic prices in Wiki |
| Training Rules | Contains 25% and 50% readmission charges, 90 business-day wording, first-income conditions, 24/7 responsiveness language and a post-training $300/year membership | Replace these terms only after owner confirms new attendance, support and post-training terms |
| Training Rules | Says Windows/dual boot use is not permitted, but does not clearly define the agreed dedicated native Linux setup | Rewrite with a clear physical-computer native Linux requirement and approved release/hardware baseline |
| Terms and Conditions | Repository page snapshot uses the current support@schooloffreelancing.com contact address and disclaims guaranteed employment/income/client outcomes | Keep the support email and no-guarantee wording consistent |

## Website menu and catalogue revalidation — 7 December 2026

The homepage and catalogue source files in the repository were inspected alongside `sitemap.xml`.

- Primary menu: Home (logo), Freelancing Training, Client Support, Testimonials, About Us and Contact Us.
- The primary navigation markup contains no dropdown submenu items.
- Footer groups: Freelancing Training (six featured links plus View All), Client Support (six featured links plus View All), and Legal & Resources (seven links).
- Training catalogue: 21 program detail pages.
- Client Support catalogue: 24 service detail pages. The prior Wiki list had 23; **Custom Software Development Support** at `/client-support/software-development` was missing and has now been added.
- Resource Center: FAQs, Testimonials, Intro Video, Case Studies and five guides.
- The full label-to-URL inventory is in [Website Navigation and Page Directory](Website-Navigation.md). The indexes now link each of the 21 training programs and 24 support services to their detail pages.

### Source/deployment consistency note


## Findings requiring action

| Topic | Proposed action |
|---|---|
| Completion | Define completion by educational requirements, not income |
| Attendance | Replace overlapping absence, pause, deadline and readmission provisions with one clear policy |
| Readmission fees | Do not carry forward historical 25% / 50% charges without an owner-approved replacement |
| Linux environment | Publish dedicated native Linux requirements; specify tested Ubuntu LTS release and minimum hardware before enforcing |
| Fees | Use the current program page / enrollment offer as the live price reference; verify fees, taxes and payment details at enrollment |
| Refunds | Reconcile website Terms, Refund Policy, enrollment offer and applicable law |
| Mentor support | Define scope, duration, hours and exclusions; avoid blanket 24/7 trainee availability |
| Communication | Publish official channels and reasonable response expectations |
| Remote access | Require informed authorization, task limitation and secure handling |
| Privacy | State actual collection, access, retention and deletion practices; never request public posting of IDs, credentials or client secrets |
| Reviews | Make testimonials/reviews voluntary and independent of completion |
| Post-training support | Verify the current membership offer, fee and inclusions before repeating it in Wiki |
| Contact details | Use the current official support email consistently; check Terms, FAQ, footer, structured data and Wiki |

## Required owner confirmations before publication

- Confirm the current Linux course's 90-session / six-month / 180-hour structure and $599 starting price remain active.
- Confirm whether all other course catalogue prices and durations are still current.
- Confirm current training payment terms (full upfront payment or another method) from the actual enrollment process.
- Approve new attendance, leave, pause, extension and re-enrollment terms.
- Confirm whether any post-training membership remains available and its current price/scope.
- Confirm support hours and response targets.
- Approve the exact supported Ubuntu LTS release and hardware baseline.
- Confirm whether a dedicated physical machine is required or whether native Linux on the trainee's existing computer is acceptable.
- Verify refund eligibility, deadlines, deductions and processing times.
- Confirm actual privacy practices, identity-verification needs and retention periods.
- Confirm complaint contact and response timeframe.

## Website and repository alignment checklist

Search and inspect the full website and relevant repositories for:

- 24 hours, always online, continuous communication.
- VM required, VirtualBox, VMware, WSL, dual boot, Windows.
- 25%, 50%, old readmission charges and old payment instructions.
- office@schooloffreelancing.com and other outdated contact addresses.

Inspect context rather than relying on text search alone. Check visible copy, FAQs, metadata, JSON-LD, downloadable documents, old landing pages, redirects, and social/promotional content.

## Publication acceptance checklist

- [ ] Owner approves replacement agreement and commercial terms.
- [ ] No completion condition depends on earning money.
- [ ] Website, Wiki, FAQs, schema and promotional content agree.
- [ ] Dedicated native Linux requirement is consistent across training pages.
- [ ] Exact supported Ubuntu release is tested and published.
- [ ] Attendance, leave and re-enrollment rules are complete.
- [ ] Current prices and payment details are verified.
- [ ] Refund and cancellation terms are approved and legally reviewed.
- [ ] Privacy and remote-access procedures reflect actual operations.
- [ ] Mentor and post-training support scope is accurate.
- [ ] Contact details are consistent.
- [ ] Superseded Wiki pages are archived or redirected with clear notices.
- [ ] Links and navigation are tested.

## Sources reviewed

- Homepage: https://schooloffreelancing.com/
- Training catalogue: https://schooloffreelancing.com/freelancing-training
- Linux course: https://schooloffreelancing.com/freelancing-training/linux-freelancing-training
- Training Rules: https://schooloffreelancing.com/legal/training-rules/
- Terms and Conditions: https://schooloffreelancing.com/legal/terms-and-conditions
- FAQ: https://schooloffreelancing.com/resource-center/faqs

## Audit limitation

