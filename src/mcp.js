// src/mcp.js
// Remote MCP server for schooloffreelancing.com — Streamable HTTP at /mcp
//
// Dependencies:
//   npm i agents @modelcontextprotocol/server@2.3.1 zod
//
// Served by createMcpHandler (Agents SDK, MCP SDK v2). Stateless: a fresh
// McpServer is built for every request, so no Durable Object is needed.

import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { env } from "cloudflare:workers";
import { z } from "zod";

const ORIGIN = "https://schooloffreelancing.com";
const DIRECTORY_PATHS = ["/freelancing-training", "/project-support"];

/* -------------------------------------------------------------------------- */
/* helpers                                                                    */
/* -------------------------------------------------------------------------- */

function textResult(value) {
  return {
    content: [
      {
        type: "text",
        text: typeof value === "string" ? value : JSON.stringify(value, null, 2),
      },
    ],
  };
}

function normalizeText(value) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Extract same-origin links from <main> on a page of this site.
 *
 * Workers have no DOMParser, so this streams the asset through HTMLRewriter
 * instead. A stack keeps nested elements from clobbering each other's text.
 */
async function extractMainLinks(path) {
  const response = await env.ASSETS.fetch(
    new Request(new URL(path, ORIGIN).toString(), {
      headers: { Accept: "text/html" },
    }),
  );

  if (!response.ok) {
    throw new Error(`Could not load ${path} (HTTP ${response.status}).`);
  }

  const collected = [];
  const stack = [];

  await new HTMLRewriter()
    .on("main a[href]", {
      element(el) {
        const node = { href: el.getAttribute("href"), text: "" };
        stack.push(node);
        el.onEndTag(() => {
          const done = stack.pop();
          if (done) collected.push(done);
        });
      },
      text(chunk) {
        if (stack.length) stack[stack.length - 1].text += chunk.text;
      },
    })
    .transform(response)
    .text();

  const entries = [];
  for (const node of collected) {
    const title = normalizeText(node.text);
    if (!title || !node.href) continue;

    let url;
    try {
      url = new URL(node.href, ORIGIN);
    } catch {
      continue;
    }
    if (url.origin !== ORIGIN) continue;

    entries.push({ title, url: url.pathname });
  }

  return entries;
}

function dedupeByUrl(entries) {
  const seen = new Set();
  const out = [];
  for (const entry of entries) {
    if (seen.has(entry.url)) continue;
    seen.add(entry.url);
    out.push(entry);
  }
  return out;
}

/* -------------------------------------------------------------------------- */
/* server factory                                                             */
/* -------------------------------------------------------------------------- */

function createServer() {
  const server = new McpServer({
    name: "School Of Freelancing MCP Server",
    version: "1.0.0",
  });

  /* ---- 1. list_site_sections -------------------------------------------- */

  server.registerTool(
    "list_site_sections",
    {
      description:
        "List the main School Of Freelancing sections and contact options.",
    },
    async () =>
      textResult({
        training: `${ORIGIN}/freelancing-training`,
        projectSupport: `${ORIGIN}/project-support`,
        resources: `${ORIGIN}/resource-center`,
        locations: `${ORIGIN}/locations`,
        contact: `${ORIGIN}/contact-us`,
        email: "support@schooloffreelancing.com",
        whatsapp: "https://wa.me/8801748973769",
        telegram: "https://t.me/SchoolOfFreelancingTraining",
      }),
  );

  /* ---- 2. find_site_pages ----------------------------------------------- */

  server.registerTool(
    "find_site_pages",
    {
      description:
        "Find training courses, project support services, and other pages by keyword. Returns matching page titles and same-site URLs.",
      inputSchema: {
        query: z
          .string()
          .min(1)
          .describe("Topic, technology, course, or service to find"),
        section: z
          .enum(["training", "support", "all"])
          .optional()
          .describe(
            "Limit search to training courses, project support, or all site pages",
          ),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .default(10)
          .describe("Maximum number of matches (1-20)"),
      },
    },
    async ({ query, section, limit }) => {
      const term = normalizeText(query).toLowerCase();
      if (!term) return textResult({ error: "Provide a search query." });

      const paths =
        section === "training"
          ? [DIRECTORY_PATHS[0]]
          : section === "support"
            ? [DIRECTORY_PATHS[1]]
            : DIRECTORY_PATHS;

      const pages = await Promise.all(paths.map((path) => extractMainLinks(path)));
      const entries = dedupeByUrl(pages.flat());

      const matches = entries
        .filter((entry) =>
          `${entry.title} ${entry.url}`.toLowerCase().includes(term),
        )
        .slice(0, limit ?? 10);

      return textResult({
        query,
        section: section ?? "all",
        results: matches,
      });
    },
  );

  /* ---- 3. get_current_page_links ---------------------------------------- */

  server.registerTool(
    "get_current_page_links",
    {
      description:
        "List useful same-site links from a page on schooloffreelancing.com, including course, service, resource, and contact links. Defaults to the homepage.",
      inputSchema: {
        path: z
          .string()
          .optional()
          .describe(
            "Site path to read links from, for example /freelancing-training. Defaults to /",
          ),
      },
    },
    async ({ path }) => {
      const target = path && path.startsWith("/") ? path : "/";
      const links = dedupeByUrl(await extractMainLinks(target));
      return textResult({ page: target, links });
    },
  );

  return server;
}

/* -------------------------------------------------------------------------- */
/* handler                                                                    */
/* -------------------------------------------------------------------------- */

// Created once at module scope. Do NOT default-export this callable — Wrangler
// treats a function default export as a WorkerEntrypoint class.
export const mcpHandler = createMcpHandler(createServer, {
  route: "/mcp",
  allowedHostnames: ["schooloffreelancing.com"],
  allowedOriginHostnames: ["schooloffreelancing.com", "www.schooloffreelancing.com"],
});
