<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

# Traffic hygiene

## 204 responses

HTTP 204 No Content is a successful empty response, not an error. These
asset-store and edge responses do not invoke Worker code and consume no Worker
CPU. The Worker has no explicit 204 response path.

In the supplied seven-day production window there were 30,917 204 responses
(36.5% of 84,659 requests). Of these, 29,348 (95%) had an empty User-Agent.
The known breakdown is:

- **Legitimate Web Analytics beacon:** `/cdn-cgi/rum` accounts for 1,482. It
  normally returns 204. Disable Cloudflare Web Analytics in the dashboard
  under Analytics → Web Analytics if desired; this is not controlled by code.
- **Asset-store generated:** the remaining known empty-UA responses include
  static assets and HTML pages. Their precise total is not supplied.
- **Unexplained:** the data provided does not classify every remaining
  response. Do not infer an unexplained count from aggregate percentages.

No post-deploy analytics are available, so no reduction is claimed.

## Proposed WAF review rule

For review only; this rule has not been created or enabled:

```text
(http.user_agent eq "" and starts_with(http.request.uri.path, "/assets/"))
```

Use Log action for one week to inspect matches, then consider Block after
review. This is a dashboard WAF change and is outside this code patch.

## `/8cqd/` investigation

The `/8cqd` measurement path is reserved for Cloudflare's built-in Google Tag
Gateway for tag `G-1LNS69YXG5`. Wrangler excludes `/8cqd` and `/8cqd/*` from
`run_worker_first`, and Worker URL normalization, HTML caching, and Markdown
conversion also skip this path. The dashboard integration handles these
requests natively at the edge.
