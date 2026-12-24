// Remembers which fortunes this browser has received. Counted for the whole browser, so another link gives no extra draws, and it survives reloads. If storage is not available, it lasts until the page closes
/**
 * Each entry is { id of the slip, color of the capsule, seen or not }, in the order received.
 * A capsule that was drawn but closed before the slip was seen has seen set to false. The next turn gives the same one again. It does not count twice, and reloading cannot swap it.
 */
export function createChances(ids, colors) {
  const key = 'christmas-card:fortune'; let list = [], stuck = false;      // stuck: saving failed, so from now on only memory counts
  const ok = e => e && ids.includes(e.id) && colors.includes(e.color);
  /** Read fresh every time, so two open tabs cannot give extra draws */
  const read = () => {
    if (!stuck) try { const v = JSON.parse(localStorage.getItem(key)); if (Array.isArray(v)) { const saved = v.filter(ok).map(({ id, color, seen }) => ({ id, color, seen: !!seen })); if (saved.length >= list.length) list = saved; } } catch {}
    return list;
  };
  const write = () => { try { localStorage.setItem(key, JSON.stringify(list)); } catch { stuck = true; } };
  return {
    /** Slips already seen, in order */
    get kept() { return read().filter(e => e.seen); },
    /** The one that was drawn but not seen yet */
    get waiting() { return read().find(e => !e.seen); },
    add(id, color) { read(); list = [...list, { id, color, seen: false }]; write(); },
    paint(id, color) { read(); list = list.map(e => e.id === id && !e.seen ? { ...e, color } : e); write(); },
    see(id) { read(); list = list.map(e => e.id === id ? { ...e, seen: true } : e); write(); },
  };
}
