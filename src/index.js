// Copyright (C) 2015-2026 SOF (School Of Freelancing)
// SPDX-License-Identifier: GPL-3.0-or-later
const SITE_HOST = "schooloffreelancing.com";

/*
 * ==========================================================================
 * Legacy redirects (old URL -> current URL, all 301)
 * ==========================================================================
 * Targets use the no-trailing-slash form, which is how the site is served.
 * Before redirecting, the Worker checks that the target exists. If a target
 * is missing, the redirect is skipped and the normal 404 is served instead,
 * so a wrong slug can never send visitors to a broken page.
 */
const SERVICE_MAP = {
  // confirmed from site footers and homepage
  "linux-server-services": "linux-server-support",
  "ubuntu-linux-services": "ubuntu-linux-support",
  "odysseus-ai-services": "odysseus-ai-setup",
  "goautodial-voip-services": "goautodial-voip-setup",
  "telnyx-sip-trunking-services": "telnyx-voip-setup",
  "hummingbot-installation-services": "hummingbot-installation-support",
  "digitalocean-cloud-services": "digitalocean-cloud-support",
  // inferred from GitHub repo names (skipped automatically if target is missing)
  "centos-linux-services": "centos-linux-support",
  "claude-ai-platform-services": "claude-platform-support",
  "fusionpbx-voip-services": "fusionpbx-voip-setup",
  "github-services": "github-installation-support",
  "gitlab-services": "gitlab-installation-support",
  "jasmin-sms-gateway-services": "jasmin-sms-gateway-setup",
  "local-ai-services": "localai-setup-support",
  "openai-platform-services": "openai-platform-support",
  "openclaw-ai-services": "openclaw-setup-support",
  "telnyx-sms-api-services": "telnyx-sms-setup",
  "twilio-sip-trunking-services": "twilio-voip-setup",
  "twilio-sms-api-services": "twilio-sms-setup",
  "vapi-platform-services": "voice-ai-agent-setup",
  "zeroclaw-ai-services": "zeroclaw-setup-support",
};

const LOCATION_MAP = {
  australia: "en-au",
  austria: "en-at",
  bangladesh: "en-bd",
  belgium: "en-be",
  denmark: "en-dk",
  germany: "en-de",
  iceland: "en-is",
  israel: "en-il",
  liechtenstein: "en-li",
  norway: "en-no",
  singapore: "en-sg",
  sweden: "en-se",
  us: "en-us",
};

const OLD_PAGES = {
  "/training.html": "/freelancing-training",
  "/linux.html": "/freelancing-training/linux-freelancing-training",
  "/contact.html": "/contact-us",
  "/support.html": "/client-support",
  "/testimonials.html": "/resource-center/testimonials",
  "/mentor.html": "/about-us",
  "/sitemap.html": "/",
  "/linux-ai-services": "/client-support",
};

/*
 * Moved from .htaccess ("GSC-FIX" block).
 * The guides were moved directly under /resource-center (e.g. /resource-center/ai-chatbot).
 * Redirect legacy /resource-center/guides/* URLs to their new canonical destinations.
 */
const LEGACY_REDIRECTS = {
  "/resource-center/guides": "/resource-center",
  "/resource-center/guides/ai-chatbot": "/resource-center/ai-chatbot",
  "/resource-center/guides/automation": "/resource-center/automation",
  "/resource-center/guides/docker-containerize": "/resource-center/docker-containerize",
  "/resource-center/guides/linux-deployment": "/resource-center/linux-deployment",
  "/resource-center/guides/voip-setup": "/resource-center/voip-setup",
};

function legacyTarget(url) {
  const path = url.pathname.replace(/\/+$/, "") || "/";
  let target = Object.prototype.hasOwnProperty.call(OLD_PAGES, path)
    ? OLD_PAGES[path]
    : null;
  if (!target) {
    let m = path.match(/^\/(?:client-support|linux-ai-services)\/([^/]+)$/);
    if (m && Object.prototype.hasOwnProperty.call(SERVICE_MAP, m[1])) {
      target = "/client-support/" + SERVICE_MAP[m[1]];
    }
    if (!target) {
      m = path.match(/^\/locations\/([^/]+)$/);
      if (m && Object.prototype.hasOwnProperty.call(LOCATION_MAP, m[1])) {
        target = "/locations/" + LOCATION_MAP[m[1]];
      }
    }
  }
  return target || null;
}

async function targetExists(url, target, env) {
  try {
    const res = await env.ASSETS.fetch(
      new Request(new URL(target, url.origin).href, { method: "GET" })
    );
    return res.status >= 200 && res.status < 400;
  } catch (err) {
    return false;
  }
}

async function legacyRedirect(url, env) {
  const target = legacyTarget(url);
  if (!target) {
    return null;
  }
  if (!(await targetExists(url, target, env))) {
    return null;
  }
  return new Response(null, {
    status: 301,
    headers: {
      Location: url.origin + target + url.search,
      "Cache-Control": "public, max-age=3600",
    },
  });
}

/*
 * ==========================================================================
 * Markdown content negotiation
 * ==========================================================================
 */
function wantsMarkdown(request) {
  const accept = request.headers.get("Accept") || "";
  return accept.split(",").some((item) => {
    const parts = item.trim().split(";");
    const mediaType = (parts.shift() || "").trim().toLowerCase();
    if (mediaType !== "text/markdown") {
      return false;
    }
    const qParameter = parts.find((part) => {
      return part.trim().toLowerCase().startsWith("q=");
    });
    if (!qParameter) {
      return true;
    }
    const q = Number(
      qParameter.substring(qParameter.indexOf("=") + 1).trim()
    );
    return Number.isFinite(q) && q > 0;
  });
}

function shouldConvert(url) {
  if (url.hostname !== SITE_HOST) {
    return false;
  }
  if (
    url.pathname === "/amp" ||
    url.pathname.endsWith("/amp") ||
    url.pathname.includes("/amp/")
  ) {
    return false;
  }
  // Exclude both exact base paths and all their descendants.
  const excludedPaths = ["/.well-known", "/api", "/assets", "/cdn-cgi"];
  if (
    excludedPaths.some(
      (path) => url.pathname === path || url.pathname.startsWith(path + "/")
    )
  ) {
    return false;
  }
  const extensionMatch = url.pathname.match(/\.([a-z0-9]+)$/i);
  if (!extensionMatch) {
    return true;
  }
  const extension = extensionMatch[1].toLowerCase();
  const excludedExtensions = new Set([
    "css", "js", "json", "xml", "txt", "md",
    "jpg", "jpeg", "png", "gif", "webp", "svg", "ico", "bmp", "avif",
    "pdf", "zip", "gz", "tar",
    "mp3", "wav", "mp4", "webm", "mov", "avi", "m4v",
    "woff", "woff2", "ttf", "otf", "eot",
  ]);
  return !excludedExtensions.has(extension);
}

/*
 * ==========================================================================
 * Helpers
 * ==========================================================================
 */
function absoluteURL(value, baseURL) {
  if (!value) {
    return "";
  }
  try {
    return new URL(value, baseURL).href;
  } catch {
    return value;
  }
}

function decodeHTMLEntities(value) {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#x2F;/gi, "/");
}

function normalizeText(value) {
  return decodeHTMLEntities(
    value
      .replace(/\r\n/g, "\n")
      .replace(/\r/g, "\n")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+/g, " ")
  );
}

/*
 * ==========================================================================
 * Markdown body cleanup
 * ==========================================================================
 */
function normalizeMarkdown(value) {
  return (
    value
      .replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&")
      .replace(/&lt;/gi, "<")
      .replace(/&gt;/gi, ">")
      .replace(/&quot;/gi, '"')
      .replace(/&#39;/gi, "'")
      .replace(/&#x27;/gi, "'")
      .replace(/&#x2F;/gi, "/")
      .replace(/^\s*<!doctype\s+html>\s*/i, "")
      .replace(/^[ \t]*#{1,6}[ \t]*$/gm, "")
      .replace(/^[ \t]+$/gm, "")
      // Separate Markdown images from immediately following headings.
      .replace(/(!\[[^\]]*\]\([^\)\n]*\))(?=#{1,6}[ \t])/g, "$1\n\n")
      // Collapse runs of three or more blank lines to one blank line.
      .replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, "\n\n")
      .trim() + "\n"
  );
}

/*
 * ==========================================================================
 * Markdown converter
 * ==========================================================================
 */
class MarkdownConverter {
  constructor(baseURL) {
    this.baseURL = baseURL;
  }

  element(element) {
    const tag = element.tagName.toLowerCase();

    if (
      [
        "head", "script", "style", "noscript", "template", "svg",
        "canvas", "iframe", "form", "footer", "aside",
      ].includes(tag)
    ) {
      element.remove();
      return;
    }

    if (
      [
        "html", "body", "main", "article", "section", "div",
        "figure", "figcaption", "span", "nav",
      ].includes(tag)
    ) {
      element.removeAndKeepContent();
      return;
    }

    if (/^h[1-6]$/.test(tag)) {
      const level = Number(tag.substring(1));
      element.prepend(`${"#".repeat(level)} `, { html: false });
      element.onEndTag((endTag) => {
        endTag.before("\n\n", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "p") {
      element.onEndTag((endTag) => {
        endTag.before("\n\n", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "br") {
      element.replace("\n", { html: false });
      return;
    }

    if (tag === "hr") {
      element.replace("\n\n---\n\n", { html: false });
      return;
    }

    if (tag === "strong" || tag === "b") {
      element.prepend("**", { html: false });
      element.onEndTag((endTag) => {
        endTag.before("**", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "em" || tag === "i") {
      element.prepend("*", { html: false });
      element.onEndTag((endTag) => {
        endTag.before("*", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "code") {
      element.prepend("`", { html: false });
      element.onEndTag((endTag) => {
        endTag.before("`", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "pre") {
      element.prepend("\n\n```\n", { html: false });
      element.onEndTag((endTag) => {
        endTag.before("\n```\n\n", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "blockquote") {
      element.prepend("\n\n> ", { html: false });
      element.onEndTag((endTag) => {
        endTag.before("\n\n", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "ul" || tag === "ol") {
      element.prepend("\n", { html: false });
      element.onEndTag((endTag) => {
        endTag.before("\n", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "li") {
      element.prepend("- ", { html: false });
      element.onEndTag((endTag) => {
        endTag.before("\n", { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "a") {
      const href = element.getAttribute("href");
      if (!href) {
        element.removeAndKeepContent();
        return;
      }
      const absolute = absoluteURL(href, this.baseURL);
      element.prepend("[", { html: false });
      element.onEndTag((endTag) => {
        endTag.before(`](${absolute})`, { html: false });
      });
      element.removeAndKeepContent();
      return;
    }

    if (tag === "img") {
      const src = element.getAttribute("src");
      const alt = element.getAttribute("alt") || "";
      if (!src) {
        element.remove();
        return;
      }
      const absolute = absoluteURL(src, this.baseURL);
      element.replace(`![${decodeHTMLEntities(alt)}](${absolute})`, {
        html: false,
      });
      return;
    }

    if (
      ["table", "thead", "tbody", "tfoot", "tr", "th", "td"].includes(tag)
    ) {
      if (tag === "tr") {
        element.onEndTag((endTag) => {
          endTag.before("\n", { html: false });
        });
      }
      element.removeAndKeepContent();
      return;
    }

    element.removeAndKeepContent();
  }

  text(text) {
    if (text.removed) {
      return;
    }
    const value = normalizeText(text.text);
    if (!value) {
      return;
    }
    text.replace(value, { html: false });
  }
}

/*
 * ==========================================================================
 * Markdown response headers
 * ==========================================================================
 */
function updateHeaders(originHeaders) {
  const headers = new Headers(originHeaders);
  headers.set("Content-Type", "text/markdown; charset=utf-8");
  /*
   * Static site: markdown content only changes on deployment.
   * Browser revalidates after 5 min, edge caches for 24 hours.
   */
  headers.set("Cache-Control", "public, max-age=300, s-maxage=86400");
  const vary = headers.get("Vary");
  if (vary) {
    const values = vary
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean);
    if (!values.some((value) => value.toLowerCase() === "accept")) {
      values.push("Accept");
    }
    headers.set("Vary", values.join(", "));
  } else {
    headers.set("Vary", "Accept");
  }
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.delete("ETag");
  headers.delete("Last-Modified");
  headers.set("X-Markdown-Content-Negotiation", "text/markdown");
  headers.set("X-Markdown-Source", "Cloudflare-Worker");
  headers.set(
    "Link",
    '</llms.txt>; rel="llms-txt", </.well-known/ai.txt>; rel="ai.txt", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp.json>; rel="mcp", </.well-known/ard.json>; rel="ard"'
  );
  headers.set(
    "Content-Signal",
    "search=yes, ai-input=yes, ai-train=yes"
  );
  return headers;
}

/*
 * ==========================================================================
 * Asset resilience: cache + stale fallback
 * ==========================================================================
 */

/* Edge cache TTL for successful responses (24 hours). */
const CACHE_TTL_SECONDS = 86400;

/*
 * Shorter TTL for 404 responses (5 minutes). Prevents repeated ASSETS.fetch
 * calls for scanner probes while still allowing new pages to be discovered.
 */
const CACHE_404_TTL_SECONDS = 300;

/* Static asset extensions that benefit from long browser caching. */
const STATIC_ASSET_PATTERN =
  /\.(css|js|mjs|woff2?|ttf|eot|otf|svg|png|jpe?g|gif|ico|webmanifest|webp|avif|map)$/i;

/*
 * Set client-facing Cache-Control headers so browsers and shared caches can
 * cache responses. The original static files may carry
 * "no-cache, no-store, must-revalidate", which would force every page load
 * through the Worker.
 */
function setClientCacheHeaders(response, url) {
  const status = response.status;

  /* Don't touch 5xx errors or responses with Set-Cookie. */
  if (status >= 500) {
    return response;
  }
  if (response.headers.get("Set-Cookie")) {
    return response;
  }

  const headers = new Headers(response.headers);

  /* AI Visibility and Discovery headers for non-static assets */
  if (!STATIC_ASSET_PATTERN.test(url.pathname)) {
    headers.set(
      "Link",
      '</llms.txt>; rel="llms-txt", </.well-known/ai.txt>; rel="ai.txt", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp.json>; rel="mcp", </.well-known/ard.json>; rel="ard"'
    );
    headers.set(
      "Content-Signal",
      "search=yes, ai-input=yes, ai-train=yes"
    );
  }

  /* Universal CORS for discovery, schema, and API endpoints */
  if (
    url.pathname.startsWith("/.well-known/") ||
    url.pathname === "/llms.txt" ||
    url.pathname === "/llms-full.txt" ||
    url.pathname === "/ai.txt" ||
    url.pathname === "/agents.json" ||
    url.pathname === "/openapi.json" ||
    url.pathname.startsWith("/schemas/")
  ) {
    headers.set("Access-Control-Allow-Origin", "*");
  }

  if (status === 404) {
    /* 404s: cache for 1 minute so scanner bursts don't hammer ASSETS. */
    headers.set("Cache-Control", "public, max-age=60");
    /* A site-wide _headers rule allows indexing; override it for all 404s. */
    headers.set("X-Robots-Tag", "noindex, nofollow");
  } else if (status >= 200 && status < 300) {
    if (STATIC_ASSET_PATTERN.test(url.pathname)) {
      /* Static assets: 30 days, immutable (needs versioned filenames). */
      headers.set("Cache-Control", "public, max-age=2592000, immutable");
    } else if (url.pathname === "/client-support") {
      /* Revalidate this page so its banner and versioned image URL update promptly. */
      headers.set("Cache-Control", "no-cache, max-age=0, must-revalidate");
    } else {
      /* HTML pages: browser revalidates after 5 min, edge caches 24 hours. */
      headers.set("Cache-Control", "public, max-age=300, s-maxage=86400");
    }
  } else {
    /* 3xx and other statuses: leave the origin headers untouched. */
    return response;
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

async function cachePut(url, response) {
  try {
    /* Only cache 200 and 404. Never cache redirects or other statuses. */
    if (response.status !== 200 && response.status !== 404) {
      return;
    }
    const key = new Request(url, { method: "GET" });
    const cached = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
    /* Shorter TTL for cached 404s so a new deploy is picked up quickly. */
    const ttl =
      response.status === 404 ? CACHE_404_TTL_SECONDS : CACHE_TTL_SECONDS;
    cached.headers.set("Cache-Control", `public, max-age=${ttl}`);
    await caches.default.put(key, cached);
  } catch (err) {
    /* Cache write failures must never break the request. */
  }
}

async function cacheGet(url) {
  try {
    const key = new Request(url, { method: "GET" });
    return await caches.default.match(key);
  } catch (err) {
    return null;
  }
}

function staleFromCache(cached, forHead) {
  const headers = new Headers(cached.headers);
  headers.set("Warning", '110 - "Response is stale"');
  headers.set("X-Origin-Fallback", "stale-cache");
  return new Response(forHead ? null : cached.body, {
    status: cached.status,
    statusText: cached.statusText,
    headers,
  });
}

/*
 * Fetch with resilience:
 * - Successful responses get proper Cache-Control headers.
 * - GET responses are cached (24h for 200s, 5 min for 404s).
 * - If ASSETS.fetch throws or returns 5xx, serve the cached copy.
 * - If there is no cache, return a graceful 503.
 */
async function fetchWithFallback(request, ctx, env) {
  const isGet = request.method === "GET";
  const reqUrl = new URL(request.url);
  let assetRequest = request;
  if (reqUrl.pathname === "/.well-known/oauth-protected-resource/mcp") {
    const rewritten = new URL(request.url);
    rewritten.pathname = "/.well-known/oauth-protected-resource.json";
    assetRequest = new Request(rewritten.toString(), request);
  }
  let response;
  try {
    response = await env.ASSETS.fetch(assetRequest);
  } catch (err) {
    response = null;
  }

  if (response && response.status < 500) {
    if (isGet) {
      response = setClientCacheHeaders(response, new URL(request.url));
      const clone = response.clone();
      ctx.waitUntil(cachePut(request.url, clone));
    }
    return response;
  }

  /* Assets fetch failed or returned 5xx: fall back to cache. */
  const cached = await cacheGet(request.url);
  if (cached) {
    return staleFromCache(cached, request.method === "HEAD");
  }

  return new Response("Site temporarily unavailable. Please retry shortly.", {
    status: 503,
    headers: {
      "Retry-After": "60",
      "Cache-Control": "no-store",
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}

/*
 * ==========================================================================
 * Worker
 * ==========================================================================
 * Requires run_worker_first = true in wrangler.toml [assets], otherwise
 * requests matching a static asset never reach this code.
 */
const MTA_STS_POLICY = `version: STSv1
mode: enforce
mx: route1.mx.cloudflare.net
mx: route2.mx.cloudflare.net
mx: route3.mx.cloudflare.net
max_age: 86400
`;

/*
 * Keep crawler discovery documents on direct, predictable asset responses.
 * Explicit content types and GET/HEAD handling avoid content negotiation or
 * HTML fallback behavior confusing crawlers and inspection tools.
 */
const CRAWLER_DOCUMENTS = {
  "/robots.txt": "text/plain; charset=utf-8",
  "/ai.txt": "text/plain; charset=utf-8",
  "/llms.txt": "text/plain; charset=utf-8",
  "/llms-full.txt": "text/plain; charset=utf-8",
  "/sitemap.xml": "application/xml; charset=utf-8",
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (url.pathname === "/api/ai") {
      const NO_STORE = { "Cache-Control": "no-store" };

      if (request.method !== "POST") {
        return Response.json(
          { error: "Method not allowed" },
          { status: 405, headers: { ...NO_STORE, Allow: "POST" } }
        );
      }

      // Rate limit BEFORE any AI call. Per IP, per route.
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const { success } = await env.AI_RATE_LIMITER.limit({ key: `${ip}:/api/ai` });
      if (!success) {
        return Response.json(
          { error: "Rate limit exceeded. Try again shortly." },
          { status: 429, headers: { ...NO_STORE, "Retry-After": "10" } }
        );
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({ error: "Invalid JSON body" }, { status: 400, headers: NO_STORE });
      }

      if (body === null || typeof body !== "object" || Array.isArray(body)) {
        return Response.json({ error: "Body must be a JSON object" }, { status: 400, headers: NO_STORE });
      }

      const messages = body.messages;
      if (
        !Array.isArray(messages) ||
        messages.length === 0 ||
        !messages.every(
          (m) =>
            m !== null &&
            typeof m === "object" &&
            typeof m.role === "string" &&
            ["system", "user", "assistant"].includes(m.role) &&
            typeof m.content === "string"
        )
      ) {
        return Response.json(
          { error: "messages[] must be a non-empty array of {role, content}" },
          { status: 400, headers: NO_STORE }
        );
      }

      const model = typeof body.model === "string" && body.model
        ? body.model
        : "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

      const maxTokens = Number.isInteger(body.max_tokens)
        ? Math.min(Math.max(body.max_tokens, 1), 2048)
        : 512;

      const input = { messages, max_tokens: maxTokens };

      try {
        if (body.stream === true) {
          const answer = await env.AI.run(model, { ...input, stream: true });
          return new Response(answer, {
            headers: {
              "content-type": "text/event-stream",
              "cache-control": "no-store",
              "x-ratelimit-limit": "10",
              "x-ratelimit-period": "10"
            }
          });
        }
        const answer = await env.AI.run(model, input);
        return Response.json(answer, { headers: NO_STORE });
      } catch (err) {
        // Log detail server-side only; never return it to the caller.
        console.error("Workers AI failure", { model, error: String(err?.message || err) });
        return Response.json({ error: "Upstream model error" }, { status: 502, headers: NO_STORE });
      }
    }

    /**
     * Dedicated handling for mta-sts subdomain:
     * - /robots.txt -> 200 OK text/plain (User-agent: *\nDisallow: /)
     * - /.well-known/mta-sts.txt -> 200 OK text/plain (MTA-STS policy)
     * - all other paths -> 404 Not Found
     */
    if (url.hostname === "mta-sts.schooloffreelancing.com") {
      if (url.pathname === "/robots.txt") {
        return new Response("User-agent: *\nDisallow: /\n", {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
      if (url.pathname === "/.well-known/mta-sts.txt") {
        return new Response(MTA_STS_POLICY, {
          status: 200,
          headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=300",
          },
        });
      }
      return new Response("Not Found\n", {
        status: 404,
        headers: {
          "Content-Type": "text/plain; charset=utf-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (
      (request.method === "GET" || request.method === "HEAD") &&
      Object.prototype.hasOwnProperty.call(CRAWLER_DOCUMENTS, url.pathname)
    ) {
      const response = await env.ASSETS.fetch(
        new Request(request.url, {
          method: request.method,
          headers: request.headers,
        })
      );
      if (!response.ok) {
        return response;
      }
      const headers = new Headers(response.headers);
      headers.set("Content-Type", CRAWLER_DOCUMENTS[url.pathname]);
      headers.set("Access-Control-Allow-Origin", "*");
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Cache-Control", "public, max-age=300, s-maxage=3600");
      return new Response(request.method === "HEAD" ? null : response.body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    }


    const isRead = request.method === "GET" || request.method === "HEAD";

    /*
     * The Pages assets layer normalizes /404.html to /404 (307), then serves
     * that route as a normal 200 page. Keep the branded 404 document available
     * at /404.html while preserving a real 404 status for both paths.
     */
    if (isRead && (url.pathname === "/404" || url.pathname === "/404.html")) {
      const notFoundResponse = await env.ASSETS.fetch(
        new Request(new URL("/404.html", url.origin).href, {
          method: request.method,
          headers: request.headers,
        })
      );
      const headers = new Headers(notFoundResponse.headers);
      headers.set("Cache-Control", "public, max-age=60");
      headers.set("X-Robots-Tag", "noindex, nofollow");
      return new Response(request.method === "HEAD" ? null : notFoundResponse.body, {
        status: 404,
        statusText: "Not Found",
        headers,
      });
    }

    /* Path without trailing slashes ("/" stays "/"). */
    const cleanPath = url.pathname.replace(/\/+$/, "") || "/";

    /*
     * Legacy canonical redirects (was: .htaccess "GSC-FIX" block).
     * Matches with or without a trailing slash so it is always ONE hop.
     */
    if (
      Object.prototype.hasOwnProperty.call(LEGACY_REDIRECTS, cleanPath) &&
      isRead
    ) {
      const target = LEGACY_REDIRECTS[cleanPath];
      // Do not create a redirect to a destination that is missing from ASSETS.
      if (await targetExists(url, target, env)) {
        return new Response(null, {
          status: 301,
          headers: {
            Location: url.origin + target + url.search,
            "Cache-Control": "public, max-age=86400",
          },
        });
      }
    }

    if (isRead) {
      /*
       * Decommissioned AMP routes redirect:
       * /amp or /path/amp (and /amp/ or /path/amp/) -> canonical standard URL as a permanent 301.
       */
      if (cleanPath === "/amp" || cleanPath.endsWith("/amp")) {
        const canonicalTarget = cleanPath === "/amp" ? "/" : cleanPath.slice(0, -4);
        if (await targetExists(url, canonicalTarget, env)) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: url.origin + canonicalTarget + url.search,
              "Cache-Control": "public, max-age=86400",
            },
          });
        }
      }

      /*
       * Directory index URLs: /index.html -> /, /legal/index.html -> /legal
       * (GET/HEAD only). A permanent 301 in ONE hop, so the assets layer's
       * temporary redirect is never reached. Skipped if the target is missing.
       */
      if (url.pathname.endsWith("/index.html")) {
        const indexTarget = url.pathname.replace(/\/index\.html$/, "") || "/";
        if (await targetExists(url, indexTarget, env)) {
          return new Response(null, {
            status: 301,
            headers: {
              Location: url.origin + indexTarget + url.search,
              "Cache-Control": "public, max-age=3600",
            },
          });
        }
      }

      /*
       * Old URLs that were renamed or removed (GET/HEAD only).
       * Skipped automatically if the target page does not exist.
       * Also matches with a trailing slash, so it is ONE hop.
       */
      const legacy = await legacyRedirect(url, env);
      if (legacy) {
        return legacy;
      }

      /*
       * Canonical slash policy: /path/ -> /path as a permanent 301.
       * Runs in the Worker so the assets layer's 307 is never reached.
       */
      if (url.pathname !== "/" && url.pathname.endsWith("/")) {
        return new Response(null, {
          status: 301,
          headers: {
            Location: url.origin + cleanPath + url.search,
            "Cache-Control": "public, max-age=3600",
          },
        });
      }
    }


    /* Only GET and HEAD are handled specially. */
    if (!isRead) {
      return fetchWithFallback(request, ctx, env);
    }

    /* Normal HTML request or excluded resource. */
    if (!wantsMarkdown(request) || !shouldConvert(url)) {
      return fetchWithFallback(request, ctx, env);
    }

    /*
     * Request HTML from assets even though the client requested Markdown.
     */
    const assetHeaders = new Headers(request.headers);
    assetHeaders.set("Accept", "text/html,application/xhtml+xml");
    const assetRequest = new Request(request, { headers: assetHeaders });
    const assetResponse = await fetchWithFallback(assetRequest, ctx, env);

    const contentType = assetResponse.headers.get("Content-Type") || "";

    /* Do not convert non-HTML responses. */
    if (!contentType.toLowerCase().includes("text/html")) {
      return assetResponse;
    }

    /* HEAD has no body to transform. */
    if (request.method === "HEAD") {
      const headers = updateHeaders(assetResponse.headers);
      return new Response(null, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
      });
    }

    /* HTML -> Markdown transformation. Preserve semantic header content so the
     * hero H1 and introductory answer remain available to Markdown clients. */
    const converter = new MarkdownConverter(url.href);
    const transformed = new HTMLRewriter()
      .onDocument({
        comments(comment) {
          comment.remove();
        },
      })
      .on("*", converter)
      .transform(assetResponse);

    /* Read the transformed stream completely. */
    const transformedText = await new Response(transformed.body).text();
    const markdown = normalizeMarkdown(transformedText);
    const headers = updateHeaders(transformed.headers);

    return new Response(markdown, {
      status: transformed.status,
      statusText: transformed.statusText,
      headers,
    });
  },
};
