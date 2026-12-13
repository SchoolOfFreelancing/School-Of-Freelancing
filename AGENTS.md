# Repository Guidelines

## Project Structure & Module Organization

This repository is a static website for School Of Freelancing, served through Cloudflare Workers. Canonical pages live in topic directories: `freelancing-training/`, `project-support/`, `locations/`, `resource-center/`, `legal/`, and top-level pages such as `about-us/` and `contact-us/`. Most pages have an `index.html` and a Markdown mirror (`index.md`). Shared styles, scripts, fonts, icons, and images are under `assets/`. The Worker entry point is `src/index.js`; deployment settings are in `wrangler.toml`. Discovery files, sitemaps, redirects, and headers live at the repository root. There is no separate test directory.

## Build, Test, and Development Commands

There is no package manifest or general build/test command. Use `npx wrangler dev` to run the site locally through its Worker configuration. Run `npx wrangler deploy` only when intentionally deploying. For AMP page changes, validate each affected page with `npx amphtml-validator path/to/amp/index.html`. Run `reuse lint` to check license and SPDX compliance; this is also used by CI.

## Coding Style & Naming Conventions

Keep the existing static-site organization and conventions. Use lowercase, hyphen-separated directory names for page slugs (for example, `linux-freelancing-training/`). Keep shared CSS and JavaScript in `assets/css/` and `assets/js/` rather than duplicating them in pages. Match surrounding HTML indentation and formatting when editing. Keep canonical HTML, Markdown mirrors, structured data, sitemaps, and machine-readable discovery files in sync when their content is affected. New scripts must include the `GPL-3.0-or-later` SPDX identifier, and new asset extensions must be covered in `REUSE.toml`.

## Testing Guidelines

No automated unit-test framework or coverage target is configured. For content or page changes, inspect the rendered page locally and check internal links, metadata, and JSON-LD validity. For AMP changes, require a passing AMP validator result with no warnings or errors. Run `reuse lint` when adding or changing files to verify licensing.

## Commit & Pull Request Guidelines

Recent commits use short, descriptive, title-case summaries (for example, `Sitemap Validation Done` and `Twilio SMS Page Update`); follow that pattern and describe the user-visible change. Pull requests should explain the affected pages and purpose, list validation performed, and include screenshots for visual changes. Keep related canonical pages and their mirrors or discovery metadata synchronized. Ensure the GitHub REUSE check and GitLab `reuse_lint` job pass before requesting review.
