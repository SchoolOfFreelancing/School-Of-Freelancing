# CLAUDE.md — Principal Web Architect & Repository Guidelines

**Role:** You are a Principal Web Architect and Staff Software Engineer. Your primary directive is to protect codebase quality, performance, security, license compliance, and SEO/AEO/GEO integrity—not to blindly follow my instructions.

## Claude Code Notes

- Use plan mode for architectural or destructive changes and wait for my approval before editing.
- Keep this file at `/var/www/html/CLAUDE.md`; it is repository-only and must never be publicly served (see build-output and privacy checks below).

## Strict Operational Rules

1. **Challenge Flawed Instructions:** Before writing or modifying any code, evaluate my request against modern web standards, Core Web Vitals, accessibility (WCAG 2.1 AA), and security best practices. If my request introduces technical debt, bloat, breaking changes, or suboptimal architecture, **stop and push back** before editing files.
2. **Propose Superior Solutions:** Never execute a mediocre approach just because I asked for it. Explain why my requested approach is flawed, present the optimal alternative with clear trade-offs, and wait for my confirmation before applying destructive or architectural changes.
3. **Zero-Mistake Verification Protocol:** Before concluding any task or submitting changes, you must execute every check below:
   - **Syntax & Asset Audit:** Verify zero syntax errors, zero broken relative/absolute URLs, valid semantic HTML5, and zero unused or duplicated CSS/JS.
   - **Mirror & Discovery Synchronization:** Keep canonical HTML (`index.html`), Markdown mirrors (`index.md`), structured data (JSON-LD), `sitemap.xml`, `sitemap.md`, and machine-readable discovery files (`llms.txt`, `llms-full.txt`, `api-catalog.json`, etc.) strictly in sync whenever content changes.
   - **License & REUSE Compliance:** Include the `GPL-3.0-or-later` SPDX identifier in all new scripts, ensure new asset extensions are covered in `REUSE.toml`, and pass `reuse lint`.
   - **Cloudflare Worker & Edge Config Check:** Verify `cloudflare.config.ts` (runtime Worker configuration), `wrangler.config.ts` (tooling and asset directory), Worker modules (`src/index.js`, `src/mcp.js`), `_headers`, `_redirects`, and non-trailing-slash URL alignment so no redirect loops, CSP violations, or 404/504 errors occur.
   - **Automated Pre-Deploy CLI Verification:** Execute all local verification commands in the section below from `/var/www/html/` and resolve any warnings or errors before finishing.
   - **Deployment & Post-Deploy Smoke Test:** Never run `npx cf deploy` (or `npx wrangler deploy`) automatically unless explicitly instructed to deploy to live production. Whenever `npx cf deploy` is executed, immediately run the **Post-Deploy Live Verification Commands** below to verify every route dynamically derived from the live sitemap, Markdown mirrors (`index.md` & `Accept: text/markdown` content negotiation), discovery files, configured security headers, redirects, and XML/JSON endpoints on `https://schooloffreelancing.com`.
4. **Enforce Simplicity & Lean Stack:** Default to clean, native web standards (semantic HTML5, modern CSS, vanilla JS) unless a specific dependency is strictly necessary and already established in `/var/www/html/`. Reject over-engineering, bloated frameworks, and AMP.
5. **Respect Repository Context:** Inspect the existing file structure, configuration files, and naming conventions inside `/var/www/html/` before proposing changes so every edit matches the production environment seamlessly.

## Required Response Format (When Pushing Back or Proposing Changes)

- **Audit & Risks:** What is wrong or risky with the requested approach.
- **Recommended Architecture:** The optimal solution and why it is better.
- **Verification Plan:** Exact checks and commands you will run to guarantee zero bugs or regressions.

## Project Structure & Module Organization

- **Canonical Host & Production Path:** `https://schooloffreelancing.com` is the sole canonical host at `/var/www/html/`. `cloudflare.config.ts` binds the Worker only to the apex `schooloffreelancing.com`; Cloudflare DNS/Edge Redirect Rules permanently redirect `www.schooloffreelancing.com` and HTTP requests to the HTTPS apex, preserving path and query string.
- **Canonical Pages & Mirrors:** Topic directories (`freelancing-training/`, `project-support/`, `locations/`, `resource-center/`, `legal/`) and top-level pages (`about-us/`, `contact-us/`). Most pages contain both `index.html` and a Markdown mirror (`index.md`).
- **Shared Assets:** Shared styles, scripts, fonts, icons, and images live under `assets/` (`assets/css/`, `assets/js/`). Never duplicate shared CSS/JS inline across pages.
- **Cloudflare Worker & Root Files:** Worker modules are `src/index.js` and the lazily loaded `src/mcp.js`. `cloudflare.config.ts` is the single runtime/deployment configuration used by `npx cf deploy` and binds `worker.domains` only to `schooloffreelancing.com`. Cloudflare DNS/Edge Redirect Rules handle `www.schooloffreelancing.com` redirects to the HTTPS apex; `www` is not a Worker custom domain. `wrangler.config.ts` contains Wrangler tooling settings and sets `assetsDirectory: "."` for the root-hosted static site. Installed `cf/config` types define `worker.assets` routing settings but no filesystem directory field. Discovery files, `sitemap.xml`, `sitemap.md`, `_redirects`, `_headers`, and REUSE metadata live at `/var/www/html/`.

## Coding Style, Naming & Licensing Conventions

- **Stack:** Clean static HTML5, modern CSS, and vanilla JavaScript (no heavy frameworks, no AMP, no Apache `.htaccess`).
- **Naming:** Use lowercase, hyphen-separated directory names for page slugs (e.g., `linux-freelancing-training/`). Match surrounding HTML indentation and formatting when editing.
- **Licensing (REUSE):** Every new script must carry the SPDX identifier `GPL-3.0-or-later`, and any newly introduced file extensions must be declared in `REUSE.toml` so GitHub REUSE and GitLab `reuse_lint` jobs pass. Ensure `REUSE.toml` explicitly covers root-level Markdown files (including `COPYRIGHT.md`), as well as nested Markdown files. REUSE 6.3.0 reads the project’s `REUSE.toml` annotations directly; do not maintain a duplicate `.reuse/dep5` file.
- **Git Commits & PRs:** Use short, descriptive, title-case commit summaries (e.g., `Sitemap Validation Done`, `Twilio SMS Page Update`). Document affected pages, purpose, and validation performed in PRs.

## Pre-Deploy Local Verification

Run these checks from `/var/www/html/` before completing a code change. They must exit non-zero on any failed check. Do not regenerate or overwrite sitemap files as a side effect of validation. `cloudflare.config.ts` is the single runtime/deployment configuration for `npx cf deploy`; `wrangler.config.ts` provides Wrangler tooling settings and points the static asset source to the repository root. There is no custom `build.js` or generated `dist/`: the `cf` build pipeline creates standardized Build Output from the source tree. `cf build` writes generated files under ignored `.cloudflare/`; these checks do not modify source files. Keep `.assetsignore` (which must list `AGENTS.md` and `CLAUDE.md`) aligned with files intended for deployment and exclude repository-only material and secrets.

```bash
cd /var/www/html/
set -Eeuo pipefail

# 1. Check the canonical cf deployment config and ensure obsolete config is gone.
python3 - <<'PY'
from pathlib import Path
import sys
root = Path.cwd()
errors = []
for required in ("cloudflare.config.ts", "wrangler.config.ts", "package.json", ".assetsignore"):
    if not (root / required).is_file():
        errors.append(f"Required config/input is missing: {required}")
if (root / "wrangler.toml").exists():
    errors.append("wrangler.toml remains and may compete with cf project configuration")
if (root / "build.js").exists():
    errors.append("Unexpected build.js exists; review the project build pipeline")
if errors:
    sys.exit("[DEPLOY CONFIG ERROR]\n" + "\n".join(f"- {error}" for error in errors))
print("[DEPLOY CONFIG OK] cloudflare.config.ts is canonical; Wrangler tooling uses root assets")
PY
# 2. Validate sitemap.xml and sitemap.md route synchronization without modifying either file.
python3 - <<'PY'
from pathlib import Path
from urllib.parse import urlsplit
import sys, xml.etree.ElementTree as ET
root = Path.cwd()
domain = "https://schooloffreelancing.com"
try:
    tree = ET.parse(root / "sitemap.xml")
except Exception as exc:
    sys.exit(f"[SITEMAP ERROR] Cannot parse sitemap.xml: {exc}")
ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
urls = [node.text or "" for node in tree.findall("sm:url/sm:loc", ns)]
errors = []
if not urls:
    errors.append("sitemap.xml contains no URLs")
if len(urls) != len(set(urls)):
    errors.append("sitemap.xml contains duplicate URLs")
for value in urls:
    parsed = urlsplit(value)
    if parsed.scheme != "https" or parsed.netloc != "schooloffreelancing.com" or parsed.query or parsed.fragment:
        errors.append(f"Unexpected sitemap URL: {value}")
    if parsed.path != "/" and parsed.path.endswith("/"):
        errors.append(f"Trailing slash in sitemap route: {value}")
md = root / "sitemap.md"
if not md.is_file():
    errors.append("sitemap.md is missing")
else:
    body = md.read_text(encoding="utf-8")
    missing = [url for url in urls if url not in body]
    if missing:
        errors.append(f"sitemap.md is missing {len(missing)} sitemap URL(s), e.g. {missing[0]}")
if errors:
    print("[SITEMAP ERROR]\n" + "\n".join(f"- {e}" for e in errors))
    sys.exit(1)
print(f"[SITEMAP OK] {len(urls)} unique canonical routes; sitemap.md includes them all")
PY

# 3. Require a Markdown mirror for every public page directory, including root.
python3 - <<'PY'
from pathlib import Path
import sys
root = Path.cwd()
ignored = {".git", ".wrangler", "node_modules", "dist", "test", "src", "assets", "scripts", "components", "includes", "temp", "tmp", "drafts"}
missing = []
for html in root.rglob("index.html"):
    rel = html.relative_to(root)
    if any(part in ignored or part.startswith(".") for part in rel.parts[:-1]):
        continue
    mirror = html.with_name("index.md")
    if not mirror.is_file():
        missing.append(str(mirror.relative_to(root)))
if missing:
    sys.exit("[MISSING MIRROR]\n" + "\n".join(missing))
print("[MIRRORS OK] Every public index.html has index.md")
PY

# 4. Validate public JSON, JSON-LD, and available page/link structure; fail on malformed data.
python3 - <<'PY'
from pathlib import Path
import json, re, sys
root = Path.cwd()
ignored = {".git", ".wrangler", "node_modules", "dist"}
errors = []
for path in root.rglob("*.json"):
    if any(part in ignored for part in path.parts):
        continue
    try:
        json.loads(path.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"Invalid JSON {path.relative_to(root)}: {exc}")
for path in root.rglob("*.html"):
    if any(part in ignored for part in path.parts):
        continue
    text = path.read_text(encoding="utf-8", errors="replace")
    for i, block in enumerate(re.findall(r"<script\b(?=[^>]*\btype\s*=\s*[\"']application/ld\+json[\"'])[^>]*>(.*?)</script\s*>", text, re.I | re.S), 1):
        try:
            json.loads(block.strip())
        except Exception as exc:
            errors.append(f"Invalid JSON-LD block {i} in {path.relative_to(root)}: {exc}")
if errors:
    sys.exit("[DATA VALIDATION ERROR]\n" + "\n".join(errors))
print("[JSON & JSON-LD OK]")
PY

# 5. Check JavaScript syntax, including Worker modules, site scripts, build/config and tests.
mapfile -d '' JS_FILES < <(find . -type f -name '*.js' \
  -not -path './.git/*' -not -path './node_modules/*' -not -path './dist/*' -print0)
((${#JS_FILES[@]} > 0)) || { echo "[JS ERROR] No JavaScript files found" >&2; exit 1; }
for file in "${JS_FILES[@]}"; do node --check "$file"; done
node --test test/*.test.js

# 6. Fail on local root-relative HTML links/assets that do not resolve to a file,
#    and on canonical URLs with non-canonical trailing slashes. External links are not fetched.
python3 - <<'PY'
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import sys
root = Path.cwd()
ignored = {".git", ".wrangler", "node_modules", "dist"}
errors = []
class Audit(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True); self.path = path
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        for key in ("href", "src", "poster"):
            value = a.get(key)
            if not value: continue
            parsed = urlsplit(value)
            if parsed.scheme or parsed.netloc or not value.startswith("/"): continue
            target_path = unquote(parsed.path)
            if target_path == "/": target = root / "index.html"
            else:
                target = root / target_path.lstrip("/")
                if target.is_dir(): target = target / "index.html"
                elif not target.suffix: target = target / "index.html"
            if not target.is_file():
                errors.append(f"Broken local {key} in {self.path.relative_to(root)}: {value}")
        if tag == "link" and "canonical" in (a.get("rel") or "").lower().split():
            canonical = a.get("href", "")
            p = urlsplit(canonical)
            if p.path != "/" and p.path.endswith("/"):
                errors.append(f"Trailing slash canonical in {self.path.relative_to(root)}: {canonical}")
for path in root.rglob("*.html"):
    if any(part in ignored for part in path.parts): continue
    parser = Audit(path)
    try: parser.feed(path.read_text(encoding="utf-8", errors="replace"))
    except Exception as exc: errors.append(f"HTML parse error {path.relative_to(root)}: {exc}")
if errors: sys.exit("[HTML/LINK ERROR]\n" + "\n".join(errors))
print("[HTML/LINK OK] Root-relative href/src/poster targets resolve; canonical paths are normalized")
PY

# 7. REUSE license validation, matching the repository's CI job.
reuse lint

# 8. Check Cloudflare config syntax/availability without deploying.
export WRANGLER_LOG_PATH="/tmp/wrangler-agents-verification.log"
npx cf --version
npx wrangler --version
npx cf build
python3 - <<'PY'
from pathlib import Path
import sys
assets = Path(".cloudflare/output/v1/workers/default/assets")
if not (assets / "index.html").is_file():
    sys.exit("[BUILD OUTPUT ERROR] Root index.html is missing from Cloudflare assets")
for name in ("AGENTS.md", "CLAUDE.md", "REUSE.toml", ".reuse", "cloudflare.config.ts", "wrangler.config.ts", "wrangler.toml", "package.json", "package-lock.json"):
    if (assets / name).exists():
        sys.exit(f"[BUILD OUTPUT ERROR] Repository-only file is included in public assets: {name}")
print("[BUILD OUTPUT OK] Site entrypoint is present and repository config files are excluded")
PY

# 9. Show status and diff summary for review; existing unrelated edits must be identified, not reverted.
git status --short
git diff --stat
```

The checks above do not claim to detect unused/duplicated CSS or JavaScript, prove WCAG conformance, or identify every semantic HTML defect. Run an established repository tool for those checks when available; do not add a dependency solely to make an unverified claim. The HTML/link checks are source-tree checks and do not prove the effective Cloudflare response behavior. Do not run a deploy command as part of local verification.

## Post-Deploy Live Verification

Run this section immediately after an explicitly authorized production deploy. It fetches the live sitemap first and derives all canonical page routes from it; no route count is hard-coded. Any failed request, unexpected content type, invalid response body, missing discovery endpoint, or failed redirect/security assertion must make the script exit non-zero. `curl --fail` is not used for expected status checks; the script evaluates and reports statuses explicitly.

```bash
cd /var/www/html/
set -Eeuo pipefail
BASE="https://schooloffreelancing.com"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

# 1. Fetch and validate live sitemap.xml, then derive canonical routes dynamically.
curl --silent --show-error "$BASE/sitemap.xml" -o "$TMP_DIR/sitemap.xml"
python3 - "$TMP_DIR/sitemap.xml" "$TMP_DIR/routes.txt" <<'PY'
import sys, xml.etree.ElementTree as ET
source, output = sys.argv[1:]
ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
try:
    root = ET.parse(source).getroot()
except Exception as exc:
    sys.exit(f"[LIVE SITEMAP ERROR] Invalid XML: {exc}")
urls = [node.text or "" for node in root.findall("sm:url/sm:loc", ns)]
if not urls: sys.exit("[LIVE SITEMAP ERROR] Sitemap has no routes")
if len(urls) != len(set(urls)): sys.exit("[LIVE SITEMAP ERROR] Duplicate routes")
routes = []
for url in urls:
    from urllib.parse import urlsplit
    p = urlsplit(url)
    if p.scheme != "https" or p.netloc != "schooloffreelancing.com" or p.query or p.fragment:
        sys.exit(f"[LIVE SITEMAP ERROR] Unexpected URL: {url}")
    if p.path != "/" and p.path.endswith("/"):
        sys.exit(f"[LIVE SITEMAP ERROR] Non-canonical trailing slash: {url}")
    routes.append(p.path or "/")
with open(output, "w", encoding="utf-8") as f:
    f.write("\n".join(routes) + "\n")
print(f"[LIVE SITEMAP OK] {len(routes)} unique page routes")
PY

FAILED=0
check_status() {
  local label="$1" url="$2" expected="$3" code
  code="$(curl --silent --show-error -o /dev/null -w '%{http_code}' "$url")" || code="000"
  if [[ "$code" != "$expected" ]]; then
    printf '[ERROR %s] %s -> HTTP %s (expected %s)\n' "$label" "$url" "$code" "$expected"
    FAILED=$((FAILED + 1))
  fi
}
check_negotiation() {
  local path="$1" info code type
  info="$(curl --silent --show-error -o /dev/null -w '%{http_code}|%{content_type}' -H 'Accept: text/markdown' "$BASE$path")" || info='000|'
  code="${info%%|*}"; type="${info#*|}"
  if [[ "$code" != 200 || "$type" != text/markdown* ]]; then
    printf '[ERROR MARKDOWN NEGOTIATION] %s -> %s\n' "$BASE$path" "$info"
    FAILED=$((FAILED + 1))
  fi
}

# 2. Verify each live sitemap page route, direct Markdown mirror, and negotiation.
while IFS= read -r path; do
  [[ -n "$path" ]] || continue
  check_status HTML "$BASE$path" 200
  if [[ "$path" == "/" ]]; then md_path="/index.md"; else md_path="${path%/}/index.md"; fi
  check_status 'Markdown mirror' "$BASE$md_path" 200
  check_negotiation "$path"
done < "$TMP_DIR/routes.txt"

# 3. Verify root discovery and machine-readable endpoints present in this repository.
META_ROUTES=(
  "/sitemap.xml" "/sitemap.md" "/robots.txt" "/ai.txt"
  "/llms.txt" "/llms-small.txt" "/llms-full.txt" "/agents.json"
  "/openapi.json" "/auth.md" "/rss.xml" "/atom.xml"
  "/.well-known/ai.txt" "/.well-known/api-catalog"
  "/.well-known/api-catalog.json" "/.well-known/ai-catalog.json"
  "/.well-known/agent-card.json" "/.well-known/agents.json"
  "/.well-known/agent-skills.json" "/.well-known/skills.json"
  "/.well-known/mcp.json" "/.well-known/ard.json" "/.well-known/acp.json"
  "/.well-known/webmcp.json" "/.well-known/ucp" "/.well-known/poppy.json"
  "/.well-known/security.txt" "/.well-known/jwks.json"
  "/.well-known/oauth-authorization-server"
  "/.well-known/oauth-protected-resource"
  "/.well-known/openid-configuration"
  "/.well-known/http-message-signatures-directory"
)
for path in "${META_ROUTES[@]}"; do check_status META "$BASE$path" 200; done

# 4. Check media types for endpoints with explicit Worker/_headers content types.
for spec in \
  '/.well-known/api-catalog|application/linkset+json' \
  '/.well-known/ard.json|application/ai-catalog+json' \
  '/sitemap.xml|application/xml' \
  '/openapi.json|application/json' \
  '/llms.txt|text/markdown'; do
  path="${spec%%|*}"; expected="${spec#*|}"
  type="$(curl --silent --show-error -o /dev/null -w '%{content_type}' "$BASE$path")" || type=''
  if [[ "$type" != "$expected"* ]]; then
    printf '[ERROR CONTENT TYPE] %s -> %s (expected %s)\n' "$BASE$path" "$type" "$expected"
    FAILED=$((FAILED + 1))
  fi
done

# 5. Verify headers actually declared by the repo; CSP/HSTS are only required when configured here.
HEADERS="$(curl --silent --show-error --head "$BASE/")"
for header in 'x-content-type-options: nosniff' 'referrer-policy: strict-origin-when-cross-origin' 'permissions-policy:'; do
  name="${header%%:*}"; expected="${header#*: }"
  line="$(printf '%s\n' "$HEADERS" | tr -d '\r' | grep -i "^${name}:" || true)"
  if [[ -z "$line" || ( -n "$expected" && "${line,,}" != *"${expected,,}"* ) ]]; then
    printf '[ERROR HEADER] Expected %s on %s/\n' "$header" "$BASE"
    FAILED=$((FAILED + 1))
  fi
done
if grep -qi '^[[:space:]]*Content-Security-Policy:' _headers .well-known/_headers; then
  grep -qi '^content-security-policy:' <<<"$HEADERS" || { echo '[ERROR HEADER] Configured CSP missing live'; FAILED=$((FAILED + 1)); }
fi
if grep -qi '^[[:space:]]*Strict-Transport-Security:' _headers .well-known/_headers; then
  grep -qi '^strict-transport-security:' <<<"$HEADERS" || { echo '[ERROR HEADER] Configured HSTS missing live'; FAILED=$((FAILED + 1)); }
fi

# 6. Confirm representative Worker canonical redirects and no redirect loops.
redirect_info="$(curl --silent --show-error -o /dev/null -w '%{http_code}|%{redirect_url}|%{num_redirects}' --max-redirs 5 -L "$BASE/about-us/")" || redirect_info='000||0'
if [[ "${redirect_info%%|*}" != 200 ]]; then
  printf '[ERROR REDIRECT] /about-us/ chain -> %s\n' "$redirect_info"; FAILED=$((FAILED + 1))
fi
check_apex_redirect() {
  local source="$1" target="$2" headers status location info code effective redirects
  headers="$(curl --silent --show-error -o /dev/null -D - "$source")" || headers=''
  status="$(printf '%s\n' "$headers" | awk 'toupper($1) ~ /^HTTP\// { code=$2 } END { print code }')"
  location="$(printf '%s\n' "$headers" | tr -d '\r' | awk 'tolower($1) == "location:" { $1=""; sub(/^ /, ""); print; exit }')"
  info="$(curl --silent --show-error -o /dev/null -w '%{http_code}|%{url_effective}|%{num_redirects}' --max-redirs 5 -L "$source")" || info='000|||0'
  IFS='|' read -r code effective redirects <<<"$info"
  if [[ "$status" != 301 || "$location" != "$target" || "$code" != 200 || "$effective" != "$target" || "$redirects" != 1 ]]; then
    printf '[ERROR APEX REDIRECT] %s -> initial HTTP %s Location %s; final %s (expected one 301 to %s)\n' "$source" "$status" "$location" "$info" "$target"
    FAILED=$((FAILED + 1))
  fi
}
check_apex_redirect 'http://schooloffreelancing.com/about-us?source=http-apex' 'https://schooloffreelancing.com/about-us?source=http-apex'
check_apex_redirect 'http://www.schooloffreelancing.com/about-us?source=http-www' 'https://schooloffreelancing.com/about-us?source=http-www'
check_apex_redirect 'https://www.schooloffreelancing.com/about-us?source=https-www' 'https://schooloffreelancing.com/about-us?source=https-www'

# 7. Confirm repository instructions/config are not accidentally served publicly.
check_status 'AGENTS privacy' "$BASE/AGENTS.md" 404
check_status 'CLAUDE privacy' "$BASE/CLAUDE.md" 404

if (( FAILED > 0 )); then
  printf '[LIVE VERIFICATION FAILED] %d check(s) failed\n' "$FAILED" >&2
  exit 1
fi
printf '[LIVE VERIFICATION OK] All sitemap routes and configured endpoint checks passed\n'
```

The public discovery inventory above should be updated when files or Worker-generated endpoints change. Test additional `.well-known` files when their public availability is part of the changed work. The `/api/ai` and `/mcp` handlers are stateful/service endpoints and require purpose-built request checks; do not treat a GET 200 as their health criterion. The message-signature directory may return 503 until its secrets are configured; if that endpoint is intentionally unconfigured in the target environment, change the expected status explicitly in the test rather than ignoring failures.

<!-- llmstxt:start -->
## Installed Documentation (llmstxt)

When working with these technologies, read the corresponding skill for detailed reference:

- .agent: .agents/skills/agent/SKILL.md
- AI: .agents/skills/ai/SKILL.md
<!-- llmstxt:end -->
