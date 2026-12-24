// Signed card links, /c/<code>. Serves public/index.html with the title changed to name the sender.
// Chat apps do not run page scripts when they fetch a link, so the names in the preview must be written here.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decode, headline, BLURB } from '../public/card/sign.js';

const HTML = readFileSync(join(process.cwd(), 'public/index.html'), 'utf8');
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export default function handler(req, res) {
  const code = String(req.query.c || ''), names = decode(code), title = esc(headline(names));
  const site = `https://${req.headers.host}`;
  const meta = { title, 'og:title': title, 'twitter:title': title, description: BLURB, 'og:description': BLURB, 'og:url': `${site}/c/${encodeURIComponent(code)}`, 'og:image': `${site}/assets/share.jpg`, 'twitter:image': `${site}/assets/share.jpg` };
  const html = HTML
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">')
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*">/g, (all, kind, key) => key in meta ? `<meta ${kind}="${key}" content="${meta[key]}">` : all);
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=86400');
  res.status(200).send(html);
}
