#!/usr/bin/env python3

# SPDX-FileCopyrightText: 2026 School Of Freelancing
#
# SPDX-License-Identifier: GPL-3.0-or-later

import re
from pathlib import Path

BASE_DIR = Path("/var/www/html")
FILES = ["llms.txt", "llms-small.txt", "llms-full.txt", "sitemap.md", "ai.txt"]

def clean_text(text: str, is_full: bool = False) -> str:
    text = text.replace(" — ", " - ").replace("—", "-").replace("–", "-")
    text = text.replace(",,", ",")
    text = text.replace("using <Response> and <Message> tags", "using `<Response>` and `<Message>` tags")
    text = text.replace(". pursue freelance opportunities.", ". Pursue freelance opportunities.")

    if is_full:
        start = text.find("```\n<!DOCTYPE html>")
        end = text.find("</html>\n```", start)
        if start != -1 and end != -1:
            replacement = (
                "See the complete `index.html` frontend template in the canonical guide: "
                "https://schooloffreelancing.com" + "/resource-center/ai-chatbot"
            )
            text = text[:start] + replacement + text[end + len("</html>\n```"):]
    return text

errors = list()
for name in FILES:
    path = BASE_DIR / name
    if not path.exists():
        continue
    raw = path.read_text(encoding="utf-8")
    cleaned = clean_text(raw, is_full=(name == "llms-full.txt"))
    path.write_text(cleaned, encoding="utf-8")

    # Validation check: ensure no raw HTML or non-ASCII dashes remain
    for lineno, line in enumerate(cleaned.splitlines(), 1):
        if re.search(r"[\u2013\u2014]|,,", line):
            errors.append(f"{name}:{lineno} -> found em/en dash or double comma")
        if name == "llms-full.txt" and re.search(r"<[a-zA-Z/!][^>]*>", line):
            # Ignore inline backticked XML examples and flag any unescaped HTML tags
            stripped = re.sub(r"`[^`]+`", "", line)
            if re.search(r"<[a-zA-Z/!][^>]*>", stripped):
                errors.append(f"{name}:{lineno} -> found unescaped HTML: {line.strip()}")

if errors:
    print("VALIDATION FAILED:")
    for err in errors:
        print(" -", err)
    raise SystemExit(1)

print("SUCCESS: All llms.txt, llms-full.txt, llms-small.txt, sitemap.md, and ai.txt files are clean.")
