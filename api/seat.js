// 防转发：一条专属链接只认第一个拉响拉炮的人。
// GET  /api/seat            → { id }      写署名的页面要一个新的专属号
// POST /api/seat {id,me,open} → { ok }     贺卡问一声能不能看；open 为真表示拉炮刚刚拉响，占住这条链接
// 只存「浏览器随机号」和「网络」的加密摘要，不存名字，也不存原始 IP。认人看两样：同一个浏览器，或同一个网络（微信里打开再换浏览器）
import { createHmac, randomBytes } from 'node:crypto';
import { BlobPreconditionFailedError, get, put } from '@vercel/blob';
import { isSeat, PEEK } from '../public/card/sign.js';

const KEY = process.env.BLOB_READ_WRITE_TOKEN, KEEP = 8;
const hash = (s, n) => createHmac('sha256', KEY || 'dev').update(s).digest('base64url').slice(0, n);
/** 同一个家庭网络算同一个：IPv4 用整段地址，IPv6 只看前四组 */
export function network(req) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (!ip.includes(':') || ip.includes('.')) return ip.replace(/^.*:/, '');
  const [head, tail = ''] = ip.split('::'), a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  return [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b].slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':');
}
/** 专属号的后四位记着寄卡人当时的网络，寄卡的人自己先点开看，不会占掉朋友的位置 */
export const newSeat = net => { const r = randomBytes(6).toString('base64url'); return r + hash(`maker ${r} ${net}`, 4); };
const madeHere = (id, net) => !!net && id.slice(8) === hash(`maker ${id.slice(0, 8)} ${net}`, 4);

const blobs = {
  async read(id) { const r = await get(`seats/${id}.json`, { access: 'private', useCache: false }); return r?.stream ? { seat: await new Response(r.stream).json(), etag: r.blob.etag } : null; },
  write: (id, seat, etag) => put(`seats/${id}.json`, JSON.stringify(seat), { access: 'private', contentType: 'application/json', addRandomSuffix: false, ...(etag ? { ifMatch: etag, allowOverwrite: true } : {}) }),
};

/** 判断并在需要时记下来。store 可以换掉，方便测试 */
export async function check({ id, me, net, open }, store = blobs) {
  if (id === PEEK) return false;
  if (madeHere(id, net)) return true;
  const m = hash(`me ${me}`, 16), n = net && hash(`net ${id} ${net}`, 16);
  let cur = await store.read(id);
  if (!cur) {
    if (!open) return true;
    try { await store.write(id, { me: [m], net: n ? [n] : [] }); return true; }
    catch (e) { cur = await store.read(id); if (!cur) throw e; }   // 同一瞬间有人先拉响了，以先到的为准
  }
  const { seat, etag } = cur, knowsMe = seat.me.includes(m), knowsNet = !!n && seat.net.includes(n);
  if (!knowsMe && !knowsNet) return false;
  if (!knowsMe || (n && !knowsNet)) {   // 同一个人换了浏览器或网络，记下来，下次还认得
    const next = { me: [...new Set([...seat.me, m])].slice(-KEEP), net: [...new Set([...seat.net, ...(n ? [n] : [])])].slice(-KEEP) };
    await store.write(id, next, etag).catch(e => { if (!(e instanceof BlobPreconditionFailedError)) console.error(e); });
  }
  return true;
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ id: newSeat(network(req)) });
  if (req.method !== 'POST') return res.status(405).end();
  const { id, me, open } = req.body || {};
  if (!isSeat(id) || typeof me !== 'string' || !me || me.length > 64) return res.status(400).json({ ok: false });
  try { res.status(200).json({ ok: await check({ id, me, net: network(req), open: open === true }) }); }
  catch (e) { console.error(e); res.status(200).json({ ok: true }); }   // 存储出问题时宁可放行，不让收卡的人扑空
}
