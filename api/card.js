// Signed card links, /c/<code>, and /en/c/<code> for the English card. Serves public/index.html or public/en/index.html with the title changed to name the sender.
// Chat apps do not run page scripts when they fetch a link, so the names in the preview must be written here.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decode, headline, BLURB, BLURB_EN } from '../public/card/sign.js';

const page = f => readFileSync(join(process.cwd(), f), 'utf8');
const HTML = { zh: page('public/index.html'), en: page('public/en/index.html').replace(/<base [^>]*>\n/, '') };
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export default function handler(req, res) {
  const code = String(req.query.c || ''), names = decode(code), en = req.query.l === 'en', title = esc(headline(names, en)), blurb = en ? BLURB_EN : BLURB;
  const site = `https://${req.headers.host}`;
  const meta = { title, 'og:title': title, 'twitter:title': title, description: blurb, 'og:description': blurb, 'og:url': `${site}${en ? '/en' : ''}/c/${encodeURIComponent(code)}`, 'og:image': `${site}/assets/share.jpg`, 'twitter:image': `${site}/assets/share.jpg` };
  const html = HTML[en ? 'en' : 'zh']
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">')
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*">/g, (all, kind, key) => key in meta ? `<meta ${kind}="${key}" content="${meta[key]}">` : all);
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=86400');
  res.status(200).send(html);
}
