import http from 'node:http';
import { pathToFileURL } from 'node:url';

const issuerRel = 'http://openid.net/specs/connect/1.0/issuer';

export function webfinger(domain, issuer) {
  if (!domain || !/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(domain)) {
    throw new Error('Set EMAIL_DOMAIN to the sign-in email domain');
  }
  const url = new URL(issuer);
  if (url.protocol !== 'https:' || url.username || url.password || /[?#\s]/.test(issuer)) {
    throw new Error('Set OKTA_ISSUER to the exact HTTPS issuer from Okta discovery');
  }
  return (req, res) => {
    const reply = (status, body, headers = {}) => {
      res.writeHead(status, { 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*', ...headers });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    const [path, query = ''] = req.url.split(/\?(.*)/s);
    if (path !== '/.well-known/webfinger') return reply(404);
    const params = new URLSearchParams(query);
    if (!['GET', 'HEAD'].includes(req.method)) return reply(405, undefined, { Allow: 'GET, HEAD' });
    const resources = params.getAll('resource');
    if (resources.length !== 1) return reply(400);
    const match = /^acct:([^@\s\p{C}]+)@([^@\s\p{C}]+)$/u.exec(resources[0]);
    if (!match) return reply(400);
    if (match[2].toLowerCase() !== domain.toLowerCase()) return reply(404);
    const rels = params.getAll('rel');
    const links = !rels.length || rels.includes(issuerRel) ? [{ rel: issuerRel, href: issuer }] : [];
    reply(200, JSON.stringify({ subject: resources[0], links }), { 'Content-Type': 'application/jrd+json' });
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  http.createServer(webfinger(process.env.EMAIL_DOMAIN, process.env.OKTA_ISSUER))
    .listen(Number(process.env.PORT || 8080));
}
