# Website–Wiki Consistency Register

**Review date:** 7 December 2026  
**Website:** https://schooloffreelancing.com/  
**Wiki draft branch:** wiki-restructure-draft  
**Purpose:** Record public website facts and policy conflicts so the Wiki does not publish contradictory information.

## Authority and precedence

- The live website is the reference for currently advertised program names, descriptions, session counts, duration, displayed starting prices, client-support scope and delivery estimates. Prices and availability are dynamic; the Wiki links to the live catalogues rather than copying every commercial value.
- The owner's explicit policy decisions govern the replacement policy draft: no income guarantee and dedicated native Linux as the primary workstation for Linux system administration training.
- The owner reports that GMI was fully removed from the production website on 7 December 2026 using Codex and the updated site was deployed to production on Cloudflare. Search-engine snapshots returned during this review still contain pre-deployment GMI text, so those snippets are treated as stale historical cache results, not as current policy. Do not repeat GMI wording in the Wiki.
- Where commercial or operational details are unclear, mark them for confirmation instead of inventing a replacement.

## Public pages reviewed

| Page | URL | Public information observed | Wiki handling |
|---|---|---|---|
| Homepage | https://schooloffreelancing.com/ | Promotes training and technical support; previous audit snapshot showed GMI claims on selected program cards | Owner reports GMI removed from production; re-crawl to verify deployment and check for residual references |
| Training catalogue | https://schooloffreelancing.com/freelancing-training | Lists 21 programs across Linux, AI, infrastructure, development, VoIP, SMS and communications; includes session counts, hours, durations and starting prices. Search snapshots may be stale after the owner's GMI-removal deployment. | Use Training-Programs.md as a categorized index and link to the live catalogue for current commercial details. Exclude GMI and income-guarantee wording. |
| Linux training | https://schooloffreelancing.com/freelancing-training/linux-freelancing-training | Previous crawl showed 90 sessions, six months, $599 and 180 training hours; owner policy now requires dedicated native Linux workstation | Wiki summarizes 90 sessions / 180 hours / six months as catalogue-advertised information; link to live page and confirm current price. Native Linux requirement is governed by owner decision and Linux Workstation Requirements. |
| Training Rules | https://schooloffreelancing.com/legal/training-rules/ | Search snapshot contains legacy attendance, re-admission, income and post-training support terms | Treat search snapshot as historical until rechecked against the latest production page; replace outdated policies in Wiki and flag site/legal alignment for owner review |
| Terms and Conditions | https://schooloffreelancing.com/legal/terms-and-conditions | States no guaranteed employment/income/client outcomes; includes office@ contact address | Retain no-guarantee principle; confirm and align current contact address |
| FAQ | https://schooloffreelancing.com/resource-center/faqs | Previous crawl snapshot contained GMI language and full-upfront-payment wording | Owner reports GMI removal deployed; crawler snippets may be stale. Recheck the live FAQ and confirm payment terms against current enrollment checkout |

## Website offering structure

### Training

The training catalogue lists programs in Linux and system administration, AI and agent technologies, development and infrastructure platforms, and VoIP/SMS/communications. Programs are presented as live, instructor-led and hands-on, with no pre-recorded training videos. See [Training Programs](Training-Programs.md).

### Client support

The client-support catalogue lists paid remote technical services across cloud/Linux infrastructure, AI agent deployment, developer platforms and containers, VoIP/telephony, and SMS/messaging. Each service has its own scope, investment and delivery estimate. See [Client Support Services](Client-Support-Services.md).

## Confirmed facts suitable for cautious reuse

- School Of Freelancing presents itself as a provider of technical training and technical support.
- Its public training offer includes Linux and AI-related programs and other technical specialties.
- The Linux course page currently advertises live instructor-led training with 90 sessions over six months and 180 training hours, with a displayed starting price of $599.
- The catalogue is a dynamic listing and should be linked rather than copied wholesale into static Wiki pages.
- The Terms and Conditions already state that specific employment, freelance income and client outcomes are not guaranteed. This is consistent with the owner's decision to remove GMI promises.

## Historical conflicts and remaining verification

| Priority | Conflict | Required correction |
|---|---|---|
| Resolved per owner report | GMI claims previously observed on homepage, course pages and FAQ | Owner confirms removal from production on 7 Dec 2026; independently re-crawl and verify no residual references |
| High | Training Rules first-income completion condition | Replace with educational completion criteria |
| High | Training Rules 25% / 50% readmission terms | Replace after owner confirms new attendance and re-enrollment policy |
| High | Linux workstation rules are not explicit enough for the newly agreed dedicated native Linux requirement | Publish exact OS/workstation prerequisites and update relevant site copy |
| Medium | 24/7 communication expectation and post-training support offer | Confirm real support hours, duration, current fee and inclusions |
| Medium | FAQ full-upfront payment statement | Verify against active checkout and program-specific enrollment terms |
| Medium | office@ email in Terms | Confirm current support email and update contact details consistently |

## Details that must not be guessed

- Refund percentage, eligibility, deadlines or processing time.
- Leave allowance, pause length, extension and readmission fee.
- Whether payment is always full upfront across every program.
- Current post-training membership price and scope.
- Mentor response time or 24/7 availability.
- Exact Ubuntu LTS release, minimum hardware and any exception process.
- Whether every listed course is currently accepting enrollment.

## Final consistency check before publishing

- [x] Owner reports GMI removed from production website and deployed through Cloudflare on 7 Dec 2026.
- [ ] Independently verify no residual GMI wording in visible copy, FAQ, metadata, structured data, cached pages, downloadable materials and promotional pages.
- [ ] No Wiki page promises income, employment, client acquisition or project awards.
- [ ] Linux course page and Wiki agree on session count, duration and training hours.
- [ ] Training Programs index includes all currently listed training offers.
- [ ] Client Support Services index includes all currently listed service offers.
- [ ] Price references link to the current live offer or are reconfirmed at publication.
- [ ] Dedicated native Linux requirements are explicit and consistent.
- [ ] Training Rules, Terms, FAQ, Refund Policy and Wiki use consistent attendance, payment, support and refund terms.
- [ ] Current contact details are consistent.
- [ ] All source pages are rechecked immediately before release.

*This register is a dated public-page snapshot. The owner reports the GMI removal has been deployed to production; that deployment has not yet been independently verified across every URL, cache and metadata surface. Revalidate the live website before publication.*
