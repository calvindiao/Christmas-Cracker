// 记住这位收卡人接到过哪几颗好运。存在这台手机的浏览器里，刷新、重开都还在；存不了的时候只记到关掉页面为止
/**
 * 每一条是 { id 签, color 扭蛋颜色, seen 有没有看到签 }，按接到的先后排。
 * 转了旋钮但还没看到签就关掉的那一颗，seen 是 false：下次再转还是它，不多算一次，也不能靠刷新换签。
 */
export function createChances(who, ids, colors) {
  const key = 'christmas-card:fortune:' + (who || 'card'); let list = [], stuck = false;      // stuck：存不进去了，从这时起只认内存里的
  const ok = e => e && ids.includes(e.id) && colors.includes(e.color);
  /** 每次都重新读，同时开着两个标签页也不会多接 */
  const read = () => {
    if (!stuck) try { const v = JSON.parse(localStorage.getItem(key)); if (Array.isArray(v)) { const saved = v.filter(ok).map(({ id, color, seen }) => ({ id, color, seen: !!seen })); if (saved.length >= list.length) list = saved; } } catch {}
    return list;
  };
  const write = () => { try { localStorage.setItem(key, JSON.stringify(list)); } catch { stuck = true; } };
  return {
    /** 看过的签，按先后 */
    get kept() { return read().filter(e => e.seen); },
    /** 转出来了、还没看到的那一颗 */
    get waiting() { return read().find(e => !e.seen); },
    add(id, color) { read(); list = [...list, { id, color, seen: false }]; write(); },
    paint(id, color) { read(); list = list.map(e => e.id === id && !e.seen ? { ...e, color } : e); write(); },
    see(id) { read(); list = list.map(e => e.id === id ? { ...e, seen: true } : e); write(); },
  };
}
