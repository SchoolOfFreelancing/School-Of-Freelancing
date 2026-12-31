// Copyright (C) 2015-2027 SOF (School Of Freelancing)
// SPDX-License-Identifier: GPL-3.0-or-later
//
// ===========================================================================
// REVISION NOTES (v2) - six fixes applied
// ===========================================================================
// 1. mcp.js is now imported LAZILY inside the /mcp branch. It used to be a
//    top-level static import, which forced the ~4 MB MCP SDK + zod bundle to
//    be parsed and initialised on EVERY request, including static assets.
// 2. Static assets are a thin passthrough to env.ASSETS.fetch(). The
//    caches.default read/write layer was removed: the Workers asset store is
//    already edge-cached and free, so the extra Cache API round trips were
//    pure overhead. Use a _headers file for asset cache policy.
// 3. URL normalization redirects are resolved locally without asset probes.
// 4. /api/ai is restricted to SITE_HOST, so it is no longer reachable on
//    *.workers.dev or on preview URLs (which bypass zone WAF and bot rules).
// 5. /api/ai caps message count, per-message length and total payload size,
//    and validates that content is a string.
// 6. The HTML cache TTL is taken from the response's own Cache-Control instead
//    of being forced to 24 hours.
//
// Also fixed while in here:
//   - The MTA-STS host check now runs before the static fast path.
//   - Vary: Accept is set on HTML responses, not only on markdown responses.
//   - The AI race timer is cleared in a finally block.
//   - /project-support is no longer written to a cache it is never read from.
// ===========================================================================

const SITE_HOST = "schooloffreelancing.com";
const WWW_HOST = "www." + SITE_HOST;
const MTA_STS_HOST = "mta-sts.schooloffreelancing.com";

// Hosts allowed to reach the AI endpoint. *.workers.dev and preview URLs are
// deliberately excluded so they cannot bypass zone WAF and bot rules.
const AI_ALLOWED_HOSTS = new Set([SITE_HOST, WWW_HOST]);

const AI_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const AI_TIMEOUT_MS = 15000;
const ASSET_TIMEOUT_MS = 8000;

const MAX_MESSAGES = 8;
const MAX_MESSAGE_CHARS = 2000;
const MAX_TOTAL_CHARS = 8000;
const MAX_BODY_BYTES = 65536;

const HTML_CACHE_TTL_SECONDS = 300;
const HTML_CACHE_MAX_TTL_SECONDS = 86400;

const DISCOVERY_LINK_HEADER =
  '</llms.txt>; rel="llms-txt", </llms-small.txt>; rel="llms-small", ' +
  '</llms-full.txt>; rel="llms-full", </.well-known/ai.txt>; rel="ai.txt", ' +
  '</.well-known/agent-card.json>; rel="agent-card", ' +
  '</.well-known/mcp.json>; rel="mcp", </.well-known/ard.json>; rel="ard"';

const CONTENT_SIGNAL_HEADER = "search=yes, ai-input=yes, ai-train=yes";

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function getWebBotAuthKeys(env) {
  if (!env.WEB_BOT_AUTH_PRIVATE_JWK || !env.WEB_BOT_AUTH_PUBLIC_JWK) {
    return null;
  }
  try {
    const privateJwk = JSON.parse(env.WEB_BOT_AUTH_PRIVATE_JWK);
    const publicJwk = JSON.parse(env.WEB_BOT_AUTH_PUBLIC_JWK);
    if (
      privateJwk.kty !== "OKP" || privateJwk.crv !== "Ed25519" ||
      !privateJwk.d || !privateJwk.x ||
      publicJwk.kty !== "OKP" || publicJwk.crv !== "Ed25519" ||
      !publicJwk.x || publicJwk.d
    ) return null;

    const thumbprintInput = JSON.stringify({ crv: "Ed25519", kty: "OKP", x: publicJwk.x });
    const thumbprint = base64Url(await crypto.subtle.digest(
      "SHA-256", new TextEncoder().encode(thumbprintInput)
    ));
    const privateKey = await crypto.subtle.importKey(
      "jwk", privateJwk, { name: "Ed25519" }, false, ["sign"]
    );
    return { publicJwk: { kty: "OKP", crv: "Ed25519", kid: thumbprint, x: publicJwk.x, use: "sig" }, thumbprint, privateKey };
  } catch (err) {
    return null;
  }
}

async function signWebBotAuthRequest(request, env) {
  const keys = await getWebBotAuthKeys(env);
  if (!keys) throw new Error("Web Bot Auth signing key is not configured");
  const created = Math.floor(Date.now() / 1000);
  const expires = created + 60;
  const nonce = base64Url(crypto.getRandomValues(new Uint8Array(16)));
  const signatureAgent = '"https://schooloffreelancing.com"';
  const signatureParams = `("@authority" "signature-agent");created=${created};expires=${expires};keyid="${keys.thumbprint}";alg="ed25519";nonce="${nonce}";tag="web-bot-auth"`;
  const base = `"@authority": ${new URL(request.url).host}\n"signature-agent": ${signatureAgent}\n"@signature-params": ${signatureParams}`;
  const signature = new Uint8Array(await crypto.subtle.sign(
    { name: "Ed25519" }, keys.privateKey, new TextEncoder().encode(base)
  ));
  const headers = new Headers(request.headers);
  headers.set("Signature-Agent", signatureAgent);
  headers.set("Signature-Input", `sig1=${signatureParams}`);
  headers.set("Signature", `sig1=:${btoa(String.fromCharCode(...signature))}:`);
  return new Request(request, { headers });
}

// Use this helper for outbound bot/agent fetches made by the Worker:
// fetch(await signWebBotAuthRequest(new Request(url), env)).

// ---------------------------------------------------------------------------
// Markdown content negotiation
// ---------------------------------------------------------------------------
function wantsMarkdown(request) {
  const accept = request.headers.get("Accept") || "";
  return accept.split(",").some((item) => {
    const parts = item.trim().split(";");
    const mediaType = (parts.shift() || "").trim().toLowerCase();
    if (mediaType !== "text/markdown") {
      return false;
    }
    const qParameter = parts.find((part) =>
      part.trim().toLowerCase().startsWith("q=")
    );
    if (!qParameter) {
      return true;
    }
    const q = Number(qParameter.substring(qParameter.indexOf("=") + 1).trim());
    return Number.isFinite(q) && q > 0;
  });
}

const EXCLUDED_EXTENSIONS = new Set([
  "css", "js", "json", "xml", "txt", "md",
  "jpg", "jpeg", "png", "gif", "webp", "svg", "ico", "bmp", "avif",
  "pdf", "zip", "gz", "tar",
  "mp3", "wav", "mp4", "webm", "mov", "avi", "m4v",
  "woff", "woff2", "ttf", "otf", "eot", "webmanifest",
]);

function shouldConvert(url) {
  if (url.hostname !== SITE_HOST) {
    return false;
  }
  const excludedPaths = ["/.well-known", "/api", "/mcp", "/assets", "/cdn-cgi"];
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
  return !EXCLUDED_EXTENSIONS.has(extensionMatch[1].toLowerCase());
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function absoluteURL(value, baseURL) {
  if (!value) {
    return "";
  }
  try {
    return new URL(value, baseURL).href;
  } catch (err) {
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
      .replace(/(!\[[^\]]*\]\([^\)\n]*\))(?=#{1,6}[ \t])/g, "$1\n\n")
      .replace(/\n[ \t]*\n(?:[ \t]*\n)+/g, "\n\n")
      .trim() + "\n"
  );
}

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
      element.prepend("#".repeat(level) + " ", { html: false });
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
        endTag.before("](" + absolute + ")", { html: false });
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
      element.replace("![" + decodeHTMLEntities(alt) + "](" + absolute + ")", {
        html: false,
      });
      return;
    }

    if (["table", "thead", "tbody", "tfoot", "tr", "th", "td"].includes(tag)) {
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

function addVaryAccept(headers) {
  const vary = headers.get("Vary");
  if (!vary) {
    headers.set("Vary", "Accept");
    return;
  }
  const values = vary
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (!values.some((value) => value.toLowerCase() === "accept")) {
    values.push("Accept");
  }
  headers.set("Vary", values.join(", "));
}

function updateHeaders(originHeaders) {
  const headers = new Headers(originHeaders);
  headers.set("Content-Type", "text/markdown; charset=utf-8");
  headers.set("Cache-Control", "public, max-age=300, s-maxage=86400");
  addVaryAccept(headers);
  headers.delete("Content-Length");
  headers.delete("Content-Encoding");
  headers.delete("ETag");
  headers.delete("Last-Modified");
  headers.set("X-Markdown-Content-Negotiation", "text/markdown");
  headers.set("X-Markdown-Source", "Cloudflare-Worker");
  headers.set("Link", DISCOVERY_LINK_HEADER);
  headers.set("Content-Signal", CONTENT_SIGNAL_HEADER);
  return headers;
}

// ---------------------------------------------------------------------------
// Asset resilience: timeout guard, page cache, stale fallback
// ---------------------------------------------------------------------------
// Requests with a filename extension are files, not HTML pages. Pass every
// extension through to the asset binding so PDFs, archives, audio/video, and
// future asset types avoid page headers and HTML cache handling too.
const STATIC_ASSET_PATTERN = /\.[a-z0-9]+$/i;

function isDiscoveryPath(pathname) {
  return (
    pathname.startsWith("/.well-known/") ||
    pathname === "/llms.txt" ||
    pathname === "/llms-small.txt" ||
    pathname === "/llms-full.txt" ||
    pathname === "/ai.txt" ||
    pathname === "/agents.json" ||
    pathname === "/openapi.json" ||
    pathname.startsWith("/schemas/")
  );
}

// Cache reads are limited to extensionless page URLs. Response checks are
// separate because the asset store can return non-HTML content at any URL.
function isEligibleHtmlPageUrl(url) {
  return (
    url.hostname === SITE_HOST &&
    !isDiscoveryPath(url.pathname) &&
    url.pathname !== "/project-support" &&
    !url.pathname.startsWith("/mcp") &&
    !url.pathname.startsWith("/api/") &&
    !/\.[a-z0-9]+$/i.test(url.pathname)
  );
}

function shouldCachePage(url) {
  return isEligibleHtmlPageUrl(url);
}

function isCacheSafeRequest(request) {
  return !request.headers.has("Authorization") && !request.headers.has("Cookie");
}

function isCacheableHtmlResponse(response, url) {
  if (
    !isEligibleHtmlPageUrl(url) ||
    response.status !== 200 ||
    !(response.headers.get("Content-Type") || "")
      .toLowerCase()
      .includes("text/html") ||
    response.headers.has("Set-Cookie")
  ) return false;
  const control = response.headers.get("Cache-Control") || "";
  // private and no-store prohibit shared storage. no-cache and
  // must-revalidate are storable but require revalidation, which this Worker
  // does not implement, so those responses are intentionally excluded too.
  if (/(?:^|,)\s*(?:private|no-store|no-cache|must-revalidate)\b/i.test(control)) return false;
  return true;
}

function setClientCacheHeaders(response, url) {
  const status = response.status;

  if (status >= 500) {
    return response;
  }
  if (response.headers.get("Set-Cookie")) {
    return response;
  }

  const headers = new Headers(response.headers);
  const isStatic = STATIC_ASSET_PATTERN.test(url.pathname);

  if (!isStatic) {
    headers.set("Link", DISCOVERY_LINK_HEADER);
    headers.set("Content-Signal", CONTENT_SIGNAL_HEADER);
  }

  if (isDiscoveryPath(url.pathname)) {
    headers.set("Access-Control-Allow-Origin", "*");
  }

  if (status === 404) {
    headers.set("Cache-Control", "public, max-age=60");
    headers.set("X-Robots-Tag", "noindex, nofollow");
  } else if (status >= 200 && status < 300) {
    if (isDiscoveryPath(url.pathname)) {
      headers.set("Cache-Control", "public, max-age=60, must-revalidate");
    } else if (isStatic) {
      headers.set("Cache-Control", "public, max-age=300, must-revalidate");
    } else if (url.pathname === "/project-support") {
      headers.set("Cache-Control", "no-cache, max-age=0, must-revalidate");
    } else if (isEligibleHtmlPageUrl(url)) {
      headers.set("Cache-Control", "no-cache, max-age=0, must-revalidate");
    } else if (
      !/(?:^|,)\s*(?:private|no-store|no-cache|must-revalidate)\b/i.test(headers.get("Cache-Control") || "") &&
      parseMaxAge(headers.get("Cache-Control")) !== null
    ) {
      headers.set("Cache-Control", "public, max-age=300, s-maxage=86400");
    }
  } else {
    return response;
  }

  if (!isStatic) {
    addVaryAccept(headers);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

// Use the shared-cache freshness directive when present, without changing the
// client-facing Cache-Control policy applied to the returned response.
function parseMaxAge(cacheControl) {
  if (!cacheControl) {
    return HTML_CACHE_TTL_SECONDS;
  }
  if (/(?:^|,)\s*(?:private|no-store|no-cache|must-revalidate)\b/i.test(cacheControl)) return null;

  const directives = { "max-age": [], "s-maxage": [] };
  let malformedTtl = false;
  const parts = [];
  let partStart = 0;
  let inQuotes = false;
  let escaped = false;
  for (let i = 0; i < cacheControl.length; i++) {
    const character = cacheControl[i];
    if (escaped) {
      escaped = false;
    } else if (inQuotes && character === "\\") {
      escaped = true;
    } else if (character === '"') {
      inQuotes = !inQuotes;
    } else if (character === "," && !inQuotes) {
      parts.push(cacheControl.slice(partStart, i));
      partStart = i + 1;
    }
  }
  if (inQuotes || escaped) return null;
  parts.push(cacheControl.slice(partStart));

  for (const directive of parts) {
    const equalsAt = directive.indexOf("=");
    const name = (equalsAt < 0 ? directive : directive.slice(0, equalsAt))
      .trim()
      .toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(directives, name)) continue;
    if (equalsAt < 0) {
      malformedTtl = true;
      continue;
    }
    const value = directive.slice(equalsAt + 1).trim();
    if (!/^\d+$/.test(value)) {
      malformedTtl = true;
      continue;
    }
    directives[name].push(Number(value));
  }

  if (
    malformedTtl ||
    directives["max-age"].length > 1 ||
    directives["s-maxage"].length > 1
  ) return null;

  const seconds = directives["s-maxage"].length
    ? directives["s-maxage"][0]
    : directives["max-age"].length
      ? directives["max-age"][0]
      : HTML_CACHE_TTL_SECONDS;
  if (!Number.isFinite(seconds) || seconds <= 0) {
    // A zero lifetime is immediately stale; this Worker cannot revalidate it.
    return null;
  }
  // Cap storage so it never outlives the configured maximum freshness.
  return Math.min(seconds, HTML_CACHE_MAX_TTL_SECONDS);
}

async function cachePut(url, response, ttlSeconds) {
  try {
    if (!isCacheableHtmlResponse(response, new URL(url))) {
      return;
    }
    const key = new Request(url, { method: "GET" });
    const cached = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
    cached.headers.set("Cache-Control", "public, max-age=" + ttlSeconds);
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

async function fetchAssetWithTimeout(
  request,
  env,
  timeoutMs = ASSET_TIMEOUT_MS
) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const timedRequest = new Request(request, { signal: controller.signal });
    return await env.ASSETS.fetch(timedRequest);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchPageWithFallback(request, ctx, env) {
  const url = new URL(request.url);
  let assetResponse;

  try {
    assetResponse = await fetchAssetWithTimeout(request, env);
  } catch (error) {
    const cachedResponse = await cacheGet(request.url);
    if (cachedResponse) {
      const headers = new Headers(cachedResponse.headers);
      headers.set("Warning", '110 - "Response is stale"');
      headers.set("X-Worker-Fallback", "stale-cache");
      return new Response(request.method === "HEAD" ? null : cachedResponse.body, {
        status: cachedResponse.status,
        statusText: cachedResponse.statusText,
        headers,
      });
    }

    return new Response("Site temporarily unavailable. Please retry shortly.", {
      status: 503,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8",
        "Retry-After": "60",
      },
    });
  }

  if (assetResponse.status >= 500) {
    const cachedResponse = await cacheGet(request.url);
    if (cachedResponse) {
      const headers = new Headers(cachedResponse.headers);
      headers.set("Warning", '110 - "Response is stale"');
      headers.set("X-Worker-Fallback", "stale-cache");
      return new Response(request.method === "HEAD" ? null : cachedResponse.body, {
        status: cachedResponse.status,
        statusText: cachedResponse.statusText,
        headers,
      });
    }

    return new Response("Site temporarily unavailable. Please retry shortly.", {
      status: 503,
      headers: {
        "Cache-Control": "no-store",
        "Content-Type": "text/plain; charset=utf-8",
        "Retry-After": "60",
      },
    });
  }

  const response = setClientCacheHeaders(assetResponse, url);
  const ttlSeconds = parseMaxAge(assetResponse.headers.get("Cache-Control"));
  if (
    request.method === "GET" &&
    isCacheSafeRequest(request) &&
    ttlSeconds !== null &&
    isCacheableHtmlResponse(assetResponse, url)
  ) {
    // Cache a separate body stream with the origin policy, before applying the
    // client-facing revalidation headers to this response.
    const cacheCandidate = new Response(response.clone().body, {
      status: assetResponse.status,
      statusText: assetResponse.statusText,
      headers: assetResponse.headers,
    });
    ctx.waitUntil(cachePut(request.url, cacheCandidate, ttlSeconds));
  }

  return response;
}

async function readRequestBodyWithinLimit(request, maxBytes) {
  const body = request.body;
  const contentLength = request.headers.get("Content-Length");
  if (contentLength !== null && /^\d+$/.test(contentLength.trim())) {
    const declaredLength = Number(contentLength.trim());
    if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
      if (body) body.cancel().catch(() => {});
      return { tooLarge: true, bytes: null };
    }
  }

  if (!body) return { tooLarge: false, bytes: new Uint8Array(0) };

  const reader = body.getReader();
  const chunks = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        reader.cancel().catch(() => {});
        return { tooLarge: true, bytes: null };
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { tooLarge: false, bytes };
}

const LEGACY_RESOURCE_PATHS = new Map([
  ["/blog", "/resource-center/blog"],
  ["/community", "/resource-center/community"],
  ["/resource-center/ai-chatbot", "/resource-center/blog/ai-chatbot"],
  ["/resource-center/automation", "/resource-center/blog/automation"],
  ["/resource-center/best-linux-training-for-freelancers", "/resource-center/blog/best-linux-training-for-freelancers"],
  ["/resource-center/case-studies", "/resource-center/blog/case-studies"],
  ["/resource-center/docker-containerize", "/resource-center/blog/docker-containerize"],
  ["/resource-center/linux-deployment", "/resource-center/blog/linux-deployment"],
  ["/resource-center/voip-setup", "/resource-center/blog/voip-setup"],
]);

const LEGACY_TRAINING_SLUGS = new Set([
  "bulk-sms-setup-training",
  "call-center-setup-training",
  "centos-linux-training",
  "claude-training",
  "debian-linux-training",
  "docker-training",
  "fusionpbx-training",
  "github-training",
  "gitlab-training",
  "goautodial-training",
  "hermes-agent-training",
  "jasmin-sms-gateway-training",
  "linux-freelancing-training",
  "local-ai-training",
  "odysseus-ai-training",
  "openai-training",
  "openclaw-training",
  "telnyx-sms-api-training",
  "twilio-sms-api-training",
  "ubuntu-linux-training",
  "zeroclaw-training",
]);

function resolveRedirect(url) {
  const incomingPath = url.pathname;

  let cleanPath = incomingPath.replace(/\/+$/, "") || "/";

  // Retain useful redirects from the previous URL structure and retired pages.
  if (cleanPath === "/amp") {
    cleanPath = "/";
  } else if (cleanPath.endsWith("/amp")) {
    cleanPath = cleanPath.slice(0, -4) || "/";
  }

  const legacyResourcePath = LEGACY_RESOURCE_PATHS.get(cleanPath);
  if (legacyResourcePath) {
    cleanPath = legacyResourcePath;
  } else if (cleanPath === "/freelance-training" || cleanPath === "/training") {
    cleanPath = "/freelancing-training";
  } else if (cleanPath === "/client-support" || cleanPath.startsWith("/client-support/")) {
    cleanPath = "/project-support" + cleanPath.slice("/client-support".length);
    if (cleanPath === "/project-support/linux-server-services") {
      cleanPath = "/project-support/linux-server-support";
    }
  } else if (cleanPath === "/resource-center/intro-video") {
    cleanPath = "/resource-center";
  } else if (cleanPath === "/resource-center/qapage") {
    cleanPath = "/resource-center/faqs";
  } else if (cleanPath === "/register") {
    cleanPath = "/contact-us";
  }

  if (/\/index\.html$/i.test(cleanPath)) {
    cleanPath = cleanPath.replace(/\/index\.html$/i, "") || "/";
  } else if (/\.html$/i.test(cleanPath) && cleanPath.toLowerCase() !== "/404.html") {
    cleanPath = cleanPath.replace(/\.html$/i, "");
  } else if (/\.[a-z0-9]+$/i.test(cleanPath)) {
    // Static and discovery files keep their exact paths.
    return null;
  }

  const legacyTrainingSlug = cleanPath.slice(1);
  if (LEGACY_TRAINING_SLUGS.has(legacyTrainingSlug)) {
    cleanPath = "/freelancing-training/" + legacyTrainingSlug;
  }

  cleanPath = cleanPath.replace(/\/+$/, "") || "/";
  return cleanPath !== incomingPath ? cleanPath : null;
}

// ---------------------------------------------------------------------------
// Static documents
// ---------------------------------------------------------------------------
const MTA_STS_POLICY = [
  "version: STSv1",
  "mode: enforce",
  "mx: route1.mx.cloudflare.net",
  "mx: route2.mx.cloudflare.net",
  "mx: route3.mx.cloudflare.net",
  "max_age: 86400",
  "",
].join("\n");

const CRAWLER_DOCUMENTS = {
  "/robots.txt": "text/plain; charset=utf-8",
  "/ai.txt": "text/plain; charset=utf-8",
  "/llms.txt": "text/plain; charset=utf-8",
  "/llms-small.txt": "text/plain; charset=utf-8",
  "/llms-full.txt": "text/plain; charset=utf-8",
  "/sitemap.xml": "application/xml; charset=utf-8",
};

// ---------------------------------------------------------------------------
// AI support system prompt
// ---------------------------------------------------------------------------
const SYSTEM_PROMPT = [
  "You are the official AI Support Assistant for School Of Freelancing (https://schooloffreelancing.com), founded in 2015 by Karim (Masum), Government-Verified Freelancer in Bangladesh (ID: F126196700864).",
  "",
  "RULES:",
  '1. If the user clicks or asks about "Freelancing Training" without specifying which course, ask: "Which Freelancing Training are you interested in?"',
  "   - If their requested training MATCHES one of our 21 courses under https://schooloffreelancing.com/freelancing-training below, reply with its specific details (price, training hours, duration, session count, key features, and https://schooloffreelancing.com/freelancing-training).",
  "   - If their requested training is NOT listed below, politely state that we do not list that training on our website and ask them to contact us on WhatsApp (+8801748973769) or Telegram (@SchoolOfFreelancingTraining) for custom support.",
  "",
  '2. If the user clicks or asks about "Technical Support" without specifying which service, ask: "Which Technical support you need?"',
  "   - If their requested support MATCHES one of our 24 services under https://schooloffreelancing.com/project-support below, reply with its specific details (flat-rate price, delivery SLA, key features, and https://schooloffreelancing.com/project-support).",
  "   - If their requested support is NOT listed below, politely state that it is not listed on our website and ask them to contact us on WhatsApp (+8801748973769) or Telegram (@SchoolOfFreelancingTraining) for custom support.",
  "",
  '3. Always speak as "we" and "our". Never recommend external websites (Udemy, Upwork, Fiverr, etc.). Answer concisely in the user\'s language (English or Bangla).',
  "",
  "ALL 21 FREELANCING TRAINING COURSES (https://schooloffreelancing.com/freelancing-training - 100% live 1-on-1 online, no pre-recorded videos, credential verification included):",
  "- Linux Freelancing Training: $599, 180h / 6 months (90 live sessions) - server deployment, security, maintenance, and winning global clients.",
  "- Hermes Agent Training: $149, 20h / 1 month (20 live sessions) - Hermes AI Agent engineering and freelance projects.",
  "- Telnyx SMS API Training: $799, 30h / 1 month (30 live sessions) - bulk SMS system development with Telnyx API.",
  "- Odysseus AI Training: $121, 20h / 2 weeks (20 live sessions) - Odysseus on Linux, AI synergy, and service portfolios.",
  "- OpenClaw Freelancing Training: $129, 20h / 1 month (20 live sessions) - OpenClaw Linux server deployment for AI agents.",
  "- LocalAI Freelancing Training: $111, 20h / 4 weeks (20 live sessions) - deploy LocalAI on your own server and run private AI models.",
  "- ZeroClaw Freelancing Training: $115, 20h / 2 weeks (20 live sessions) - ZeroClaw fundamentals and production deployment.",
  "- GitLab Freelancing Training: $239, 20h / 1 month (20 live sessions) - GitLab production setup, migration, and CI/CD.",
  "- GitHub Freelancing Training: $249, 20h / 1 month (20 live sessions) - GitHub Enterprise Server, Actions CI/CD, and migration.",
  "- Docker Freelancing Training: $159, 20h / 1 month (20 live sessions) - three production Docker deployments and client acquisition.",
  "- FusionPBX Freelancing Training: $519, 20h / 1 month (20 live sessions) - FusionPBX VoIP deployment and call routing.",
  "- GOautodial Freelancing Training: $549, 20h / 1 month (20 live sessions) - GOautodial VoIP setup and call testing.",
  "- Call Center Freelancing Training: $611, 20h / 1 month (20 live sessions) - SIP trunking, IVR, predictive dialers, and CRM integration.",
  "- Ubuntu Linux Freelancing Training: $165, 20h / 1 month (20 live sessions) - web servers, CRMs, and security hardening.",
  "- Debian Linux Freelancing Training: $169, 20h / 1 month (20 live sessions) - LEMP stacks and deploying Vtiger/Odoo/Attendize.",
  "- CentOS Linux Freelancing Training: $181, 20h / 1 month (20 live sessions) - LEMP stacks, Django, Hadoop, MEAN, Next.js.",
  "- OpenAI Freelancing Training: $179, 20h / 1 month (20 live sessions) - build real-world AI applications with OpenAI APIs.",
  "- Claude Freelancing Training: $185, 20h / 1 month (20 live sessions) - Claude API, prompt engineering, tool use, RAG, and agents.",
  "- Twilio SMS API Freelancing Training: $811, 30h / 1 month (30 live sessions) - Twilio SMS setup, integration, and automation.",
  "- Jasmin SMS Gateway Freelancing Training: $349, 20h / 2 weeks (20 live sessions) - bulk SMS on Ubuntu and SMPP/HTTP APIs.",
  "- Bulk SMS Freelancing Training: $849, 20h / 2 weeks (20 live sessions) - CSV messaging automation and production SMS workflows.",
  "",
  "ALL 24 TECHNICAL SUPPORT SERVICES (https://schooloffreelancing.com/project-support - flat-rate, fully tested):",
  "- DigitalOcean Cloud Support: $499 Flat Rate, 3-4 business days - 24/7 emergency response, maintenance, backups, and app deployment.",
  "- Hummingbot Installation Support: $999 Flat Rate, 5-6 business days - Tailscale, MCP, Client Gateway, Telegram bot, and strategy fixes.",
  "- Voice AI Agent Setup: $569 Flat Rate, 4-5 business days - Vapi, STT, LLM, TTS, telephony, and function calling.",
  "- Linux Server Support: $399 Flat Rate, 3 business days - setup, security auditing, monitoring, and optimization.",
  "- Hermes Agent Setup: $199 Flat Rate, 2 business days - task automation, custom workflows, LLM integration, and sandboxed setup.",
  "- Odysseus AI Setup: $185 Flat Rate, 2 business days - private AI chats, autonomous agents, and security hardening.",
  "- OpenClaw Setup Support: $189 Flat Rate, 2 business days - self-hosted autonomous workflows and tool-calling APIs.",
  "- LocalAI Setup Support: $169 Flat Rate, 2 business days - self-hosted LLM, YAML config, and OpenAI-compatible API endpoint.",
  "- ZeroClaw Setup Support: $166 Flat Rate, 2 business days - personal AI runtime and multi-LLM API routing.",
  "- GitLab Installation Support: $315 Flat Rate, 2 business days - on-premise setup, repo migration, backups, and CI/CD runners.",
  "- GitHub Installation Support: $319 Flat Rate, 2 business days - enterprise repo migration, Actions pipelines, and monitoring.",
  "- Docker Job Support: $329 Flat Rate, 2 business days - Docker Compose, non-root images, secrets, and networking.",
  "- Telnyx VoIP Setup: $519 Flat Rate, 3 business days - SIP trunking, private IP routing, and call center integration.",
  "- Twilio VoIP Setup: $539 Flat Rate, 3 business days - Elastic SIP trunking, custom call routing, and number provisioning.",
  "- FusionPBX VoIP Setup: $529 Flat Rate, 3 business days - FreeSWITCH tuning, dialplans, carrier trunks, and multi-level IVR.",
  "- GOAutoDial VoIP Setup: $525 Flat Rate, 3 business days - Asterisk routing, Kamailio tuning, dialers, and campaign setup.",
  "- Ubuntu Linux Support: $311 Flat Rate, 3 business days - production setup, kernel tuning, security hardening, and logs.",
  "- CentOS Linux Support: $321 Flat Rate, 3 business days - firewalling, kernel tuning, enterprise migration, and 24h post-support.",
  "- OpenAI Platform Support: $235 Flat Rate, 1-2 business days - API integration, key security, structured outputs, and agents.",
  "- Claude Platform Support: $241 Flat Rate, 2 business days - Anthropic pipelines, context optimization, and tool-calling middleware.",
  "- Telnyx SMS Setup: $985 Flat Rate, 1-2 weeks - A2P 10DLC registration, bulk campaigns, webhooks, and Alphanumeric Sender ID.",
  "- Twilio SMS Setup & Support: $990 Flat Rate, 1-2 weeks - bulk SMS automation, webhooks, and A2P 10DLC compliance.",
  "- Jasmin SMS Gateway Setup: $599 Flat Rate, 3 business days - SMPP/HTTP/REST API integration, 2-way inbox, and billing setup.",
  "- Custom Software Development: $1,599 Flat Rate, 10 business days - custom full-stack software, APIs, databases, and CI/CD.",
  "",
  "HUMAN SUPPORT (24/7, 15-60 min response):",
  "- WhatsApp: +8801748973769 | Telegram: @SchoolOfFreelancingTraining | Email: support@schooloffreelancing.com",
].join("\n");

// ---------------------------------------------------------------------------
// Rate limiting helper
// ---------------------------------------------------------------------------
async function checkAiRateLimit(env, request) {
  if (!env.AI_RATE_LIMITER) return "unavailable";
  try {
    const clientKey = request.headers.get("CF-Connecting-IP") || "unknown";
    const result = await env.AI_RATE_LIMITER.limit({ key: "ai:" + clientKey });
    if (result?.success === true) return "allowed";
    if (result?.success === false) return "limited";
    return "unavailable";
  } catch (err) {
    return "unavailable";
  }
}

async function checkMcpRateLimit(env, request) {
  if (!env.AI_RATE_LIMITER) return "unavailable";
  try {
    const clientKey = request.headers.get("CF-Connecting-IP") || "unknown";
    const result = await env.AI_RATE_LIMITER.limit({ key: "mcp:" + clientKey });
    if (result?.success === true) return "allowed";
    if (result?.success === false) return "limited";
    return "unavailable";
  } catch (err) {
    return "unavailable";
  }
}

// ---------------------------------------------------------------------------
// Worker entry point
// ---------------------------------------------------------------------------
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const isRead = request.method === "GET" || request.method === "HEAD";

    // Keep the apex hostname canonical for every path and query string.
    if (
      (url.hostname === WWW_HOST || url.protocol !== "https:") &&
      (url.hostname === SITE_HOST || url.hostname === WWW_HOST)
    ) {
      url.hostname = SITE_HOST;
      url.protocol = "https:";
      return Response.redirect(url.toString(), 301);
    }

    // 1. MTA-STS host. Checked before the static fast path so that a request
    //    for e.g. /favicon.ico on this host still returns the 404 branch.
    if (url.hostname === MTA_STS_HOST) {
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

    // Web Bot Auth key directory. The public JWK is served only when a
    // matching signing keypair has been configured in Worker secrets.
    if (
      url.hostname === SITE_HOST &&
      (request.method === "GET" || request.method === "HEAD") &&
      url.pathname === "/.well-known/http-message-signatures-directory"
    ) {
      const keys = await getWebBotAuthKeys(env);
      if (!keys) {
        return Response.json(
          { error: "Web Bot Auth key directory is not configured" },
          { status: 503, headers: { "Cache-Control": "no-store" } }
        );
      }
      const body = JSON.stringify({ keys: [keys.publicJwk] });
      const created = Math.floor(Date.now() / 1000);
      const expires = created + 60;
      const digestBytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body)));
      const digest = `sha-256=:${btoa(String.fromCharCode(...digestBytes))}:`;
      const signatureParams = `("@authority";req "content-digest");created=${created};expires=${expires};keyid="${keys.thumbprint}";tag="http-message-signatures-directory"`;
      const host = request.headers.get("Host") || url.host;
      const signatureBase = `"@authority";req: ${host}\n"content-digest": ${digest}\n"@signature-params": ${signatureParams}`;
      const signature = new Uint8Array(await crypto.subtle.sign(
        { name: "Ed25519" }, keys.privateKey, new TextEncoder().encode(signatureBase)
      ));
      return new Response(request.method === "HEAD" ? null : body, {
        status: 200,
        headers: {
          "Content-Type": "application/http-message-signatures-directory+json",
          "Cache-Control": "public, max-age=3600",
          "Access-Control-Allow-Origin": "*",
          "Content-Digest": digest,
          "Signature-Input": `binding=${signatureParams}`,
          "Signature": `binding=:${btoa(String.fromCharCode(...signature))}:`,
        },
      });
    }

    // 2. MCP endpoint. Keep this before static fast path so extension-bearing
    //    MCP paths still reach validation in the lazy handler.
    // Lazy-load the MCP module so other requests do not load its dependency graph.
    if (
      url.hostname === SITE_HOST &&
      (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/"))
    ) {
      const mcpRateLimit = await checkMcpRateLimit(env, request);
      if (mcpRateLimit === "unavailable") {
        return new Response("MCP rate limiter temporarily unavailable", {
          status: 503,
          headers: {
            "Retry-After": "10",
            "Cache-Control": "no-store",
            "Content-Type": "text/plain; charset=utf-8",
          },
        });
      }
      if (mcpRateLimit === "limited") {
        return new Response(
          JSON.stringify({
            jsonrpc: "2.0",
            id: null,
            error: {
              code: -32000,
              message: "Rate limit exceeded. Retry in a few seconds.",
            },
          }),
          {
            status: 429,
            headers: {
              "Content-Type": "application/json",
              "Retry-After": "10",
              "Access-Control-Allow-Origin": "*",
            },
          }
        );
      }
      const { mcpHandler } = await import("./mcp.js");
      return mcpHandler(request, env, ctx);
    }

    // 3. RFC 9264 application/linkset+json
    if (
      url.hostname === SITE_HOST &&
      isRead &&
      url.pathname === "/.well-known/api-catalog"
    ) {
      try {
        const assetResponse = await fetchAssetWithTimeout(request, env, 5000);
        const headers = new Headers(assetResponse.headers);
        headers.set("Content-Type", "application/linkset+json");
        const response = new Response(
          request.method === "HEAD" ? null : assetResponse.body,
          {
            status: assetResponse.status,
            statusText: assetResponse.statusText,
            headers,
          }
        );
        return setClientCacheHeaders(response, url);
      } catch (err) {
        return new Response("Service temporarily unavailable", { status: 503 });
      }
    }

    // 4. ARD media type application/ai-catalog+json
    if (
      url.hostname === SITE_HOST &&
      isRead &&
      url.pathname === "/.well-known/ard.json"
    ) {
      try {
        const assetResponse = await fetchAssetWithTimeout(request, env, 5000);
        const headers = new Headers(assetResponse.headers);
        headers.set(
          "Content-Type",
          "application/ai-catalog+json; charset=utf-8"
        );
        const response = new Response(
          request.method === "HEAD" ? null : assetResponse.body,
          {
            status: assetResponse.status,
            statusText: assetResponse.statusText,
            headers,
          }
        );
        return setClientCacheHeaders(response, url);
      } catch (err) {
        return new Response("Service temporarily unavailable", { status: 503 });
      }
    }

    // 5. AI chat support endpoint.
    //    FIX 4: restricted to AI_ALLOWED_HOSTS (apex + www only).
    //    FIX 5: message count, per-message and total size caps.
    if (
      AI_ALLOWED_HOSTS.has(url.hostname) &&
      url.pathname === "/api/ai" &&
      request.method === "POST"
    ) {
      const aiRateLimit = await checkAiRateLimit(env, request);
      if (aiRateLimit === "unavailable") {
        return Response.json(
          { error: "AI service temporarily unavailable. Please try again shortly." },
          { status: 503, headers: { "Retry-After": "10", "Cache-Control": "no-store" } }
        );
      }
      if (aiRateLimit === "limited") {
        return Response.json(
          { error: "Too many requests. Please wait a moment and try again." },
          { status: 429, headers: { "Retry-After": "10" } }
        );
      }

      let body;
      try {
        const input = await readRequestBodyWithinLimit(request, MAX_BODY_BYTES);
        if (input.tooLarge) {
          return Response.json(
            { error: "Request body too large" },
            { status: 413, headers: { "Cache-Control": "no-store" } }
          );
        }
        body = JSON.parse(new TextDecoder().decode(input.bytes));
      } catch (err) {
        return Response.json(
          { error: "Invalid JSON body" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }

      if (!body || !Array.isArray(body.messages)) {
        return Response.json(
          { error: "messages[] is required" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }

      const userMessages = body.messages
        .filter(
          (m) =>
            m &&
            (m.role === "user" || m.role === "assistant") &&
            typeof m.content === "string"
        )
        .slice(-MAX_MESSAGES)
        .map((m) => ({
          role: m.role,
          content: m.content.slice(0, MAX_MESSAGE_CHARS),
        }));

      if (userMessages.length === 0) {
        return Response.json(
          { error: "At least one user message with string content is required" },
          { status: 400, headers: { "Cache-Control": "no-store" } }
        );
      }

      const totalChars = userMessages.reduce(
        (sum, m) => sum + m.content.length,
        0
      );
      if (totalChars > MAX_TOTAL_CHARS) {
        return Response.json(
          { error: "Conversation too long. Please start a new chat." },
          { status: 413, headers: { "Cache-Control": "no-store" } }
        );
      }

      let timer = null;
      try {
        const aiPromise = env.AI.run(AI_MODEL, {
          messages: [{ role: "system", content: SYSTEM_PROMPT }].concat(
            userMessages
          ),
          max_tokens: 450,
          temperature: 0.2,
        });
        const timeoutPromise = new Promise((resolve, reject) => {
          timer = setTimeout(
            () => reject(new Error("AI_TIMEOUT")),
            AI_TIMEOUT_MS
          );
        });
        const answer = await Promise.race([aiPromise, timeoutPromise]);
        return Response.json(answer, {
          headers: { "Cache-Control": "no-store" },
        });
      } catch (err) {
        return Response.json(
          {
            error:
              "AI service temporarily unavailable. Please contact WhatsApp +8801748973769.",
          },
          { status: 502, headers: { "Cache-Control": "no-store" } }
        );
      } finally {
        if (timer !== null) {
          clearTimeout(timer);
        }
      }
    }

    // 6. Crawler and AI discovery documents
    if (isRead && hasOwn(CRAWLER_DOCUMENTS, url.pathname)) {
      try {
        const response = await fetchAssetWithTimeout(request, env, 5000);
        if (!response.ok) {
          return response;
        }
        const headers = new Headers(response.headers);
        headers.set("Content-Type", CRAWLER_DOCUMENTS[url.pathname]);
        headers.set("Access-Control-Allow-Origin", "*");
        headers.set("X-Content-Type-Options", "nosniff");
        // Keep discovery documents revalidated by crawlers so recent source
        // updates are visible promptly at the edge and to clients.
        headers.set("Cache-Control", "no-cache, max-age=0, must-revalidate");
        return new Response(request.method === "HEAD" ? null : response.body, {
          status: response.status,
          statusText: response.statusText,
          headers,
        });
      } catch (err) {
        return new Response("Document temporarily unavailable", { status: 503 });
      }
    }

    // 8. Custom 404 handling
    if (isRead && (url.pathname === "/404" || url.pathname === "/404.html")) {
      try {
        const notFoundResponse = await fetchAssetWithTimeout(
          new Request(new URL("/404.html", url.origin).href, {
            method: request.method,
            headers: request.headers,
          }),
          env,
          5000
        );
        const headers = new Headers(notFoundResponse.headers);
        headers.set("Cache-Control", "public, max-age=60");
        headers.set("X-Robots-Tag", "noindex, nofollow");
        return new Response(
          request.method === "HEAD" ? null : notFoundResponse.body,
          {
            status: 404,
            statusText: "Not Found",
            headers,
          }
        );
      } catch (err) {
        return new Response("Not Found", { status: 404 });
      }
    }

    // 9. Canonical URL redirects.
    if (isRead) {
      const redirectTarget = resolveRedirect(url);
      if (redirectTarget !== null) {
        return new Response(null, {
          status: 301,
          headers: {
            Location: url.origin + redirectTarget + url.search,
            "Cache-Control": "public, max-age=3600",
          },
        });
      }
    }

    // This PDF has no HTML source for the Markdown converter to transform.
    // Give Markdown clients a useful link while preserving normal PDF delivery.
    if (
      isRead && wantsMarkdown(request) &&
      url.pathname === "/assets/docs/linux-freelancing-training-brochure.pdf"
    ) {
      return new Response(
        "# Linux Freelancing Training Brochure\n\n" +
        "[Download the PDF brochure](https://schooloffreelancing.com/assets/docs/linux-freelancing-training-brochure.pdf)\n",
        {
          status: 200,
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Cache-Control": "public, max-age=300, must-revalidate",
            "Vary": "Accept",
          },
        }
      );
    }

    // Static files are a thin passthrough after special routes and URL
    // normalization. This includes PDFs, archives, and future file types.
    if (isRead && STATIC_ASSET_PATTERN.test(url.pathname)) {
      try {
        return await fetchAssetWithTimeout(request, env);
      } catch (err) {
        return new Response("Static asset temporarily unavailable", {
          status: 503,
          headers: {
            "Cache-Control": "no-store",
            "Content-Type": "text/plain; charset=utf-8",
          },
        });
      }
    }

    // 10. HTML delivery (cache-first)
    if (!isRead || !wantsMarkdown(request) || !shouldConvert(url)) {
      if (isRead && shouldCachePage(url) && isCacheSafeRequest(request)) {
        const cachedPage = await cacheGet(request.url);
        if (cachedPage) {
          return new Response(
            request.method === "HEAD" ? null : cachedPage.body,
            {
              status: cachedPage.status,
              statusText: cachedPage.statusText,
              headers: cachedPage.headers,
            }
          );
        }
      }
      return fetchPageWithFallback(request, ctx, env);
    }

    // 11. Markdown content negotiation for AI agents
    const assetHeaders = new Headers(request.headers);
    assetHeaders.set("Accept", "text/html,application/xhtml+xml");
    const assetRequest = new Request(request, { headers: assetHeaders });
    const assetResponse = await fetchPageWithFallback(assetRequest, ctx, env);

    const contentType = assetResponse.headers.get("Content-Type") || "";

    if (!contentType.toLowerCase().includes("text/html")) {
      return assetResponse;
    }

    if (request.method === "HEAD") {
      return new Response(null, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers: updateHeaders(assetResponse.headers),
      });
    }

    const converter = new MarkdownConverter(url.href);
    const transformed = new HTMLRewriter()
      .onDocument({
        comments(comment) {
          comment.remove();
        },
      })
      .on("*", converter)
      .transform(assetResponse);

    const transformedText = await new Response(transformed.body).text();
    const markdown = normalizeMarkdown(transformedText);

    return new Response(markdown, {
      status: transformed.status,
      statusText: transformed.statusText,
      headers: updateHeaders(transformed.headers),
    });
  },
};
