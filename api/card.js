// 带署名的贺卡链接 /c/<署名>：内容就是 public/index.html，只把标题换成「某某给你寄来一份圣诞惊喜」。
// 聊天软件抓取链接时不运行网页里的脚本，所以小卡片上的名字必须在这里写好。
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { decode, headline, BLURB } from '../public/card/sign.js';

const HTML = readFileSync(join(process.cwd(), 'public/index.html'), 'utf8');
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export default function handler(req, res) {
  const code = String(req.query.c || ''), names = decode(code), title = esc(headline(names));
  const site = `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host}`;
  const meta = { title, 'og:title': title, 'twitter:title': title, description: BLURB, 'og:description': BLURB, 'og:url': `${site}/c/${encodeURIComponent(code)}`, 'og:image': `${site}/assets/share.jpg`, 'twitter:image': `${site}/assets/share.jpg` };
  const html = HTML
    .replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="/">')
    .replace(/<title>.*?<\/title>/, () => `<title>${title}</title>`)
    .replace(/<meta (name|property)="([^"]+)" content="[^"]*">/g, (all, kind, key) => key in meta ? `<meta ${kind}="${key}" content="${meta[key]}">` : all);
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.setHeader('cache-control', 'public, max-age=0, s-maxage=86400');
  res.status(200).send(html);
}
