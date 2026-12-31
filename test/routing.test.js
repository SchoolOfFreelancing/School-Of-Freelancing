import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ignoredSiteDirs = new Set(['.git', '.cloudflare', '.wrangler', '.responsive-backup', 'node_modules', 'test']);

function publicHtmlFiles(dir = repoRoot) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) {
      return ignoredSiteDirs.has(entry.name) ? [] : publicHtmlFiles(join(dir, entry.name));
    }
    return entry.isFile() && extname(entry.name).toLowerCase() === '.html'
      ? [join(dir, entry.name)]
      : [];
  });
}

function parseAttributes(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)\s*=\s*(["'])(.*?)\2/gs)].map((match) => [match[1].toLowerCase(), match[3]]),
  );
}

function resolveLocalHref(href) {
  const path = decodeURIComponent(new URL(href, 'https://schooloffreelancing.com/').pathname);
  if (path === '/' || path === '/index.html') return join(repoRoot, 'index.html');
  const target = join(repoRoot, path.replace(/^\//, ''));
  if (existsSync(target)) return target;
  if (!extname(target)) return join(target, 'index.html');
  return target;
}

const htmlFiles = publicHtmlFiles();

const stored = new Map();
const cacheCalls = { match: [], put: [] };
globalThis.caches = { default: {
  async match(key) { cacheCalls.match.push(key.url); return stored.get(key.url)?.clone() || undefined; },
  async put(key, value) { cacheCalls.put.push(key.url); stored.set(key.url, value.clone()); },
} };
globalThis.HTMLRewriter = class {
  on() { return this; }
  onDocument() { return this; }
  transform(response) { return response; }
};

const { default: worker } = await import('../src/index.js');
const ctx = { waitUntil(promise) { this.pending.push(promise); }, pending: [] };
const assetCalls = [];
let aiCalls = 0;
let assetResponse = new Response('<html><title>Origin</title><h1>Page</h1></html>', {
  status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=120' },
});
const env = {
  AI_RATE_LIMITER: { async limit() { return { success: true }; } },
  AI: { async run() { aiCalls++; return { response: 'ok' }; } },
  ASSETS: { async fetch(request) {
    assetCalls.push(new URL(request.url).pathname);
    return typeof assetResponse === 'function' ? assetResponse(request) : assetResponse.clone();
  } },
};
const request = (path, options = {}) => new Request(`https://schooloffreelancing.com${path}`, options);
async function flush() { await Promise.all(ctx.pending.splice(0)); }
function reset() { stored.clear(); cacheCalls.match.length = 0; cacheCalls.put.length = 0; assetCalls.length = 0; ctx.pending.length = 0; aiCalls = 0; }
function streamedRequest(path, bytes, contentLength, closeStream = true) {
  let bodyAccesses = 0;
  let cancelled = false;
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      if (closeStream) controller.close();
    },
    cancel() { cancelled = true; },
  });
  const headers = new Headers();
  if (contentLength !== undefined) headers.set('Content-Length', String(contentLength));
  return {
    request: {
      url: `https://schooloffreelancing.com${path}`,
      method: 'POST',
      headers,
      get body() { bodyAccesses++; return body; },
    },
    bodyAccesses: () => bodyAccesses,
    wasCancelled: () => cancelled,
  };
}
const encoder = new TextEncoder();
function validAiPayload(extraLength = 0) {
  return encoder.encode(JSON.stringify({ messages: [{ role: 'user', content: 'hello' }], padding: 'x'.repeat(extraLength) }));
}

test('eligible HTML is cached and non-HTML representations are not', async () => {
  for (const [path, type] of [['/cache-page', 'text/html'], ['/doc.md', 'text/markdown'], ['/doc.txt', 'text/plain'], ['/data.json', 'application/json'], ['/style.css', 'text/css'], ['/app.js', 'application/javascript'], ['/photo.png', 'image/png']]) {
    reset();
    assetResponse = new Response(type === 'text/html' ? '<p>ok</p>' : 'ok', { status: 200, headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=120' } });
    await worker.fetch(request(path), env, ctx); await flush();
    assert.equal(cacheCalls.put.length, type === 'text/html' ? 1 : 0, path);
  }
});

test('restrictive cache directives and malformed TTLs do not store', async () => {
  for (const control of [
    'private, max-age=300', 'no-store', 'no-cache',
    'public, max-age=300, must-revalidate', 'public, max-age=0',
    'public, max-age=-1', 'public, max-age=bogus',
  ]) {
    reset(); assetResponse = new Response('<p>ok</p>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': control } });
    await worker.fetch(request('/cache-page'), env, ctx); await flush();
    assert.equal(cacheCalls.put.length, 0, control);
  }
  reset(); assetResponse = new Response('<p>ok</p>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=300', 'Set-Cookie': 'sid=secret' } });
  const response = await worker.fetch(request('/cache-page'), env, ctx); await flush();
  assert.equal(cacheCalls.put.length, 0); assert.equal(response.headers.get('Set-Cookie'), 'sid=secret');
});

test('origin TTL is retained and capped; absent TTL uses safe default', async () => {
  for (const [control, expected] of [['public, max-age=50', 50], ['public, max-age=999999', 86400], ['', 300]]) {
    reset(); assetResponse = new Response('<p>ok</p>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': control } });
    await worker.fetch(request('/cache-page'), env, ctx); await flush();
    assert.equal(Number(stored.values().next().value.headers.get('Cache-Control').match(/max-age=(\d+)/)[1]), expected);
  }
});

test('shared cache TTL prefers s-maxage and keeps client cache headers separate', async () => {
  for (const [control, expected] of [
    ['public, max-age=3600, s-maxage=60', 60],
    ['public, s-maxage=45', 45],
    ['public, max-age=75', 75],
    ['public, note="comma,inside", max-age=80', 80],
  ]) {
    reset(); assetResponse = new Response('<p>ok</p>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': control } });
    const response = await worker.fetch(request('/cache-page'), env, ctx); await flush();
    assert.equal(stored.values().next().value.headers.get('Cache-Control'), `public, max-age=${expected}`, control);
    assert.equal(response.headers.get('Cache-Control'), 'no-cache, max-age=0, must-revalidate', control);
  }
  reset(); assetResponse = new Response('<p>ok</p>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=0, s-maxage=60' } });
  await worker.fetch(request('/cache-page'), env, ctx); await flush();
  assert.equal(stored.values().next().value.headers.get('Cache-Control'), 'public, max-age=60');
});

test('zero, malformed, and duplicate freshness directives are not stored', async () => {
  for (const control of [
    'public, max-age=0',
    'public, s-maxage=0, max-age=60',
    'public, max-age=bogus',
    'public, max-age=-1',
    'public, max-age=30, max-age=60',
    'public, s-maxage=30, s-maxage=60',
    'public, note="unterminated, max-age=30',
  ]) {
    reset(); assetResponse = new Response('<p>ok</p>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': control } });
    await worker.fetch(request('/cache-page'), env, ctx); await flush();
    assert.equal(cacheCalls.put.length, 0, control);
  }
});

test('cookie and authorization requests bypass both cache reads and writes', async () => {
  for (const header of ['Cookie', 'Authorization']) {
    reset(); assetResponse = new Response('<p>ok</p>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=100' } });
    await worker.fetch(request('/cache-page', { headers: { [header]: 'secret' } }), env, ctx); await flush();
    assert.equal(cacheCalls.match.length, 0); assert.equal(cacheCalls.put.length, 0);
  }
});

test('AI request actual byte limit handles missing and malformed Content-Length', async () => {
  const small = validAiPayload(32);
  for (const contentLength of [undefined, 'not-a-number']) {
    reset();
    const streamed = streamedRequest('/api/ai', small, contentLength);
    const response = await worker.fetch(streamed.request, env, ctx);
    assert.equal(response.status, 200);
    assert.equal(aiCalls, 1);
    assert.equal(streamed.bodyAccesses(), 1);
  }
});

test('AI request rejects understated and oversized actual bodies before parsing or AI invocation', async () => {
  reset();
  const understated = streamedRequest('/api/ai', encoder.encode('{"messages":[]' + 'x'.repeat(65540)), '1', false);
  const understatedResponse = await worker.fetch(understated.request, env, ctx);
  assert.equal(understatedResponse.status, 413);
  assert.equal(aiCalls, 0);
  assert.equal(understated.wasCancelled(), true);
  assert.equal(understated.bodyAccesses(), 1);

  reset();
  const noLength = streamedRequest('/api/ai', encoder.encode('{"messages":[]' + 'x'.repeat(65540)), undefined, false);
  const noLengthResponse = await worker.fetch(noLength.request, env, ctx);
  assert.equal(noLengthResponse.status, 413);
  assert.equal(aiCalls, 0);
  assert.equal(noLength.wasCancelled(), true);
  assert.equal(noLength.bodyAccesses(), 1);
});

test('AI Content-Length overstatement is rejected early and cancels the body', async () => {
  reset();
  const streamed = streamedRequest('/api/ai', validAiPayload(), 65537, false);
  const response = await worker.fetch(streamed.request, env, ctx);
  assert.equal(response.status, 413);
  assert.equal(aiCalls, 0);
  assert.equal(streamed.wasCancelled(), true);
  assert.equal(streamed.bodyAccesses(), 1);
});

test('AI request at the actual byte limit is accepted', async () => {
  reset();
  const base = '{"messages":[{"role":"user","content":"ok"}],"padding":""}';
  const payload = encoder.encode(base.replace('""}', `"${'x'.repeat(65536 - encoder.encode(base).length)}"}`));
  assert.equal(payload.byteLength, 65536);
  const streamed = streamedRequest('/api/ai', payload, undefined);
  const response = await worker.fetch(streamed.request, env, ctx);
  assert.equal(response.status, 200);
  assert.equal(aiCalls, 1);
  assert.equal(streamed.bodyAccesses(), 1);
});

test('origin failure returns 503 without serving cached HTML', async () => {
  reset();
  assetResponse = new Response('bad', { status: 504 });
  const response = await worker.fetch(request('/cache-page'), env, ctx);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal(response.headers.get('Retry-After'), '60');
  assert.equal(response.headers.has(['X-Origin', 'Fallback'].join('-')), false);
  const body = await response.text();
  assert.doesNotMatch(body, /stale/);
  assert.match(body, /Site temporarily unavailable\. Please retry shortly\./);
});

test('cache-first delivery serves cached HTML without fetching the origin', async () => {
  reset(); stored.set('https://schooloffreelancing.com/cache-page', new Response('<p>cached page</p>', { headers: { 'Content-Type': 'text/html' } }));
  assetResponse = new Response('origin should not be used', { status: 200 });
  const response = await worker.fetch(request('/cache-page'), env, ctx);
  assert.equal(response.status, 200);
  assert.match(await response.text(), /cached page/);
  assert.equal(assetCalls.length, 0);
});

test('successful HEAD response has no body', async () => {
  reset();
  assetResponse = new Response(null, { status: 200, headers: { 'Content-Type': 'text/html' } });
  const response = await worker.fetch(request('/cache-page', { method: 'HEAD' }), env, ctx);
  assert.equal(response.status, 200);
  assert.equal(response.body, null);
});

test('Markdown negotiation transforms fetched HTML and does not read HTML cache directly', async () => {
  reset(); stored.set('https://schooloffreelancing.com/cache-page', new Response('<p>cached html</p>', { headers: { 'Content-Type': 'text/html' } }));
  assetResponse = new Response('<html><body><h1>Origin page</h1></body></html>', { headers: { 'Content-Type': 'text/html', 'Cache-Control': 'public, max-age=30' } });
  const response = await worker.fetch(request('/cache-page', { headers: { Accept: 'text/markdown' } }), env, ctx);
  assert.equal(cacheCalls.match.length, 0); assert.match(response.headers.get('Content-Type'), /text\/markdown/); assert.doesNotMatch(await response.text(), /cached html/);
});

test('MCP paths precede static extension routing; normal assets remain passthrough', async () => {
  for (const path of ['/mcp', '/mcp/example.js', '/mcp/example.css']) {
    reset();
    await assert.rejects(worker.fetch(request(path), env, ctx), /cloudflare:/);
    assert.equal(assetCalls.length, 0, `${path} entered lazy MCP import before ASSETS`);
  }
  for (const path of ['/assets/site.css', '/assets/site.js']) {
    reset(); await worker.fetch(request(path), env, ctx); assert.deepEqual(assetCalls, [path]);
  }
});

test('MCP limiter allows, rejects limited, and fails closed when unavailable', async () => {
  reset();
  let limiterCalls = 0;
  env.AI_RATE_LIMITER = { async limit() { limiterCalls++; return { success: true }; } };
  await assert.rejects(worker.fetch(request('/mcp'), env, ctx), /cloudflare:/);
  assert.equal(limiterCalls, 1, 'allowed state proceeds to the MCP module import');

  env.AI_RATE_LIMITER = { async limit() { limiterCalls++; return { success: false }; } };
  const limited = await worker.fetch(request('/mcp/example.js'), env, ctx);
  assert.equal(limited.status, 429);
  assert.equal(limiterCalls, 2);

  env.AI_RATE_LIMITER = { async limit() { limiterCalls++; throw new Error('binding unavailable'); } };
  const failed = await worker.fetch(request('/mcp'), env, ctx);
  assert.equal(failed.status, 503);
  assert.equal(failed.headers.get('Retry-After'), '10');
  assert.equal(failed.headers.get('Cache-Control'), 'no-store');
  assert.equal(limiterCalls, 3);

  const missingBinding = { ...env, AI_RATE_LIMITER: undefined };
  const missing = await worker.fetch(request('/mcp'), missingBinding, ctx);
  assert.equal(missing.status, 503);
});

test('AI limiter fails closed while normal website routes remain available', async () => {
  reset();
  env.AI_RATE_LIMITER = { async limit() { throw new Error('binding unavailable'); } };
  const aiResponse = await worker.fetch(streamedRequest('/api/ai', validAiPayload(), undefined).request, env, ctx);
  assert.equal(aiResponse.status, 503);
  assert.equal(aiResponse.headers.get('Retry-After'), '10');
  assert.equal(aiResponse.headers.get('Cache-Control'), 'no-store');
  assert.equal(aiCalls, 0);

  const missingBinding = { ...env, AI_RATE_LIMITER: undefined };
  const missing = await worker.fetch(streamedRequest('/api/ai', validAiPayload(), undefined).request, missingBinding, ctx);
  assert.equal(missing.status, 503);
  assert.equal(aiCalls, 0);

  assetResponse = new Response('<p>website ok</p>', { status: 200, headers: { 'Content-Type': 'text/html' } });
  const page = await worker.fetch(request('/ordinary-page'), env, ctx);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /website ok/);
});

test('static asset responses pass through and fetch failures return no-store 503', async () => {
  reset();
  assetResponse = new Response('asset body', { status: 200, headers: { 'Content-Type': 'text/css' } });
  const success = await worker.fetch(request('/assets/site.css'), env, ctx);
  assert.equal(success.status, 200);
  assert.equal(await success.text(), 'asset body');

  assetResponse = new Response('missing', { status: 404 });
  const missing = await worker.fetch(request('/assets/missing.css'), env, ctx);
  assert.equal(missing.status, 404);

  assetResponse = () => { throw new Error('asset fetch failed'); };
  const failed = await worker.fetch(request('/assets/site.css'), env, ctx);
  assert.equal(failed.status, 503);
  assert.equal(failed.headers.get('Cache-Control'), 'no-store');
});

test('PDF files use the static asset passthrough without page metadata', async () => {
  reset();
  assetResponse = new Response('pdf bytes', { status: 200, headers: { 'Content-Type': 'application/pdf' } });
  const response = await worker.fetch(request('/assets/docs/brochure.pdf'), env, ctx);
  assert.equal(response.status, 200);
  assert.equal(await response.text(), 'pdf bytes');
  assert.deepEqual(assetCalls, ['/assets/docs/brochure.pdf']);
  assert.equal(response.headers.has('Link'), false);
  assert.equal(response.headers.has('Content-Signal'), false);
});

test('brochure Markdown negotiation returns a non-empty PDF link', async () => {
  reset();
  const response = await worker.fetch(request('/assets/docs/linux-freelancing-training-brochure.pdf', {
    headers: { Accept: 'text/markdown' },
  }), env, ctx);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('Content-Type'), /^text\/markdown/);
  assert.match(await response.text(), /Download the PDF brochure/);
  assert.deepEqual(assetCalls, []);
});

test('static asset timeout returns no-store 503', async () => {
  reset();
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeout = globalThis.clearTimeout;
  globalThis.setTimeout = (callback) => { callback(); return 1; };
  globalThis.clearTimeout = () => {};
  assetResponse = (assetRequest) => {
    if (assetRequest.signal.aborted) throw new Error('asset request timed out');
    return new Promise((resolve, reject) => {
      assetRequest.signal.addEventListener('abort', () => reject(new Error('asset request timed out')));
    });
  };
  try {
    const response = await worker.fetch(request('/assets/site.css'), env, ctx);
    assert.equal(response.status, 503);
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
  } finally {
    globalThis.setTimeout = originalSetTimeout;
    globalThis.clearTimeout = originalClearTimeout;
  }
});

test('MTA-STS hostname remains isolated from site assets and MCP', async () => {
  reset();
  const response = await worker.fetch(new Request('https://mta-sts.schooloffreelancing.com/robots.txt'), env, ctx);
  assert.equal(response.status, 200); assert.match(await response.text(), /Disallow: \/\n/); assert.equal(assetCalls.length, 0);
  const missing = await worker.fetch(new Request('https://mta-sts.schooloffreelancing.com/mcp/example.js'), env, ctx);
  assert.equal(missing.status, 404); assert.equal(assetCalls.length, 0);
});

test('HTTP and www requests permanently redirect to the HTTPS apex and preserve path and query', async () => {
  for (const source of [
    'http://schooloffreelancing.com/freelancing-training?source=http-apex',
    'http://www.schooloffreelancing.com/freelancing-training?source=http-www',
    'https://www.schooloffreelancing.com/freelancing-training?source=https-www',
  ]) {
    reset();
    const response = await worker.fetch(new Request(source), env, ctx);
    const sourceUrl = new URL(source);
    assert.equal(response.status, 301, source);
    assert.equal(
      response.headers.get('Location'),
      `https://schooloffreelancing.com${sourceUrl.pathname}${sourceUrl.search}`,
      source,
    );
    assert.equal(assetCalls.length, 0, `${source} redirected before asset fetch`);
  }
});

test('legacy support, training, deleted resource, registration, and AMP URLs redirect to current canonicals', async () => {
  const redirects = [
    ['/freelance-training', '/freelancing-training'],
    ['/freelance-training/', '/freelancing-training'],
    ['/training', '/freelancing-training'],
    ['/training/', '/freelancing-training'],
    ['/blog', '/resource-center/blog'],
    ['/community', '/resource-center/community'],
    ['/resource-center/qapage', '/resource-center/faqs'],
    ['/resource-center/qapage/', '/resource-center/faqs'],
    ['/client-support', '/project-support'],
    ['/client-support/digitalocean-cloud-support?ref=old', '/project-support/digitalocean-cloud-support?ref=old'],
    ['/client-support/linux-server-services/', '/project-support/linux-server-support'],
    ['/client-support/ubuntu-linux-support/amp/', '/project-support/ubuntu-linux-support'],
    ['/linux-freelancing-training.html', '/freelancing-training/linux-freelancing-training'],
    ['/resource-center/intro-video/', '/resource-center'],
    ['/resource-center/ai-chatbot', '/resource-center/blog/ai-chatbot'],
    ['/resource-center/automation/', '/resource-center/blog/automation'],
    ['/resource-center/best-linux-training-for-freelancers?source=legacy', '/resource-center/blog/best-linux-training-for-freelancers?source=legacy'],
    ['/resource-center/case-studies', '/resource-center/blog/case-studies'],
    ['/resource-center/docker-containerize/', '/resource-center/blog/docker-containerize'],
    ['/resource-center/linux-deployment', '/resource-center/blog/linux-deployment'],
    ['/resource-center/voip-setup/', '/resource-center/blog/voip-setup'],
    ['/register/', '/contact-us'],
    ['/amp', '/'],
  ];

  for (const [path, expected] of redirects) {
    reset();
    const response = await worker.fetch(request(path), env, ctx);
    assert.equal(response.status, 301, path);
    assert.equal(response.headers.get('Location'), `https://schooloffreelancing.com${expected}`, path);
    assert.equal(assetCalls.length, 0, `${path} redirects before fetching an asset`);
  }
});

test('public HTML pages have unique titles, descriptions, and canonical metadata', () => {
  const titleOwners = new Map();
  const descriptionOwners = new Map();

  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const title = html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]?.replace(/\s+/g, ' ').trim();
    const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => parseAttributes(tag));
    const descriptions = metas.filter((meta) => meta.name?.toLowerCase() === 'description');
    const canonicals = [...html.matchAll(/<link\b[^>]*>/gi)]
      .map(([tag]) => parseAttributes(tag))
      .filter((link) => link.rel?.toLowerCase().split(/\s+/).includes('canonical'));
    const name = relative(repoRoot, file);

    assert.ok(title, `${name} has a title`);
    assert.equal(descriptions.length, 1, `${name} has one meta description`);
    assert.ok(descriptions[0].content?.trim(), `${name} description is nonempty`);
    assert.equal(canonicals.length, 1, `${name} has one canonical`);
    assert.match(canonicals[0].href, /^https:\/\/schooloffreelancing\.com(?:\/|$)/, `${name} uses HTTPS apex canonical`);
    assert.ok(!canonicals[0].href.endsWith('/index.html'), `${name} canonical is extensionless`);
    for (const [, attrs] of html.matchAll(/<img\b([^>]*)>/gi)) {
      assert.ok(Object.hasOwn(parseAttributes(`<img ${attrs}>`), 'alt'), `${name} image has an alt attribute`);
    }

    titleOwners.set(title, [...(titleOwners.get(title) || []), name]);
    descriptionOwners.set(descriptions[0].content.trim(), [...(descriptionOwners.get(descriptions[0].content.trim()) || []), name]);

    const schemaScripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)]
      .filter(([, attrs]) => parseAttributes(`<script ${attrs}>`).type?.toLowerCase() === 'application/ld+json');
    for (const [, , json] of schemaScripts) {
      assert.doesNotThrow(() => JSON.parse(json), `${name} contains valid JSON-LD`);
    }
  }

  assert.deepEqual([...titleOwners].filter(([, owners]) => owners.length > 1), [], 'HTML titles are unique');
  assert.deepEqual([...descriptionOwners].filter(([, owners]) => owners.length > 1), [], 'HTML descriptions are unique');
});

test('sitemap is valid XML and exactly lists indexable canonical pages', () => {
  const sitemap = readFileSync(join(repoRoot, 'sitemap.xml'), 'utf8');
  const xmlTokens = [...sitemap.matchAll(/<!--[\s\S]*?-->|<\?[^?]*\?>|<\/?[\w:.-]+(?:\s[^<>]*?)?\s*\/?>/g)];
  assert.doesNotMatch(sitemap.replace(/<!--[\s\S]*?-->|<\?[^?]*\?>|<\/?[\w:.-]+(?:\s[^<>]*?)?\s*\/?>/g, ''), /[<>]/, 'sitemap has no malformed markup');
  const xmlStack = [];
  for (const [token] of xmlTokens) {
    if (token.startsWith('<!--') || token.startsWith('<?')) continue;
    const closing = token.match(/^<\/([\w:.-]+)/);
    const opening = token.match(/^<([\w:.-]+)/);
    if (closing) assert.equal(xmlStack.pop(), closing[1], `closing tag ${closing[1]} matches`);
    else if (opening && !/\/\s*>$/.test(token)) xmlStack.push(opening[1]);
  }
  assert.deepEqual(xmlStack, []);
  assert.match(sitemap, /^<\?xml\b[^>]*\?>\s*<urlset\b/);
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) => url.trim());
  assert.equal(new Set(sitemapUrls).size, sitemapUrls.length, 'sitemap URLs are unique');

  const canonicalPages = [];
  for (const file of htmlFiles) {
    const html = readFileSync(file, 'utf8');
    const meta = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => parseAttributes(tag));
    const robots = meta.find((item) => item.name?.toLowerCase() === 'robots')?.content || '';
    if (/\bnoindex\b/i.test(robots)) continue;
    const canonical = [...html.matchAll(/<link\b[^>]*>/gi)]
      .map(([tag]) => parseAttributes(tag))
      .find((link) => link.rel?.toLowerCase().split(/\s+/).includes('canonical'))?.href;
    canonicalPages.push(canonical);
  }

  assert.deepEqual([...sitemapUrls].sort(), [...canonicalPages].sort());
  assert.ok(sitemapUrls.every((url) => url.startsWith('https://schooloffreelancing.com/')));
});

test('HTML internal links, Markdown mirrors, and discovery resources resolve locally', () => {
  const htmlData = new Map(htmlFiles.map((file) => [file, readFileSync(file, 'utf8')]));
  const idsByFile = new Map([...htmlData].map(([file, html]) => [
    file,
    new Set([...html.matchAll(/\bid\s*=\s*(["'])(.*?)\1/gi)].map(([, , id]) => id)),
  ]));

  for (const [file, html] of htmlData) {
    for (const [, attrs] of html.matchAll(/<a\b([^>]*)>/gi)) {
      const href = parseAttributes(`<a ${attrs}>`).href;
      if (!href || href.startsWith('//') || href.startsWith('#')) {
        if (href?.startsWith('#') && href.length > 1) assert.ok(idsByFile.get(file).has(decodeURIComponent(href.slice(1))), `${relative(repoRoot, file)}#${href.slice(1)} exists`);
        continue;
      }
      if (!href.startsWith('/')) continue;
      const target = resolveLocalHref(href);
      assert.ok(existsSync(target), `${relative(repoRoot, file)} links to existing ${relative(repoRoot, target)}`);
      const fragment = new URL(href, 'https://schooloffreelancing.com/').hash.slice(1);
      if (fragment && htmlData.has(target)) assert.ok(idsByFile.get(target).has(decodeURIComponent(fragment)), `${href} fragment exists`);
    }
  }

  const pageIndexes = htmlFiles.filter((file) => file.endsWith(`${join('', 'index.html')}`));
  for (const file of pageIndexes) assert.ok(existsSync(file.replace(/index\.html$/, 'index.md')), `${relative(repoRoot, file)} has a Markdown mirror`);
  for (const resource of ['robots.txt', 'sitemap.xml', 'sitemap.md', 'llms.txt', 'llms-small.txt', 'llms-full.txt', 'ai.txt', 'index.md']) {
    assert.ok(existsSync(join(repoRoot, resource)), `${resource} exists`);
  }
  assert.match(readFileSync(join(repoRoot, 'index.md'), 'utf8'), /^canonical_url: "https:\/\/schooloffreelancing\.com\/"$/m);
  assert.match(readFileSync(join(repoRoot, 'llms.txt'), 'utf8'), /sitemap\.md/);

  const aboutBody = 'direct mentorship to help students prepare for freelance work';
  for (const resource of ['about-us/index.html', 'about-us/index.md', 'llms-full.txt']) {
    const body = readFileSync(join(repoRoot, resource), 'utf8');
    assert.ok(body.includes(aboutBody), `${resource} contains the reviewed About wording`);
    assert.doesNotMatch(body, /direct mentorship until a student lands paid work/i, `${resource} has no employment-outcome promise`);
  }
});

test('public repository content contains no GMI or earnings-guarantee claims', () => {
  const extensions = new Set(['.html', '.md', '.json', '.js', '.xml', '.txt', '.toml', '.ts']);
  const prohibited = /guaranteed\s+minimum\s+income|\bG\.?M\.?I\.?\b|guaranteed.{0,50}(?:income|earnings|employment|clients|freelanc)|(?:first[- ]income|first income).{0,35}guarantee|guarantee.{0,35}(?:first[- ]income|income)|direct mentorship.{0,70}until.{0,70}(?:lands?|gets?).{0,30}(?:paid work|job|client|income)/i;
  function checkDir(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) {
        if (!ignoredSiteDirs.has(entry.name)) checkDir(join(dir, entry.name));
        continue;
      }
      if (!entry.isFile() || !extensions.has(extname(entry.name).toLowerCase())) continue;
      const file = join(dir, entry.name);
      assert.doesNotMatch(readFileSync(file, 'utf8'), prohibited, `${relative(repoRoot, file)} has no outdated GMI/income guarantee`);
    }
  }
  checkDir(repoRoot);
});
