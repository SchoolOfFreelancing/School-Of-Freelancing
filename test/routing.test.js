import test from 'node:test';
import assert from 'node:assert/strict';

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
    assert.equal(response.headers.get('Cache-Control'), 'public, max-age=300, s-maxage=86400', control);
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
