// Copyright (C) 2015-2026 SOF (School Of Freelancing)
// SPDX-License-Identifier: GPL-3.0-or-later
/* WebMCP tools exposed on every page of schooloffreelancing.com. */
(function () {
  "use strict";
  
  if (window.__sofWebMcpRegistered) return;
  window.__sofWebMcpRegistered = true;

  var context = (typeof document !== "undefined" && document.modelContext) ||
    (typeof navigator !== "undefined" && navigator.modelContext);
  if (!context || typeof context.registerTool !== "function") return;

  var controller = new AbortController();
  var options = { signal: controller.signal };
  var origin = "https://schooloffreelancing.com";
  var directoryPaths = ["/freelancing-training", "/project-support"];

  function result(value) {
    return { content: [{ type: "text", text: typeof value === "string" ? value : JSON.stringify(value) }] };
  }

  function cleanText(node) {
    return (node.textContent || "").replace(/\s+/g, " ").trim();
  }

  function getPageLinks(root) {
    var links = Array.prototype.slice.call(root.querySelectorAll("main a[href]"));
    return links.map(function (link) {
      var url;
      try { url = new URL(link.getAttribute("href"), origin); } catch (error) { return null; }
      if (url.origin !== origin || !cleanText(link)) return null;
      return { title: cleanText(link), url: url.pathname };
    }).filter(Boolean);
  }

  async function fetchDirectory(path, signal) {
    var response = await fetch(path, { credentials: "same-origin", signal: signal });
    if (!response.ok) throw new Error("Could not load " + path + " (HTTP " + response.status + ").");
    var html = await response.text();
    return new DOMParser().parseFromString(html, "text/html");
  }

  function register(tool) {
    // Keep registration failures from preventing the remaining tools from loading.
    try {
      var registration = context.registerTool(tool, options);
      if (registration && typeof registration.catch === "function") {
        registration.catch(function (error) { console.warn("WebMCP registration failed:", tool.name, error); });
      }
    } catch (error) {
      console.warn("WebMCP registration failed:", tool.name, error);
    }
  }

  register({
    name: "list_site_sections",
    description: "List the main School Of Freelancing sections and contact options.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async function () {
      return result({
        training: origin + "/freelancing-training",
        projectSupport: origin + "/project-support",
        resources: origin + "/resource-center",
        locations: origin + "/locations",
        contact: origin + "/contact-us",
        email: "support@schooloffreelancing.com",
        whatsapp: "https://wa.me/8801748973769",
        telegram: "https://t.me/SchoolOfFreelancingTraining"
      });
    }
  });

  register({
    name: "find_site_pages",
    description: "Find training courses, project support services, and other pages by keyword. Returns matching page titles and same-site URLs.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Topic, technology, course, or service to find", minLength: 1 },
        section: { type: "string", description: "Limit search to training courses, project support, or all site pages", enum: ["training", "support", "all"] },
        limit: { type: "integer", description: "Maximum number of matches (1–20)", minimum: 1, maximum: 20, default: 10 }
      },
      required: ["query"],
      additionalProperties: false
    },
    execute: async function (args, executionOptions) {
      var query = String(args.query || "").trim().toLowerCase();
      if (!query) return result({ error: "Provide a search query." });
      var section = args.section || "all";
      var paths = section === "training" ? [directoryPaths[0]] :
        section === "support" ? [directoryPaths[1]] : directoryPaths;
      var signal = executionOptions && executionOptions.signal;
      var documents = await Promise.all(paths.map(function (path) { return fetchDirectory(path, signal); }));
      var current = getPageLinks(document);
      var entries = current;
      documents.forEach(function (doc) { entries = entries.concat(getPageLinks(doc)); });
      var seen = Object.create(null);
      var matches = entries.filter(function (entry) {
        var key = entry.url;
        if (seen[key]) return false;
        seen[key] = true;
        return (entry.title + " " + entry.url).toLowerCase().indexOf(query) !== -1;
      }).slice(0, Math.max(1, Math.min(Number(args.limit) || 10, 20)));
      return result({ query: args.query, section: section, results: matches });
    }
  });

  register({
    name: "get_current_page_links",
    description: "List useful same-site links from the current page, including course, service, resource, and contact links.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    execute: async function () {
      return result({ page: location.pathname, links: getPageLinks(document) });
    }
  });

  window.addEventListener("pagehide", function () { controller.abort(); }, { once: true });
})();
