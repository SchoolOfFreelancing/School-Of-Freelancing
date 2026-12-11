// Copyright (C) 2015-2026 SOF (School Of Freelancing)
// SPDX-License-Identifier: GPL-3.0-or-later
import { mcpHandler } from "./mcp.js"; // >>> MCP

const SITE_HOST = "schooloffreelancing.com";

/*
 * ==========================================================================
 * Legacy redirects (old URL -> current URL, all 301)
 * ==========================================================================
 */
const SERVICE_MAP = {
  "linux-server-services": "linux-server-support",
  "ubuntu-linux-services": "ubuntu-linux-support",
  "odysseus-ai-services": "odysseus-ai-setup",
  "goautodial-voip-services": "goautodial-voip-setup",
  "telnyx-sip-trunking-services": "telnyx-voip-setup",
  "hummingbot-installation-services": "hummingbot-installation-support",
  "digitalocean-cloud-services": "digitalocean-cloud-support",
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
  "/resource-center/intro-video": "/#intro-video",
};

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
  if (url.pathname.replace(/\/+$/, "") === "/resource-center/intro-video") {
    return new Response(null, {
      status: 301,
      headers: {
        Location: url.origin + "/",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }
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

function updateHeaders(originHeaders) {
  const headers = new Headers(originHeaders);
  headers.set("Content-Type", "text/markdown; charset=utf-8");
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
    '</llms.txt>; rel="llms-txt", </llms-small.txt>; rel="llms-small", </llms-full.txt>; rel="llms-full", </.well-known/ai.txt>; rel="ai.txt", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp.json>; rel="mcp", </.well-known/ard.json>; rel="ard"'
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
const CACHE_TTL_SECONDS = 86400;
const CACHE_404_TTL_SECONDS = 300;
const STATIC_ASSET_PATTERN =
  /\.(css|js|mjs|woff2?|ttf|eot|otf|svg|png|jpe?g|gif|ico|webmanifest|webp|avif|map)$/i;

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

function setClientCacheHeaders(response, url) {
  const status = response.status;

  if (status >= 500) {
    return response;
  }
  if (response.headers.get("Set-Cookie")) {
    return response;
  }

  const headers = new Headers(response.headers);

  if (!STATIC_ASSET_PATTERN.test(url.pathname)) {
    headers.set(
      "Link",
      '</llms.txt>; rel="llms-txt", </llms-small.txt>; rel="llms-small", </llms-full.txt>; rel="llms-full", </.well-known/ai.txt>; rel="ai.txt", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp.json>; rel="mcp", </.well-known/ard.json>; rel="ard"'
    );
    headers.set(
      "Content-Signal",
      "search=yes, ai-input=yes, ai-train=yes"
    );
  }

  if (isDiscoveryPath(url.pathname)) {
    headers.set("Access-Control-Allow-Origin", "*");
  }

  if (status === 404) {
    headers.set("Cache-Control", "public, max-age=60");
    headers.set("X-Robots-Tag", "noindex, nofollow");
  } else if (status >= 200 && status < 300) {
    if (isDiscoveryPath(url.pathname)) {
      /* Short TTL so updates to /.well-known/* propagate immediately without manual purges. */
      headers.set("Cache-Control", "public, max-age=60, must-revalidate");
    } else if (STATIC_ASSET_PATTERN.test(url.pathname)) {
      headers.set("Cache-Control", "public, max-age=2592000, immutable");
    } else if (url.pathname === "/client-support") {
      headers.set("Cache-Control", "no-cache, max-age=0, must-revalidate");
    } else {
      headers.set("Cache-Control", "public, max-age=300, s-maxage=86400");
    }
  } else {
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
    if (response.status !== 200 && response.status !== 404) {
      return;
    }
    const parsed = new URL(url);
    if (isDiscoveryPath(parsed.pathname)) {
      return;
    }
    const key = new Request(url, { method: "GET" });
    const cached = new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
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

async function fetchWithFallback(request, ctx, env) {
  const isGet = request.method === "GET";
  const parsedUrl = new URL(request.url);
  let response;
  try {
    response = await env.ASSETS.fetch(request);
  } catch (err) {
    response = null;
  }

  if (response && response.status < 500) {
    if (isGet) {
      response = setClientCacheHeaders(response, parsedUrl);
      if (!isDiscoveryPath(parsedUrl.pathname)) {
        const clone = response.clone();
        ctx.waitUntil(cachePut(request.url, clone));
      }
    }
    return response;
  }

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

const MTA_STS_POLICY = `version: STSv1
mode: enforce
mx: route1.mx.cloudflare.net
mx: route2.mx.cloudflare.net
mx: route3.mx.cloudflare.net
max_age: 86400
`;

const CRAWLER_DOCUMENTS = {
  "/robots.txt": "text/plain; charset=utf-8",
  "/ai.txt": "text/plain; charset=utf-8",
  "/llms.txt": "text/plain; charset=utf-8",
  "/llms-small.txt": "text/plain; charset=utf-8",
  "/llms-full.txt": "text/plain; charset=utf-8",
  "/sitemap.xml": "application/xml; charset=utf-8",
};

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    /*
     * >>> MCP
     */
    if (
      url.hostname === SITE_HOST &&
      (url.pathname === "/mcp" || url.pathname.startsWith("/mcp/"))
    ) {
      const clientKey = request.headers.get("CF-Connecting-IP") || "unknown";
      const { success } = await env.AI_RATE_LIMITER.limit({
        key: `mcp:${clientKey}`,
      });

      if (!success) {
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

      return mcpHandler(request, env, ctx);
    }

    /*
     * >>> FIX: RFC 9264 application/linkset+json for /.well-known/api-catalog
     */
    if (
      url.hostname === SITE_HOST &&
      (request.method === "GET" || request.method === "HEAD") &&
      url.pathname === "/.well-known/api-catalog"
    ) {
      const assetResponse = await env.ASSETS.fetch(request);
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
    }

    /*
     * >>> FIX: ARD media type application/ai-catalog+json for /.well-known/ard.json
     */
    if (
      url.hostname === SITE_HOST &&
      (request.method === "GET" || request.method === "HEAD") &&
      url.pathname === "/.well-known/ard.json"
    ) {
      const assetResponse = await env.ASSETS.fetch(request);
      const headers = new Headers(assetResponse.headers);
      headers.set("Content-Type", "application/ai-catalog+json; charset=utf-8");
      const response = new Response(
        request.method === "HEAD" ? null : assetResponse.body,
        {
          status: assetResponse.status,
          statusText: assetResponse.statusText,
          headers,
        }
      );
      return setClientCacheHeaders(response, url);
    }

    if (url.pathname === "/api/ai" && request.method === "POST") {
      let body;
      try {
        body = await request.json();
      } catch {
        return Response.json({ error: "Invalid JSON body" }, { status: 400 });
      }

      if (!Array.isArray(body.messages)) {
        return Response.json({ error: "messages[] is required" }, { status: 400 });
      }

      const userMessages = body.messages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .slice(-8);

      const systemPrompt = {
        role: "system",
        content: `You are the official AI Support Assistant for School Of Freelancing (https://schooloffreelancing.com), founded in 2015 by Karim (Masum), Government-Verified Freelancer in Bangladesh (ID: F126196700864).

RULES:
1. If the user clicks or asks about "Freelancing Training" without specifying which course, ask: "Which Freelancing Training are you interested in?"
   - If their requested training MATCHES one of our 21 courses under https://schooloffreelancing.com/freelancing-training below, reply with its specific details (price, training hours, duration, session count, key features, and https://schooloffreelancing.com/freelancing-training).
   - If their requested training is NOT listed below, politely state that we do not list that training on our website and ask them to contact us on WhatsApp (+8801748973769) or Telegram (@SchoolOfFreelancingTraining) for custom support.

2. If the user clicks or asks about "Technical Support" without specifying which service, ask: "Which Technical support you need?"
   - If their requested support MATCHES one of our 24 services under https://schooloffreelancing.com/client-support below, reply with its specific details (flat-rate price, delivery SLA, key features, and https://schooloffreelancing.com/client-support).
   - If their requested support is NOT listed below, politely state that it is not listed on our website and ask them to contact us on WhatsApp (+8801748973769) or Telegram (@SchoolOfFreelancingTraining) for custom support.

3. Always speak as "we" and "our". Never recommend external websites (Udemy, Upwork, Fiverr, etc.). Answer concisely in the user's language (English or Bangla).

ALL 21 FREELANCING TRAINING COURSES (https://schooloffreelancing.com/freelancing-training — 100% live 1-on-1 online, no pre-recorded videos, credential verification included):
- Linux Freelancing Training: $599, 180h / 6 months (90 live sessions) — server deployment, security, maintenance, and winning global clients.
- Hermes Agent Training: $149, 20h / 1 month (20 live sessions) — Hermes AI Agent engineering and freelance projects.
- Telnyx SMS API Training: $799, 30h / 1 month (30 live sessions) — bulk SMS system development with Telnyx API.
- Odysseus AI Training: $121, 20h / 2 weeks (20 live sessions) — Odysseus on Linux, AI synergy, and service portfolios.
- OpenClaw Freelancing Training: $129, 20h / 1 month (20 live sessions) — OpenClaw Linux server deployment for AI agents.
- LocalAI Freelancing Training: $111, 20h / 4 weeks (20 live sessions) — deploy LocalAI on your own server and run private AI models.
- ZeroClaw Freelancing Training: $115, 20h / 2 weeks (20 live sessions) — ZeroClaw fundamentals and production deployment.
- GitLab Freelancing Training: $239, 20h / 1 month (20 live sessions) — GitLab production setup, migration, and CI/CD.
- GitHub Freelancing Training: $249, 20h / 1 month (20 live sessions) — GitHub Enterprise Server, Actions CI/CD, and migration.
- Docker Freelancing Training: $159, 20h / 1 month (20 live sessions) — three production Docker deployments and client acquisition.
- FusionPBX Freelancing Training: $519, 20h / 1 month (20 live sessions) — FusionPBX VoIP deployment and call routing.
- GOautodial Freelancing Training: $549, 20h / 1 month (20 live sessions) — GOautodial VoIP setup and call testing.
- Call Center Freelancing Training: $611, 20h / 1 month (20 live sessions) — SIP trunking, IVR, predictive dialers, and CRM integration.
- Ubuntu Linux Freelancing Training: $165, 20h / 1 month (20 live sessions) — web servers, CRMs, and security hardening.
- Debian Linux Freelancing Training: $169, 20h / 1 month (20 live sessions) — LEMP stacks and deploying Vtiger/Odoo/Attendize.
- CentOS Linux Freelancing Training: $181, 20h / 1 month (20 live sessions) — LEMP stacks, Django, Hadoop, MEAN, Next.js.
- OpenAI Freelancing Training: $179, 20h / 1 month (20 live sessions) — build real-world AI applications with OpenAI APIs.
- Claude Freelancing Training: $185, 20h / 1 month (20 live sessions) — Claude API, prompt engineering, tool use, RAG, and agents.
- Twilio SMS API Freelancing Training: $811, 30h / 1 month (30 live sessions) — Twilio SMS setup, integration, and automation.
- Jasmin SMS Gateway Freelancing Training: $349, 20h / 2 weeks (20 live sessions) — bulk SMS on Ubuntu and SMPP/HTTP APIs.
- Bulk SMS Freelancing Training: $849, 20h / 2 weeks (20 live sessions) — CSV messaging automation and production SMS workflows.

ALL 24 TECHNICAL SUPPORT SERVICES (https://schooloffreelancing.com/client-support — flat-rate, fully tested):
- DigitalOcean Cloud Support: $499 Flat Rate, 3–4 business days — 24/7 emergency response, maintenance, backups, and app deployment.
- Hummingbot Installation Support: $999 Flat Rate, 5–6 business days — Tailscale, MCP, Client Gateway, Telegram bot, and strategy fixes.
- Voice AI Agent Setup: $569 Flat Rate, 4–5 business days — Vapi, STT, LLM, TTS, telephony, and function calling.
- Linux Server Support: $399 Flat Rate, 3 business days — setup, security auditing, monitoring, and optimization.
- Hermes Agent Setup: $199 Flat Rate, 2 business days — task automation, custom workflows, LLM integration, and sandboxed setup.
- Odysseus AI Setup: $185 Flat Rate, 2 business days — private AI chats, autonomous agents, and security hardening.
- OpenClaw Setup Support: $189 Flat Rate, 2 business days — self-hosted autonomous workflows and tool-calling APIs.
- LocalAI Setup Support: $169 Flat Rate, 2 business days — self-hosted LLM, YAML config, and OpenAI-compatible API endpoint.
- ZeroClaw Setup Support: $166 Flat Rate, 2 business days — personal AI runtime and multi-LLM API routing.
- GitLab Installation Support: $315 Flat Rate, 2 business days — on-premise setup, repo migration, backups, and CI/CD runners.
- GitHub Installation Support: $319 Flat Rate, 2 business days — enterprise repo migration, Actions pipelines, and monitoring.
- Docker Job Support: $329 Flat Rate, 2 business days — Docker Compose, non-root images, secrets, and networking.
- Telnyx VoIP Setup: $519 Flat Rate, 3 business days — SIP trunking, private IP routing, and call center integration.
- Twilio VoIP Setup: $539 Flat Rate, 3 business days — Elastic SIP trunking, custom call routing, and number provisioning.
- FusionPBX VoIP Setup: $529 Flat Rate, 3 business days — FreeSWITCH tuning, dialplans, carrier trunks, and multi-level IVR.
- GOAutoDial VoIP Setup: $525 Flat Rate, 3 business days — Asterisk routing, Kamailio tuning, dialers, and campaign setup.
- Ubuntu Linux Support: $311 Flat Rate, 3 business days — production setup, kernel tuning, security hardening, and logs.
- CentOS Linux Support: $321 Flat Rate, 3 business days — firewalling, kernel tuning, enterprise migration, and 24h post-support.
- OpenAI Platform Support: $235 Flat Rate, 1–2 business days — API integration, key security, structured outputs, and agents.
- Claude Platform Support: $241 Flat Rate, 2 business days — Anthropic pipelines, context optimization, and tool-calling middleware.
- Telnyx SMS Setup: $985 Flat Rate, 1–2 weeks — A2P 10DLC registration, bulk campaigns, webhooks, and Alphanumeric Sender ID.
- Twilio SMS Setup & Support: $990 Flat Rate, 1–2 weeks — bulk SMS automation, webhooks, and A2P 10DLC compliance.
- Jasmin SMS Gateway Setup: $599 Flat Rate, 3 business days — SMPP/HTTP/REST API integration, 2-way inbox, and billing setup.
- Custom Software Development: $1,599 Flat Rate, 10 business days — custom full-stack software, APIs, databases, and CI/CD.

HUMAN SUPPORT (24/7, 15–60 min response):
- WhatsApp: +8801748973769 | Telegram: @SchoolOfFreelancingTraining | Email: support@schooloffreelancing.com`
      };

      try {
        const answer = await env.AI.run(
          "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
          {
            messages: [systemPrompt, ...userMessages],
            max_tokens: 450,
            temperature: 0.2
          }
        );
        return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
      } catch (err) {
        return Response.json(
          { error: "AI service temporarily unavailable. Please contact WhatsApp +8801748973769." },
          { status: 502 }
        );
      }
    }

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

    const cleanPath = url.pathname.replace(/\/+$/, "") || "/";

    if (
      Object.prototype.hasOwnProperty.call(LEGACY_REDIRECTS, cleanPath) &&
      isRead
    ) {
      const target = LEGACY_REDIRECTS[cleanPath];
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

      const legacy = await legacyRedirect(url, env);
      if (legacy) {
        return legacy;
      }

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

    if (!isRead) {
      return fetchWithFallback(request, ctx, env);
    }

    if (!wantsMarkdown(request) || !shouldConvert(url)) {
      return fetchWithFallback(request, ctx, env);
    }

    const assetHeaders = new Headers(request.headers);
    assetHeaders.set("Accept", "text/html,application/xhtml+xml");
    const assetRequest = new Request(request, { headers: assetHeaders });
    const assetResponse = await fetchWithFallback(assetRequest, ctx, env);

    const contentType = assetResponse.headers.get("Content-Type") || "";

    if (!contentType.toLowerCase().includes("text/html")) {
      return assetResponse;
    }

    if (request.method === "HEAD") {
      const headers = updateHeaders(assetResponse.headers);
      return new Response(null, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers,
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

    const frontMatter =
      "---\n" +
      "agent:\n" +
      '  instructions: "Use this search API to find relevant content across School Of Freelancing with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown."\n' +
      '  endpoint: "https://schooloffreelancing.com/.well-known/search?q={query}"\n' +
      '  method: "GET"\n' +
      '  documentation: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/"\n' +
      "---\n\n";

    const markdown = frontMatter + normalizeMarkdown(transformedText);
    const headers = updateHeaders(transformed.headers);

    return new Response(markdown, {
      status: transformed.status,
      statusText: transformed.statusText,
      headers,
    });
  },
};
