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

The local checkout has no `8cqd` directory, and the Worker source, MCP module,
Wrangler config, `.assetsignore`, `_redirects`, and `_headers` contain no
reference to it. Production observations supplied for this review say that
`/8cqd/` and `/8cqd/a` return 200 and that requests arrive on both the site and
`g-1lns69yxg5.fps.goog`. This establishes that the production asset exists and
is used cross-host, but does not establish its owner or purpose. It cannot be
classified as an unused leftover from this checkout. Do not block or ignore it
without identifying the production asset and integration owner.

`/8cqd/*` is not in `run_worker_first`; requests are served by the asset store
without invoking this Worker. Consequently its reported 504s cannot be
attributed to Worker execution on this path. `html_handling =
"drop-trailing-slash"` can normalize `/8cqd/` to `/8cqd`; the available
evidence does not show whether the external integration depends on the slash
form, so confirm that with its owner before changing normalization behavior.
