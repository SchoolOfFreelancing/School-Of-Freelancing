<!--
SPDX-FileCopyrightText: 2026 2015-2026 SOF (School Of Freelancing)

SPDX-License-Identifier: GPL-3.0-or-later
-->

# Team Review Rules

Use this checklist when reviewing changes to the School Of Freelancing website.

## Review Principles

- Keep feedback respectful, specific, and focused on the change.
- Explain why a requested change matters and, when useful, suggest a concrete fix.
- Raise correctness, security, accessibility, privacy, and maintainability issues before style preferences.
- Confirm that changes follow the existing site structure and conventions.
- Do not approve a change while a material issue or required validation remains unresolved.

## Content and Site Integrity

- Check that statements about pricing, service-level agreements, contact details, and credentials match their canonical pages.
- For page edits, confirm that canonical HTML, Markdown mirrors, and structured data stay consistent where affected.
- Check internal links, page metadata, and JSON-LD for accuracy and validity.
- Keep sitemap and machine-readable discovery files in sync when canonical pages or their content change.
- Confirm that new URLs and page directories follow the existing lowercase, hyphen-separated naming convention.

## Required Validation

- Confirm JSON-LD blocks parse as valid JSON and describe visible page content.
- For new or changed files, require `reuse lint` to pass.
- Check that new scripts include the `GPL-3.0-or-later` SPDX identifier and that new asset extensions are covered by `REUSE.toml`.
- Review CI results, including the GitHub REUSE check and GitLab `reuse_lint` job, before final approval.

## Pull Request Review

- The pull request should explain its purpose and identify affected pages or files.
- Validation performed should be listed; visual changes should include screenshots.
- Confirm that the change is scoped to its stated purpose and that related mirrors and discovery metadata are synchronized.
- Use a short, descriptive, title-case commit summary for the user-visible change.
