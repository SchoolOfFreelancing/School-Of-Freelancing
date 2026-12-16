<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

# Phase 4 Owner-Decision Worksheet

Owner confirmation “GO Green” was received, followed by approval to remove the range from the About FAQ and direct readers to the catalog. Decisions and implementation status are recorded below.

| ID | Decision area | Evidence observed | Approved disposition / implications | Affected files / representations |
|---|---|---|---|---|
| OD-1 | Confirm whether Custom Software Development is included in the 24 fixed-price support offers described by the About FAQ. | The support catalog displays 24 services and includes Custom Software Development at $1,599. | **Resolved:** included in the 24-service catalog; About FAQ directs readers to the catalog for current scope/pricing. | `about-us/index.html`, `about-us/index.md`; catalog/detail evidence: `project-support/index.html`, `project-support/index.md`, `project-support/software-development/index.html`, `project-support/software-development/index.md`. |
| OD-2 | Approve the price treatment on the About FAQ. | Catalog includes offers at $166 and $1,599; prior About copy said $166–$599. | **Resolved:** remove the range from About and link to the Project Support catalog for current services, scope, and pricing. Implemented in both About representations. | `about-us/index.html`, `about-us/index.md`. |
| OD-3 | Decide whether location-page FAQs should give a starting price or full price range. | Five location page pairs say 24 packages “starting at $166”; this is minimum-price wording and does not claim a maximum. | **No change needed for this inconsistency:** retain starting-price wording; defer broader location copy review. | `locations/en-au/index.html`, `locations/en-au/index.md`; `locations/en-bd/index.html`, `locations/en-bd/index.md`; `locations/en-be/index.html`, `locations/en-be/index.md`; `locations/en-ca/index.html`, `locations/en-ca/index.md`; `locations/en-ch/index.html`, `locations/en-ch/index.md`. |
| OD-4 | Whether Resource Center's service count needs correction. | Repository source says 24; prior Phase 4 observation of 23 was incorrect. | **Resolved as no change:** Resource Center HTML and Markdown already say 24. | `resource-center/index.html`, `resource-center/index.md`. |
| OD-5 | Confirm whether the changelog's 23-service note is historical and should remain unchanged; check other current-state directories for stale counts. | `README.md` says the current support catalog has 24 services; `CHANGELOG.md` describes a directory generation with 23 services. | README currently agrees with the catalog. The changelog may be historical and should not be silently rewritten as current truth. | `README.md`; `CHANGELOG.md`; related internal directory docs only if they claim current counts. |

## Decision record

| ID | Owner response | Date | Approved wording / scope | Follow-up |
|---|---|---|---|---|
| OD-1 | Approved | 2026-12-14 | Custom Software Development is included in the 24-service catalog. | About FAQ now directs to catalog. |
| OD-2 | Approved | 2026-12-14 | Remove the About FAQ price range and direct readers to the catalog for current scope/pricing. | Completed in HTML and Markdown. |
| OD-3 | Acknowledged; no change | 2026-12-14 | Existing “starting at $166” language does not state a maximum. | Location changes deferred. |
| OD-4 | Resolved; no change | 2026-12-14 | Resource Center already states 24 services in source files. | Corrected Phase 4 record; no page change. |
| OD-5 | Approved; historical | 2026-12-14 | Preserve the 23-service changelog entry as historical. | No change. |

## Decision gate

The approved About FAQ change is complete. Other public copy was not changed without a specific need; GSC/Bing data and AI visibility results remain unavailable pending actual exports and benchmark observations.
