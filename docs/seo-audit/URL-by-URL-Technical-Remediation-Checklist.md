# URL-by-URL Technical Remediation Checklist

Scope: technical and discovery changes made without changing visible page content. Priorities: P0 = correctness and identity; P1 = authority and entity clarity; P2 = measurement and iteration.

## P0 — worldwide delivery consistency

- [x] `https://schooloffreelancing.com/locations`: align its Markdown mirror and section `ai.txt` with remote worldwide delivery, Bangladesh base, no implication of local offices, scheduling by agreement, and USD billing.
- [x] `https://schooloffreelancing.com/locations/en-au`, `/en-at`, `/en-bd`, `/en-be`, `/en-ca`, `/en-ch`, `/en-de`, `/en-dk`, `/en-fi`, `/en-gb`, `/en-ie`, `/en-il`, `/en-is`, `/en-li`, `/en-lu`, `/en-nl`, `/en-no`, `/en-se`, `/en-sg`, `/en-us`: align each Markdown mirror and leaf `ai.txt` with remote delivery, market availability, Bangladesh base, time-zone scheduling by agreement, and USD billing. Remove the unsupported 5.0/36 review assertion from leaf AI files.
- [x] The location HTML pages: update only description/social metadata and page structured data to identify remote market coverage and the organization as provider. Visible page body was not edited.
- [x] `https://schooloffreelancing.com/ai.txt`, `/llms.txt`, `/llms-small.txt`, `/llms-full.txt`, `/locations/ai.txt`: synchronize global and per-market discovery descriptions.
- [ ] Human editorial review required for visible HTML copy on each country page. It still contains market-specific claims such as citizenship-targeted eligibility, local-market expertise, named regional business hours, local hubs, business SLAs, 24/7 guarantees, and review counts. Keep or remove each only after confirming it is accurate and currently offered. Mirror statements should then be regenerated from approved visible copy.

## P1 — founder and organization authority

- [x] `https://schooloffreelancing.com/` (`index.html`): connect founder `Person` and `Organization` entities to the existing LinkedIn profile and credential verification policy; include the published government freelancer ID as a `PropertyValue` identifier.
- [x] `https://schooloffreelancing.com/legal/credential-verification`: add page JSON-LD describing the verification policy and connecting it to the same founder and organization IDs.
- [ ] `https://schooloffreelancing.com/about-us`: publish direct, independently verifiable evidence for the credential (official registry/issuer endpoint, or a verifiable certificate record with consent) and add authoritative professional profiles only after confirming each is controlled by the founder. The current policy page explains how employers can request verification but is not itself an external credential issuer.
- [ ] Professional profiles controlled by the founder / organization (LinkedIn, GitHub, YouTube, Facebook, GitLab, Hugging Face): make organization name, founder name, Bangladesh base, founding date, core services, and profile links consistent; link back to the canonical About page. Do not claim a credential that the linked external source does not substantiate.

## P2 — citation baseline and iteration

- [x] `docs/seo-audit/AI-Citation-Baseline.md`: add a repeatable manual protocol for Google AI Overviews, ChatGPT Search, Gemini, and Perplexity.
- [ ] Record a baseline for fixed prompts and all 20 listed markets; capture answer/citation URLs and factual accuracy. Review monthly using unchanged prompts, market, language, and account state.
- [ ] Use Google Search Console and Bing Webmaster Tools for crawl/index/search demand trends. Treat manual answer citations as observations; these platforms do not offer a universal, stable site-owner citation report for all listed assistants.

## Validation commands

Run from `/var/www/html/` after approved edits:

```bash
set -Eeuo pipefail

# Parse every JSON-LD block in public HTML.
python3 - <<'PY'
from pathlib import Path
import json, re, sys
errors=[]
for p in Path('.').rglob('*.html'):
    if any(part.startswith('.') or part in {'node_modules','dist'} for part in p.parts):
        continue
    text=p.read_text(encoding='utf-8', errors='replace')
    for n,block in enumerate(re.findall(r'<script\b(?=[^>]*type=["\']application/ld\+json["\'])[^>]*>(.*?)</script\s*>', text, re.I|re.S),1):
        try: json.loads(block.strip())
        except Exception as exc: errors.append(f'{p}: JSON-LD {n}: {exc}')
if errors: sys.exit('\n'.join(errors))
print('[JSON-LD OK]')
PY

# Ensure country route, mirror and discovery files agree on coverage and currency.
python3 - <<'PY'
from pathlib import Path
import sys
pages=sorted(Path('locations').glob('en-*/index.html'))
if len(pages) != 20: sys.exit(f'Expected 20 country pages, found {len(pages)}')
for page in pages:
    md=page.with_name('index.md').read_text()
    ai=(page.parent/'ai.txt').read_text()
    for phrase in ('scheduled by agreement', 'billed in USD'):
        if phrase not in md: sys.exit(f'{page}: missing {phrase!r} in Markdown mirror')
    if 'Service-Delivery: Remote online' not in ai or 'Billing-Currency: USD' not in ai:
        sys.exit(f'{page}: inconsistent AI discovery file')
print('[LOCATION DISCOVERY OK] 20 markets')
PY

# Inspect for claims left to verify; investigate all matches before resolving them.
rg -n 'worldwide locations across 20 countries|Rating: 5\.0/5\.0 \(36 Verified Reviews\)' ai.txt llms.txt llms-small.txt llms-full.txt locations || true

git diff --check
```

For full site checks, run the repository's supplied Pre-Deploy Local Verification from `AGENTS.md`; do not deploy as part of this work. After deployment, manually capture platform answers again. The post-deploy HTTP smoke test verifies availability, not citations.
