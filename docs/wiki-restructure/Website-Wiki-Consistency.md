# Website–Wiki Consistency Register

**Review date:** 7 December 2026  
**Repository reviewed:** SchoolOfFreelancing/School-Of-Freelancing, `master`  
**Website canonical:** https://schooloffreelancing.com/

## Authority and precedence

1. The live website is the source of truth for current program and service names, commercial details, page availability and published navigation.
2. The owner's explicit policy decisions govern Wiki policy content: remove first-income and guaranteed-income promises; do not guarantee employment, clients, projects, marketplace wins or earnings; require a dedicated native Linux installation on the trainee's physical computer for Linux system administration training.
3. The owner reports that GMI was removed from production on 7 December 2026 and deployed through Cloudflare. Old search-engine snippets are treated as stale and must not be copied into Wiki content.
4. The website navigation and catalogue inventory in this audit were checked against the repository's homepage and page HTML plus its sitemap. This verifies the repository's current site snapshot; it is not a direct live-browser confirmation of every production URL.
5. Current commercial terms must be confirmed from the live page and written offer. Wiki catalogue details are reference summaries and may become stale.

## Main website navigation

The homepage source `index.html` contains the following primary navigation links:

| Order | Label | Destination |
|---:|---|---|
| 1 | Home (logo) | https://schooloffreelancing.com/ |
| 2 | Freelancing Training | https://schooloffreelancing.com/freelancing-training |
| 3 | Client Support | https://schooloffreelancing.com/client-support |
| 4 | Testimonials | https://schooloffreelancing.com/resource-center/testimonials |
| 5 | About Us | https://schooloffreelancing.com/about-us |
| 6 | Contact Us | https://schooloffreelancing.com/contact-us |

**Important:** the inspected primary navigation has no dropdown submenu markup. The catalogue detail pages and footer link groups are separate navigation surfaces. See [Website Navigation](Website-Navigation.md) for every label and URL.

## Footer navigation

The homepage footer contains three groups:

- **Freelancing Training:** Hermes Agent Training, FusionPBX VoIP Training, Telnyx SMS API Training, OpenAI Developer Training, Claude Developer Training, Twilio Developer Training and View All Training.
- **Client Support:** Telnyx SIP Trunking, Odysseus AI Support, Linux Server Support, Ubuntu Linux Support, Voice AI Agent Setup, GOautodial VoIP Support and View All Support.
- **Legal & Resources:** FAQs, Locations, Refund Policy, Privacy Policy, Resource Center, Terms & Conditions and Credential Verification.

## Catalogue coverage validation

| Website section | Detail pages in source catalogue / sitemap | Wiki document | Status |
|---|---:|---|---|
| Freelancing Training | 21 | [Training Programs](Training-Programs.md) | Complete; each row links to its website detail page |
| Client Support | 24 | [Client Support Services](Client-Support-Services.md) | Complete after adding Custom Software Development Support; each service links to its detail page |

The homepage itself features only a subset of each catalogue. Do not mistake featured homepage cards or footer highlights for the full catalogue.

## Other website navigation surfaces

The Resource Center contains FAQs, Testimonials, Intro Video, Case Studies and five guides (Linux Deployment, Docker Containerization, VoIP Setup, AI Chatbot and Automation).

The footer Legal & Resources group links to FAQs, Locations, Refund Policy, Privacy Policy, Resource Center, Terms & Conditions and Credential Verification. The sitemap also includes a Legal index and Training Rules page.

The Locations directory is linked from the footer. The sitemap contains regional landing pages for AT, AU, BD, BE, CA, CH, DE, DK, FI, GB, IE, IL, IS, LI, LU, NL, NO, SE, SG and US. These regional pages are not separate primary-menu items.

## Repository source findings

- Homepage `index.html` shows the same six primary destinations listed above (Home logo plus five menu links).
- `freelancing-training/index.html` contains all 21 course cards and their detail URLs.
- `client-support/index.html` contains all 24 service cards and their detail URLs, including **Custom Software Development Support** at `/client-support/software-development`. The Wiki service index previously omitted this 24th service; it has now been added.
- `resource-center/index.html` exposes the Resource Center child pages listed in Website-Navigation.md.
- `sitemap.xml` contains 87 URLs in the repository snapshot, including all 21 training details, all 24 support details, Resource Center pages, legal pages and location pages.
- The repository snapshot `freelancing-training/linux-freelancing-training/index.html` still contains a GMI-related reference, even though the owner reports that production GMI was removed. This is a source-repository/deployment consistency item to reconcile before a future deployment; it is not evidence that the current live production page still displays the wording. The Wiki excludes the claim.

## Wiki content and policy alignment

- [Training Programs](Training-Programs.md) lists all 21 programs and links each one to its exact detail URL.
- [Client Support Services](Client-Support-Services.md) lists all 24 services and links each one to its exact detail URL.
- [Training Agreement and Student Policies](Training-Agreement-and-Policies.md) is a replacement draft and must not be treated as effective legal terms until owner approval and publication.
- [Linux Workstation Requirements](Linux-Workstation-Requirements.md) states the dedicated native Linux installation requirement.
- [Home](Home.md) links to the Website Navigation page and no longer contains a broken relative FAQ link.
- The support contact used in Wiki content is support@schooloffreelancing.com.

## Details that must not be guessed

- Program prices, dates, cohort schedules, availability, discounts or installment terms.
- Service prices, scope changes, SLA commitments, response windows or delivery guarantees.
- Hardware minimums, supported Linux releases or exception approvals not published by the school.
- Refund amounts, readmission charges, attendance penalties or post-training membership terms without explicit current approval.
- Any promise of first income, guaranteed minimum income, employment, clients, projects or earnings.

## Final consistency checklist

- [x] Primary website menu labels and URLs documented.
- [x] Footer navigation groups and their links documented.
- [x] All 21 training catalogue entries represented and individually linked.
- [x] All 24 client-support services represented and individually linked.
- [x] Custom Software Development Support added to the Wiki index.
- [x] Resource Center, legal and location navigation recorded.
- [x] Broken Home FAQ relative link replaced with the official website URL.
- [x] No income guarantee language added to the Wiki.
- [x] Dedicated native Linux workstation requirement retained.
- [ ] Publish approved repository Markdown to the separate GitHub Wiki and verify its actual sidebar/pages.
- [ ] Reconcile the stale GMI reference in the repository's Linux course HTML with the production deployment source before future releases.
- [ ] Recheck live prices, availability, program schedules and support delivery estimates immediately before publication.

**Official website:** https://schooloffreelancing.com/  
**Support email:** support@schooloffreelancing.com

*This register is a repository-snapshot audit dated 7 December 2026. The GitHub Wiki is a separate repository; changes to these files do not automatically publish Wiki pages.*
