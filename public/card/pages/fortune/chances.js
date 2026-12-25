// Remembers in this browser which fortunes came up lately, so opening the card again brings a different one. It limits nothing. If storage is not available, it lasts until the page closes
export function createChances(ids) {
  const key = 'christmas-card:fortune'; let list = [];
  try { const v = JSON.parse(localStorage.getItem(key)); if (Array.isArray(v)) list = v.map(e => e?.id ?? e).filter(id => ids.includes(id)); } catch {}      // Earlier versions stored objects with an id
  return {
    /** Slips seen lately, oldest first */
    get had() { return list; },
    /** Once every slip had its turn, start over, but not with the one seen last */
    see(id) { list = [...list.filter(x => x !== id), id]; if (ids.every(x => list.includes(x))) list = [id]; try { localStorage.setItem(key, JSON.stringify(list)); } catch {} },
  };
}
