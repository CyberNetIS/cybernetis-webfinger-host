import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { webfinger } from './server.mjs';

test('WebFinger discovery over HTTP', async t => {
  const issuer = 'https://example.okta.com/oauth2/default';
  const rel = 'http://openid.net/specs/connect/1.0/issuer';
  const server = http.createServer(webfinger('example.org', issuer)).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const base = `http://127.0.0.1:${server.address().port}/.well-known/webfinger`;
  const resource = 'acct:pilot+test@example.org';
  const query = new URLSearchParams({ resource, rel });
  const response = await fetch(base + '?' + query);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('content-type'), 'application/jrd+json');
  assert.deepEqual(await response.json(), { subject: resource, links: [{ rel, href: issuer }] });
  assert.equal((await fetch(base)).status, 400);
  assert.equal((await fetch(base + '?resource=acct:a@other.org')).status, 404);
  assert.equal((await fetch(base, { method: 'POST' })).status, 405);
  query.set('rel', 'other');
  assert.deepEqual((await (await fetch(base + '?' + query)).json()).links, []);
});
