// Stops forwarding: a one-person link belongs to whoever pulls the cracker first.
// GET  /api/seat            → { id }      the sender page asks for a new link id
// POST /api/seat {id,me,open} → { ok }     the card asks if it may be viewed; open is true when the cracker has just been pulled, which claims the link
// Stores only keyed hashes of a random browser id and of the network. No names and no raw IP addresses. A person is recognised by either one: same browser, or same network (opened in WeChat, then in another browser)
import { createHmac, randomBytes } from 'node:crypto';
import { BlobPreconditionFailedError, get, put } from '@vercel/blob';
import { isSeat, PEEK } from '../public/card/sign.js';

const KEY = process.env.BLOB_READ_WRITE_TOKEN, KEEP = 8;
const hash = (s, n) => createHmac('sha256', KEY || 'dev').update(s).digest('base64url').slice(0, n);
/** One home network counts as one person: the whole address for IPv4, the first four groups for IPv6 */
export function network(req) {
  const ip = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (!ip.includes(':') || ip.includes('.')) return ip.replace(/^.*:/, '');
  const [head, tail = ''] = ip.split('::'), a = head ? head.split(':') : [], b = tail ? tail.split(':') : [];
  return [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b].slice(0, 4).map(x => parseInt(x, 16).toString(16)).join(':');
}
/** The last four characters of the id remember the sender network, so senders can open their own link without taking the place of the friend */
export const newSeat = net => { const r = randomBytes(6).toString('base64url'); return r + hash(`maker ${r} ${net}`, 4); };
const madeHere = (id, net) => !!net && id.slice(8) === hash(`maker ${id.slice(0, 8)} ${net}`, 4);

const blobs = {
  async read(id) { const r = await get(`seats/${id}.json`, { access: 'private', useCache: false }); return r?.stream ? { seat: await new Response(r.stream).json(), etag: r.blob.etag } : null; },
  write: (id, seat, etag) => put(`seats/${id}.json`, JSON.stringify(seat), { access: 'private', contentType: 'application/json', addRandomSuffix: false, ...(etag ? { ifMatch: etag, allowOverwrite: true } : {}) }),
};

/** Decides, and records when needed. store can be swapped out for tests */
export async function check({ id, me, net, open }, store = blobs) {
  if (id === PEEK) return false;
  if (madeHere(id, net)) return true;
  const m = hash(`me ${me}`, 16), n = net && hash(`net ${id} ${net}`, 16);
  let cur = await store.read(id);
  if (!cur) {
    if (!open) return true;
    try { await store.write(id, { me: [m], net: n ? [n] : [] }); return true; }
    catch (e) { cur = await store.read(id); if (!cur) throw e; }   // Someone else pulled at the same moment: the first one wins
  }
  const { seat, etag } = cur, knowsMe = seat.me.includes(m), knowsNet = !!n && seat.net.includes(n);
  if (!knowsMe && !knowsNet) return false;
  if (!knowsMe || (n && !knowsNet)) {   // Same person on another browser or network: remember it for next time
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
  catch (e) { console.error(e); res.status(200).json({ ok: true }); }   // If storage fails, let people in. The recipient should never be turned away because of it
}
